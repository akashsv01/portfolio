"use client";
/* eslint-disable react-hooks/refs -- imperative canvas renderer: the camera object exposes callbacks and DOM binders, not render data. */
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  buildCity,
  CITY_W,
  CITY_H,
  TH,
  tileCenter,
  toTile,
  quarters,
  roofHeight,
  T,
  type City,
} from "@/lib/projectCity";
import { project } from "@/lib/world";
import { paintGround, buildingShadow, drawTree2, drawFountain } from "./ground";
import { paintSea, paintFoam, paintCanal2, paintReflections } from "./water";
import {
  palette,
  drawLamp,
  drawCar,
  drawBoat,
  drawResident,
} from "./render";
import { drawGuide } from "../engine/guide";
import { useLatest } from "../engine/useLatest";
import { guide, stepGuide } from "../engine/walker";
import type { WorldCamera } from "../engine/camera";

type Sprite = {
  img: HTMLCanvasElement;
  mask: HTMLCanvasElement;
  alpha: Uint8ClampedArray;
  w: number;
  h: number;
  /** anchor: bottom vertex inside the cell */
  ax: number;
  ay: number;
  /** first opaque row: the roof line */
  top: number;
  scale: number;
};
type Placed = {
  slug: string;
  name: string;
  quarter: string;
  x: number;
  y: number;
  key: number;
  door: [number, number];
};
const SPRITE_URL = (night: boolean) =>
  "/world/city/" + (night ? "night" : "day") + ".webp";

async function loadSprites(night: boolean): Promise<Sprite[]> {
  const img = new Image();
  img.decoding = "async";
  img.src = SPRITE_URL(night);
  await img.decode();
  const cw = img.width / 12,
    half = img.height / 2;
  const out: Sprite[] = [];
  for (let k = 0; k < 12; k++) {
    const w = Math.round(cw),
      h = Math.round(half);
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    const c = cv.getContext("2d", { willReadFrequently: true })!;
    c.drawImage(img, k * cw, 0, cw, half, 0, 0, w, h);
    const data = c.getImageData(0, 0, w, h).data;
    let minX = w,
      maxX = 0,
      maxY = 0,
      minY = h;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++)
        if (data[(y * w + x) * 4 + 3] > 128) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
          if (y < minY) minY = y;
        }
    let bx0 = w,
      bx1 = 0;
    for (let x = 0; x < w; x++)
      if (data[(maxY * w + x) * 4 + 3] > 128) {
        bx0 = Math.min(bx0, x);
        bx1 = Math.max(bx1, x);
      }
    const mask = document.createElement("canvas");
    mask.width = w;
    mask.height = h;
    mask.getContext("2d")!.drawImage(img, k * cw, half, cw, half, 0, 0, w, h);
    out.push({
      img: cv,
      mask,
      alpha: data,
      w,
      h,
      ax: (bx0 + bx1) / 2,
      ay: maxY,
      top: minY,
      scale: 330 / Math.max(1, maxX - minX),
    });
  }
  return out;
}

// ---------- simulation ----------
type Car = { lane: number; u: number; v: number; dir: number; color: string; wait: number };
type Boat = { kind: "loop" | "ferry"; p: number; speed: number; color: string; size: number };
type Resident = { route: { x: number; y: number }[]; seg: number; along: number; coat: string; pause: number };
const carColors = ["#e8574a", "#f2c14e", "#3f8efc", "#f4f1e8", "#4bbf8c", "#9b6bd6"];
const coats = ["#c8553d", "#3f6fb6", "#e0a33a", "#4f9a6a", "#8e5fb0", "#e86f8a"];
// Lanes: avenues along i at j=6 and j=14, streets along j at i=6 and i=12.
const lanes = [
  { axis: "i", at: 6 },
  { axis: "i", at: 14 },
  { axis: "j", at: 6 },
  { axis: "j", at: 12 },
] as const;
const wet = (t: T | undefined) => t === undefined || t === T.Sea || t === T.Harbour || t === T.Canal;
const signalPhase = (t: number) => (Math.floor(t / 7) % 2 === 0 ? "i" : "j");

function ProjectCity({
  cam,
  night,
  paused,
  selected,
  hot,
  onHover,
  onEnter,
  active,
}: {
  cam: WorldCamera;
  night: boolean;
  paused: boolean;
  selected?: string;
  hot?: string;
  onHover: (slug: string) => void;
  onEnter: (slug: string) => void;
  active: boolean;
}) {
  const city = useMemo<City>(() => buildCity(), []);
  const camRef = useLatest(cam);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [sprites, setSprites] = useState<{ day?: Sprite[]; night?: Sprite[] }>({});
  const [failed, setFailed] = useState(false);
  const hotRef = useLatest(hot);
  const selRef = useLatest(selected);
  const placed = useMemo<Placed[]>(
    () =>
      city.buildings.map((b) => {
        const v = tileCenter(b.i + 2.5, b.j + 2.5);
        return {
          slug: b.slug,
          name: b.name,
          quarter: b.quarter,
          x: v.x,
          y: v.y + TH / 2,
          key: b.i + b.j + 4.5,
          door: b.door,
        };
      }),
    [city],
  );

  useEffect(() => {
    let live = true;
    const want = night ? "night" : "day";
    if (sprites[want]) return;
    loadSprites(night)
      .then((s) => live && setSprites((o) => ({ ...o, [want]: s })))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [night, sprites]);

  // Simulation state lives in refs.
  const [simState] = useState(() => {
    const cars: Car[] = [];
    lanes.forEach((l, li) => {
      for (let k = 0; k < 3; k++)
        cars.push({
          lane: li,
          u: 2 + k * 7 + li,
          v: 0,
          dir: k % 2,
          color: carColors[(li * 3 + k) % carColors.length],
          wait: 0,
        });
    });
    const boats: Boat[] = [
      { kind: "loop", p: 0, speed: 0.012, color: "#f4f1e8", size: 1.2 },
      { kind: "loop", p: 0.5, speed: 0.009, color: "#e8574a", size: 0.9 },
      { kind: "ferry", p: 0, speed: 0.035, color: "#3f6fb6", size: 1.4 },
    ];
    const walk = city.g
      .flatMap((col, i) => col.map((t, j) => [i, j, t] as const))
      .filter(([, , t]) => t === T.Plaza || t === T.Path || t === T.Promenade);
    const people: Resident[] = Array.from({ length: 10 }, (_, k) => {
      const [i, j] = walk[(k * 37) % walk.length];
      return {
        route: [tileCenter(i + 0.5, j + 0.5)],
        seg: 0,
        along: 0,
        coat: coats[k % coats.length],
        pause: k * 0.6,
      };
    });
    return { cars, boats, people };
  });
  const sim = useRef(simState);

  const cache = useRef<{ night: boolean; cv: HTMLCanvasElement; q: number } | null>(null);
  const groundFor = useCallback(
    (isNight: boolean, q: number) => {
      const c0 = cache.current;
      if (c0 && c0.night === isNight && c0.q === q) return c0.cv;
      const cv = document.createElement("canvas");
      cv.width = Math.ceil(CITY_W * q);
      cv.height = Math.ceil(CITY_H * q);
      const c = cv.getContext("2d")!;
      c.scale(q, q);
      paintGround(c, city, isNight);
      cache.current = { night: isNight, cv, q };
      return cv;
    },
    [city],
  );

  useEffect(() => {
    const el = canvas.current;
    if (!el || !active) return;
    const c = el.getContext("2d");
    if (!c) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0,
      last = performance.now(),
      t = 0,
      slow = 0,
      lite = false,
      visible = true;
    const set = sprites[night ? "night" : "day"];
    const pal = palette(night);
    const q = Math.min(1, (window.devicePixelRatio || 1) * 0.75) * (innerWidth < 700 ? 0.7 : 1);
    const ground = groundFor(night, q);
    const s = sim.current!;
    const walkTiles = city.g
      .flatMap((col, i) => col.map((tt, j) => [i, j, tt] as const))
      .filter(([, , tt]) => tt === T.Plaza || tt === T.Path || tt === T.Promenade);

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, lite ? 1 : 2);
      el.width = Math.round(el.clientWidth * dpr);
      el.height = Math.round(el.clientHeight * dpr);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    const step = (dt: number) => {
      // Cars obey a simple two-phase signal at the four intersections.
      const phase = signalPhase(t);
      for (const car of s.cars) {
        const lane = lanes[car.lane];
        const sign = car.dir ? -1 : 1;
        const next = car.u + sign * 0.6;
        const crossing = [6, 12, 6, 14].includes(Math.round(next)) && Math.abs(next - Math.round(next)) < 0.12;
        const red = phase !== lane.axis && crossing;
        if (red) car.wait += dt;
        else {
          car.u += sign * dt * 1.6;
          car.wait = 0;
        }
        if (car.u > 24.5) car.u = 1;
        if (car.u < 0.5) car.u = 24;
        if (lane.axis === "j" && (car.u > 20.5 || car.u < 0.5)) car.u = car.dir ? 20 : 1;
      }
      for (const b of s.boats) b.p = (b.p + b.speed * dt) % 1;
      for (const r of s.people) {
        if (r.pause > 0) {
          r.pause -= dt;
          continue;
        }
        if (r.seg >= r.route.length - 1) {
          const [i, j] = walkTiles[Math.floor(Math.random() * walkTiles.length)];
          const a = r.route[r.route.length - 1];
          const b = tileCenter(i + 0.5, j + 0.5);
          // Walk in two straight legs along tile axes.
          const ta = toTile(a.x, a.y);
          const mid = tileCenter(i + 0.5, ta.j);
          r.route = [a, mid, b];
          r.seg = 0;
          r.along = 0;
          r.pause = 1 + Math.random() * 3;
          continue;
        }
        const a = r.route[r.seg],
          b = r.route[r.seg + 1];
        const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        r.along += dt * 34;
        if (r.along >= len) {
          r.seg++;
          r.along = 0;
        }
      }
    };

    const carPos = (car: Car) => {
      const lane = lanes[car.lane];
      const off = car.dir ? -0.24 : 0.24;
      return lane.axis === "i"
        ? { i: car.u, j: lane.at + 0.5 + off }
        : { i: lane.at + 0.5 - off, j: car.u };
    };
    const boatPos = (b: Boat) => {
      if (b.kind === "loop") {
        const a = b.p * Math.PI * 2;
        const i = 12.5 + Math.cos(a) * 15.5,
          j = 11 + Math.sin(a) * 13;
        return { i, j, ang: a + Math.PI / 2 };
      }
      // Ferry: pier → out to sea → back, with a pause at each end.
      const u = b.p < 0.5 ? b.p * 2 : 2 - b.p * 2;
      const e = u < 0.1 ? 0 : u > 0.9 ? 1 : (u - 0.1) / 0.8;
      return { i: 22.5, j: 19.5 + e * 6, ang: b.p < 0.5 ? Math.PI * 0.35 : -Math.PI * 0.65 };
    };

    const frame = (now: number) => {
      raf = 0;
      const dtMs = now - last;
      last = now;
      if (dtMs > 30) slow += 1;
      else slow = Math.max(0, slow - 0.2);
      if (!lite && slow > 40) {
        lite = true;
        resize();
      }
      const dt = Math.min(0.05, dtMs / 1000);
      const moving = !paused && !reduce.matches;
      if (moving) {
        t += dt;
        step(dt);
      }
      if (guide.scene === "city") stepGuide(reduce.matches ? 0 : dt, false);
      const m = camRef.current.metrics;
      if (!m) {
        raf = requestAnimationFrame(frame);
        return;
      }
      const v = camRef.current.getView();
      const dpr = el.width / Math.max(1, el.clientWidth);
      const sz = m.s * v.z;
      const W = el.clientWidth,
        H = el.clientHeight;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.fillStyle = pal.sea[0];
      c.fillRect(0, 0, el.width, el.height);
      c.setTransform(dpr * sz, 0, 0, dpr * sz, dpr * (W / 2 - v.x * sz), dpr * (H / 2 - v.y * sz));
      const x0 = v.x - W / 2 / sz,
        x1 = v.x + W / 2 / sz,
        y0 = v.y - H / 2 / sz,
        y1 = v.y + H / 2 / sz;
      paintSea(c, city, night, t, { x0, y0, x1, y1 }, lite);
      paintFoam(c, city, night, t);
      c.drawImage(ground, 0, 0, CITY_W, CITY_H);
      paintCanal2(c, city, night, t);
      if (night)
        paintReflections(
          c,
          city.lamps
            .filter((l) => wet(city.g[l.i + 1]?.[l.j]) || wet(city.g[l.i]?.[l.j + 1]))
            .map((l) => tileCenter(l.i + 1.2, l.j + 1.2)),
          t,
        );
      // Depth-sorted pass
      type D = { k: number; draw: () => void };
      const list: D[] = [];
      for (const b of s.boats) {
        const p = boatPos(b);
        const sc = tileCenter(p.i, p.j);
        list.push({ k: p.i + p.j, draw: () => drawBoat(c, sc.x, sc.y, p.ang, b.size, b.color, night, t) });
      }
      for (const tr of city.trees) {
        const sc = tileCenter(tr.i + 0.5, tr.j + 0.5);
        if (sc.x < x0 - 80 || sc.x > x1 + 80 || sc.y < y0 - 20 || sc.y > y1 + 120) continue;
        const seed = tr.i * 3 + tr.j;
        const kind = tr.kind === 0 ? (seed % 3 === 0 ? 3 : 0) : tr.kind === 2 ? (seed % 2 ? 2 : 4) : 1;
        list.push({ k: tr.i + tr.j + 1, draw: () => drawTree2(c, sc.x, sc.y + 8, kind, tr.s, night, t, seed) });
      }
      for (const l of city.lamps) {
        const sc = tileCenter(l.i + 0.8, l.j + 0.8);
        list.push({ k: l.i + l.j + 1.6, draw: () => drawLamp(c, sc.x, sc.y, night) });
      }
      for (const car of s.cars) {
        const p = carPos(car);
        const sc = tileCenter(p.i, p.j);
        const lane = lanes[car.lane];
        const dir = lane.axis === "i" ? (car.dir ? 1 : 0) : car.dir ? 3 : 2;
        list.push({ k: p.i + p.j, draw: () => drawCar(c, sc.x, sc.y, dir, car.color, night) });
      }
      for (const r of s.people) {
        const a = r.route[r.seg],
          b = r.route[Math.min(r.route.length - 1, r.seg + 1)];
        const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        const u = Math.min(1, r.along / len);
        const x = a.x + (b.x - a.x) * u,
          y = a.y + (b.y - a.y) * u;
        const tp = toTile(x, y);
        list.push({ k: tp.i + tp.j, draw: () => drawResident(c, x, y, r.coat, t, r.pause <= 0) });
      }
      if (set)
        for (const b of placed) {
          const sp = set[city.buildings.find((q2) => q2.slug === b.slug)!.cell];
          list.push({
            k: b.key,
            draw: () => {
              buildingShadow(c, b.x, b.y, night);
              const k = sp.scale;
              const dx = b.x - sp.ax * k,
                dy = b.y - sp.ay * k;
              c.drawImage(sp.img, dx, dy, sp.w * k, sp.h * k);
              const lit = hotRef.current === b.slug || selRef.current === b.slug;
              if (lit) {
                c.save();
                c.globalAlpha = 0.9;
                c.drawImage(sp.mask, dx, dy, sp.w * k, sp.h * k);
                c.restore();
              }
            },
          });
        }
      {
        const f = tileCenter(9.5, 10.5);
        list.push({ k: 9 + 10 + 1, draw: () => drawFountain(c, f.x, f.y, night, t) });
      }
      if (guide.scene === "city" && guide.visible) {
        const tp = toTile(guide.x, guide.y);
        list.push({
          k: tp.i + tp.j + 0.01,
          draw: () => {
            c.save();
            c.globalAlpha = guide.alpha;
            drawGuide(c, guide.x, guide.y, 44, guide.facing, guide.pose, guide.frame, night);
            c.restore();
          },
        });
      }
      list.sort((a, b) => a.k - b.k);
      for (const d of list) d.draw();
      // Atmosphere: soft haze toward the horizon
      c.setTransform(1, 0, 0, 1, 0, 0);
      const haze = c.createLinearGradient(0, 0, 0, el.height * 0.35);
      haze.addColorStop(0, night ? "rgba(6,14,34,0.55)" : "rgba(220,240,255,0.55)");
      haze.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = haze;
      c.fillRect(0, 0, el.width, el.height * 0.35);
      if (visible && !document.hidden) raf = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    });
    io.observe(el);
    const vis = () => {
      if (!document.hidden && visible && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };
    document.addEventListener("visibilitychange", vis);
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", vis);
    };
  }, [active, night, paused, sprites, city, placed, groundFor, camRef, hotRef, selRef]);

  /** Alpha-exact building hit test, front-most first. */
  const hit = useCallback(
    (cx: number, cy: number) => {
      const set = sprites[night ? "night" : "day"];
      const w = cam.toWorld(cx, cy);
      if (!set || !w) return "";
      const order = [...placed].sort((a, b) => b.key - a.key);
      for (const b of order) {
        const sp = set[city.buildings.find((q) => q.slug === b.slug)!.cell];
        const k = sp.scale;
        const lx = Math.floor((w.x - (b.x - sp.ax * k)) / k),
          ly = Math.floor((w.y - (b.y - sp.ay * k)) / k);
        if (lx < 0 || ly < 0 || lx >= sp.w || ly >= sp.h) continue;
        if (sp.alpha[(ly * sp.w + lx) * 4 + 3] > 90) return b.slug;
      }
      return "";
    },
    [sprites, night, cam, placed, city],
  );

  const s = cam.metrics?.s ?? 1;
  const roof = (slug: string) => roofHeight[slug] ?? 300;
  // Label collision avoidance: featured and focused buildings win, others yield.
  const z = cam.snap.z || 1;
  const narrow = cam.size.w < 700;
  const charW = narrow ? 6.8 : 8.8;
  const visiblePlates = (() => {
    const shown = new Set<string>();
    const boxes: { x0: number; x1: number; y0: number; y1: number }[] = [];
    const order = [...placed].sort((a, b) => {
      const pa = (a.slug === hot || a.slug === selected ? 0 : project(a.slug)?.featured ? 1 : 2) - (b.slug === hot || b.slug === selected ? 0 : project(b.slug)?.featured ? 1 : 2);
      return pa || a.key - b.key;
    });
    for (const b of order) {
      const name = project(b.slug)?.name ?? b.name;
      const w = (name.length * charW + 20) / (s * z),
        h = (narrow ? 22 : 28) / (s * z);
      const top = b.y - roof(b.slug);
      const box = { x0: b.x - w / 2, x1: b.x + w / 2, y0: top - h, y1: top };
      if (boxes.some((o) => o.x0 < box.x1 && box.x0 < o.x1 && o.y0 < box.y1 && box.y0 < o.y1)) continue;
      boxes.push(box);
      shown.add(b.slug);
    }
    return shown;
  })();
  return (
    <>
      <canvas
        ref={canvas}
        className="cityCanvas"
        aria-hidden="true"
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse") return;
          const h = hit(e.clientX, e.clientY);
          if (h !== hotRef.current) onHover(h);
          e.currentTarget.style.cursor = h ? "pointer" : "";
        }}
        onPointerLeave={() => onHover("")}
        onClick={(e) => {
          const h = hit(e.clientX, e.clientY);
          if (h) onEnter(h);
        }}
      />
      {failed && (
        <p className="cityNotice" role="status">
          The city art could not load. Use the list of projects instead.
        </p>
      )}
      <div className="cityLayer" ref={cam.bind} style={{ width: CITY_W * s, height: CITY_H * s }}>
        {cam.snap.z > 1.6 && cam.size.w > 700 && quarters.map((qq) => {
          const p = tileCenter(qq.i, qq.j);
          return (
            <span
              key={qq.name}
              className="quarterSign"
              aria-hidden="true"
              style={{ left: p.x * s, top: p.y * s }}
            >
              {qq.name}
            </span>
          );
        })}
        {placed.map((b) => {
          const st = project(b.slug);
          return (
            <button
              key={b.slug}
              className={"plate" + (hot === b.slug || selected === b.slug ? " lit" : "") + (visiblePlates.has(b.slug) ? "" : " yield")}
              style={{ left: b.x * s, top: (b.y - roof(b.slug) + 4) * s }}
              aria-label={(st?.name ?? b.name) + ", " + b.name + ", " + b.quarter + ". Enter building"}
              onFocus={() => onHover(b.slug)}
              onBlur={() => onHover("")}
              onClick={() => onEnter(b.slug)}
              onPointerEnter={() => onHover(b.slug)}
            >
              <span>{st?.name ?? b.name}</span>
            </button>
          );
        })}
      </div>
    </>
  );
}
export default memo(ProjectCity);
