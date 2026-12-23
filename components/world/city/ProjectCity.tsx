"use client";
import {
  type CSSProperties,
  memo,
  useRef,
  useState,
  useEffect,
  useCallback,
} from "react";
import {
  CITY_W,
  CITY_H,
  buildCity,
  type CityBuilding,
} from "@/lib/projectCity";
import { project } from "@/lib/world";
import { useLatest } from "../engine/useLatest";
import { guide, stepGuide } from "../engine/walker";
import { drawGuide } from "../engine/guide";
import { debugPaths } from "../engine/debugPaths";
import { activity, architecturalLights } from "./render";
import { loadCity,
  loadGround, backdrop, type CityArt } from "./ground";
import { openWater, tide } from "./water";
import type { WorldCamera } from "../engine/camera";
const placed = [...buildCity().buildings].sort((a, b) => a.y - b.y);
// World-space clearances above the taller roof in each pair of atlases.
// Light blooms on the night sprites must never move a button on theme change.
const roofHeight: Record<string, number> = {
  "terrapin-events": 220,
  omnipitch: 285,
  kickoff: 272,
  terp: 257,
  "movie-mania": 262,
  snaptask: 234,
  tidewell: 297,
  "traffic-signs": 248,
  biteright: 239,
  healthcare: 271,
  phishing: 283,
  "delightful-drips": 295,
  poetry: 244,
};
const roof = (b: CityBuilding) => roofHeight[b.slug] ?? b.span;

const shortNames: Record<string, string> = {
  healthcare: "Healthcare platform",
  phishing: "Phishing detection",
  "traffic-signs": "Traffic sign classifier",
  poetry: "Poetry issue analytics",
};
const labelFor = (b: CityBuilding) =>
  shortNames[b.slug] ?? project(b.slug)?.name ?? b.name;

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
  const camRef = useLatest(cam),
    canvas = useRef<HTMLCanvasElement>(null),
    hotRef = useLatest(hot),
    selRef = useLatest(selected);
  const [art, setArt] = useState<CityArt>(),
    [failed, setFailed] = useState(false);
  const time = useRef(0);
  const [ground, setGround] = useState<HTMLImageElement>();
  useEffect(() => {
    let live = true;
    loadGround(night).then((image) => live && setGround(image), () => {});
    loadCity(night)
      .then((data) => {
        if (live) {
          setArt(data);
          setFailed(false);
        }
      })
      .catch(() => {
        if (live) setFailed(true);
      });
    return () => {
      live = false;
    };
  }, [night]);
  useEffect(() => {
    const el = canvas.current;
    if (!el || !active) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const c = el.getContext("2d");
    let frameId = 0,
      last = 0,
      slow = 0,
      lite = false,
      visible = true;
    const water = openWater();
    const opacity = new Map<number, number>();
    let stillFrame = "";
    const resize = () => {
      stillFrame = "";
      const dpr = Math.min(devicePixelRatio || 1, lite ? 1 : 1.7);
      el.width = Math.round(el.clientWidth * dpr);
      el.height = Math.round(el.clientHeight * dpr);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    resize();
    const frame = (now: number) => {
      frameId = 0;
      if (document.hidden || !visible) return;
      frameId = requestAnimationFrame(frame);
      const ms = last ? now - last : 16;
      const following = guide.scene === "city" && guide.moving;
      if (
        last &&
        !following &&
        !camRef.current.snap.moving &&
        ms < (lite || paused || reduce.matches ? 47 : 30)
      )
        return;
      last = now;
      if (!lite && ms > 52 && ++slow > 25) {
        lite = true;
        resize();
      }
      const dt = Math.min(0.09, ms / 1000);
      if (!paused && !reduce.matches) time.current += dt;
      const t = time.current;
      if (guide.scene === "city") stepGuide(reduce.matches ? 0 : dt, false);
      const m = camRef.current.metrics;
      if (!c || !m || !el.clientWidth) return;
      const v = camRef.current.getView(),
        sz = m.s * v.z,
        dpr = el.width / el.clientWidth;
      // A paused illustration only needs a repaint after a camera, actor or focus change.
      if ((paused || reduce.matches) && !following) {
        const state = [
          v.x,
          v.y,
          sz,
          guide.x,
          guide.y,
          guide.visible,
          guide.alpha,
          hotRef.current,
          selRef.current,
        ].join("/");
        if (stillFrame === state) return;
        stillFrame = state;
      } else stillFrame = "";
      c.resetTransform();
      c.clearRect(0, 0, el.width, el.height);
      if (!art && !ground) return;
      const dark = art?.night ?? night;
      c.setTransform(
        dpr * sz,
        0,
        0,
        dpr * sz,
        dpr * (el.clientWidth / 2 - v.x * sz),
        dpr * (el.clientHeight / 2 - v.y * sz),
      );
      if (!art) {
        backdrop(c, { image: ground! });
        return;
      }
      backdrop(c, art);
      tide(c, t, dark, lite, water);
      activity(c, t, dark, lite);
      const actorHeight = Math.max(50, (following ? 48 : 34) / sz);
      const drawActor = () => {
        c.save();
        c.globalAlpha = guide.alpha;
        drawGuide(
          c,
          guide.x,
          guide.y,
          actorHeight,
          guide.facing,
          guide.pose,
          guide.frame,
          dark,
          1,
        );
        c.restore();
      };
      let pending = guide.scene === "city" && guide.visible;
      for (const b of placed) {
        if (pending && guide.y < b.y - b.span * 0.24) {
          drawActor();
          pending = false;
        }
        const sp = art.sprites[b.cell],
          k = b.span * sp.scale;
        const x = b.x - sp.ax * k,
          y = b.y - sp.ay * k;
        // Keep the person visible under a foreground roof. Use the same
        // silhouette as pointer picking, so gaps between towers stay clear.
        const gx = Math.floor((guide.x - x) / k);
        const gy = Math.floor((guide.y - y - actorHeight * 0.65) / k);
        const occluded =
          !pending &&
          guide.scene === "city" &&
          guide.visible &&
          guide.alpha > 0 &&
          gx >= 0 &&
          gx < sp.w &&
          gy >= 0 &&
          gy < sp.h &&
          sp.alpha[4 * (gy * sp.w + gx) + 3] > 90;
        const target = occluded ? 0.34 : 1,
          previous = opacity.get(b.cell) ?? 1;
        const alpha =
          reduce.matches || paused
            ? target
            : previous + (target - previous) * (1 - Math.exp(-dt * 17));
        opacity.set(b.cell, alpha);
        c.globalAlpha = alpha;
        c.drawImage(sp.img, x, y, sp.w * k, sp.h * k);
        if (hotRef.current === b.slug || selRef.current === b.slug)
          c.drawImage(sp.mask, x, y, sp.w * k, sp.h * k);
        c.globalAlpha = 1;
      }
      architecturalLights(c, t, dark);
      if (pending) drawActor();
      if (process.env.NODE_ENV === "development") debugPaths(c, true);
    };
    const awaken = () => {
      if (!document.hidden && visible && !frameId) {
        last = 0;
        frameId = requestAnimationFrame(frame);
      }
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      awaken();
    });
    io.observe(el);
    document.addEventListener("visibilitychange", awaken);
    awaken();
    return () => {
      cancelAnimationFrame(frameId);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", awaken);
    };
  }, [active, art, ground, night, paused, camRef, hotRef, selRef]);
  /** Alpha-exact building hit test, front-most first. */
  const hit = useCallback(
    (cx: number, cy: number) => {
      const set = art?.sprites;
      const w = cam.toWorld(cx, cy);
      if (!set || !w) return "";
      const order = [...placed].sort((a, b) => b.y - a.y);
      for (const b of order) {
        const sp = set[b.cell];
        const k = sp.scale * b.span;
        const lx = Math.floor((w.x - (b.x - sp.ax * k)) / k),
          ly = Math.floor((w.y - (b.y - sp.ay * k)) / k);
        if (lx < 0 || ly < 0 || lx >= sp.w || ly >= sp.h) continue;
        if (sp.alpha[(ly * sp.w + lx) * 4 + 3] > 90) return b.slug;
      }
      return "";
    },
    [art, cam],
  );

  const s = cam.metrics?.s ?? 1;
  // Test the real label dimensions in screen pixels. The map scales, the
  // type does not. All roofs compete for space on equal terms at rest.
  const [sizes, setSizes] = useState(
    new Map<string, { w: number; h: number }>(),
  );
  const layer = useRef<HTMLDivElement>(null);
  const bind = cam.bind;
  const bindLayer = useCallback(
    (node: HTMLDivElement | null) => {
      layer.current = node;
      bind(node);
    },
    [bind],
  );
  useEffect(() => {
    const labels = layer.current?.querySelectorAll<HTMLButtonElement>(
      "button[data-project]",
    );
    if (!labels?.length) return;
    const observer = new ResizeObserver((entries) => {
      const next = new Map<string, { w: number; h: number }>();
      for (const { target } of entries) {
        const label = target as HTMLButtonElement;
        next.set(label.dataset.project!, {
          w: label.offsetWidth,
          h: label.offsetHeight,
        });
      }
      setSizes((prev) => new Map([...prev, ...next]));
    });
    labels.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);
  const z = cam.snap.z || 1;
  const narrow = cam.size.w < 700;
  const visiblePlates = (() => {
    const positions = new Map<string, number>();
    const boxes: { x: number; y: number; w: number; h: number }[] = [];
    const priority = hot || selected;
    const order = priority
      ? [...placed].sort(
          (a, b) => Number(b.slug === priority) - Number(a.slug === priority),
        )
      : placed;
    for (const b of order) {
      const chosen = b.slug === priority;
      if (!chosen && !art) continue;
      const { w, h } = sizes.get(b.slug) ?? {
        w: labelFor(b).length * 7.8 + 23,
        h: 33,
      };
      const cx = cam.size.w / 2 + (b.x - cam.snap.x) * s * z;
      const cy = cam.size.h / 2 + (b.y - roof(b) + 4 - cam.snap.y) * s * z;
      if (
        !chosen &&
        (cx - w / 2 < 5 ||
          cx + w / 2 > cam.size.w - 5 ||
          cy < 4 ||
          cy > cam.size.h - 5)
      )
        continue;
      // A short, straight leader can move up one line above a nearby plate.
      // Avoid stealing space from another address if only a sliver is in frame.
      for (const rise of [0, 12, h + 6]) {
        const box = { x: cx - w / 2, y: cy - h - rise, w, h };
        if (
          !chosen &&
          (box.y < 4 ||
            boxes.some(
              (o) =>
                o.x < box.x + w + 6 &&
                box.x < o.x + o.w + 6 &&
                o.y < box.y + h + 4 &&
                box.y < o.y + o.h + 4,
            ))
        )
          continue;
        boxes.push(box);
        positions.set(b.slug, rise);
        break;
      }
    }
    return positions;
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
      <div
        className="cityLayer"
        ref={bindLayer}
        style={{ width: CITY_W * s, height: CITY_H * s }}
      >
        {placed.map((b) => {
          const st = project(b.slug);
          return (
            <button
              key={b.slug}
              className={
                "plate" +
                (hot === b.slug || selected === b.slug ? " lit" : "") +
                (visiblePlates.has(b.slug) ? "" : " yield")
              }
              data-project={b.slug}
              style={
                {
                  left: b.x * s,
                  top: (b.y - roof(b) + 4) * s,
                  "--rise": (visiblePlates.get(b.slug) ?? 0) + "px",
                } as CSSProperties
              }
              aria-label={
                (st?.name ?? b.name) +
                ", " +
                b.name +
                ", " +
                b.quarter +
                ". Enter building"
              }
              onFocus={(e) => {
                onHover(b.slug);
                if (e.currentTarget.matches(":focus-visible"))
                  cam.focus(
                    b.x,
                    b.y - b.span * 0.52,
                    Math.max(cam.getView().z, narrow ? 2.1 : 1.2),
                  );
              }}
              onBlur={() => onHover("")}
              onClick={() => onEnter(b.slug)}
              onPointerEnter={() => onHover(b.slug)}
              onPointerLeave={() => onHover("")}
            >
              <span>{labelFor(b)}</span>
            </button>
          );
        })}
      </div>
    </>
  );
}
export default memo(ProjectCity);
