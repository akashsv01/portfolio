"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowDown, ChevronLeft, ChevronRight } from "lucide-react";
import {
  painted,
  type PaintedDestination,
  type HotspotKind,
} from "@/lib/destinations";
import { drawGuide, facingFor, type Facing, type Pose } from "../engine/guide";
import { useLatest } from "../engine/useLatest";

/** Shortest path on the studio floor graph (a handful of nodes). */
function floorRoute(
  d: PaintedDestination,
  from: string,
  to: string,
): [number, number][] {
  const { nodes, edges } = d.floor;
  const prev = new Map<string, string>();
  const seen = new Set([from]);
  const queue = [from];
  while (queue.length) {
    const u = queue.shift()!;
    if (u === to) break;
    for (const [a, b] of edges) {
      const v = a === u ? b : b === u ? a : "";
      if (v && !seen.has(v)) {
        seen.add(v);
        prev.set(v, u);
        queue.push(v);
      }
    }
  }
  const path = [to];
  while (path[0] !== from && prev.has(path[0]))
    path.unshift(prev.get(path[0])!);
  return path.map((n) => nodes[n]);
}

/** Ambient life and the guide, drawn over the painting in its own pixels. */
function AmbientLayer({
  d,
  night,
  target,
}: {
  d: PaintedDestination;
  night: boolean;
  target: { stand: string; x: number; y: number; at: number };
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const targetRef = useLatest(target);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const c = el.getContext("2d");
    if (!c) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0,
      last = 0,
      visible = true,
      clock = 0;
    const t0 = performance.now();
    const fit = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      el.width = Math.round(el.clientWidth * dpr);
      el.height = Math.round(el.clientHeight * dpr);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    const players = Array.from({ length: 14 }, (_, k) => ({
      u: ((k * 37) % 100) / 100,
      v: ((k * 53) % 100) / 100,
      team: k % 2,
      sp: 0.03 + ((k * 7) % 5) * 0.01,
      ph: k,
    }));
    const g = {
      x: d.floor.nodes.door[0],
      y: d.floor.nodes.door[1],
      node: "door",
      route: [] as [number, number][],
      facing: "nw" as Facing,
      arrivedAt: 0,
      seenAt: -1,
    };
    const draw = (now: number) => {
      raf = 0;
      if (now - last < 30) {
        raf = requestAnimationFrame(draw);
        return;
      }
      const dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now;
      clock += reduce.matches ? 0 : dt;
      const t = reduce.matches ? 0 : Math.max(0, (now - t0) / 1000);
      const tg = targetRef.current;
      if (tg.at !== g.seenAt) {
        g.seenAt = tg.at;
        if (tg.stand !== g.node) {
          g.route = floorRoute(d, g.node, tg.stand).slice(1);
          g.node = tg.stand;
        } else g.arrivedAt = now;
        if (reduce.matches && g.route.length) {
          const end = g.route[g.route.length - 1];
          g.x = end[0];
          g.y = end[1];
          g.route = [];
          g.arrivedAt = now;
        }
      }
      let pose: Pose = "idle";
      if (g.route.length) {
        const [nx, ny] = g.route[0];
        const dx = nx - g.x,
          dy = ny - g.y,
          dist = Math.hypot(dx, dy);
        const step = 150 * dt;
        g.facing = facingFor(dx, dy, g.facing);
        if (dist <= step) {
          g.x = nx;
          g.y = ny;
          g.route.shift();
          if (!g.route.length) g.arrivedAt = now;
        } else {
          g.x += (dx / dist) * step;
          g.y += (dy / dist) * step;
        }
        pose = "walk";
      } else {
        g.facing = facingFor(tg.x - g.x, tg.y - g.y, g.facing);
        const since = (now - g.arrivedAt) / 1000;
        pose =
          tg.at === 0
            ? t < 2.2
              ? "wave"
              : "idle"
            : since < 2.4
              ? "point"
              : "idle";
      }
      const k = el.width / d.art.w;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, el.width, el.height);
      c.setTransform(k, 0, 0, k, 0, 0);
      for (const a of d.ambient) {
        if (a.kind === "tally") {
          if (Math.sin((t / a.period) * Math.PI * 2 + a.phase) <= -0.2)
            continue;
          c.fillStyle = "rgba(255,40,40,0.95)";
          c.fillRect(a.x - 2, a.y - 2, 4, 4);
          const gr = c.createRadialGradient(a.x, a.y, 0, a.x, a.y, 12);
          gr.addColorStop(0, "rgba(255,60,60,0.55)");
          gr.addColorStop(1, "rgba(255,60,60,0)");
          c.fillStyle = gr;
          c.fillRect(a.x - 12, a.y - 12, 24, 24);
        } else if (a.kind === "lamp") {
          const pulse = 0.35 + 0.35 * (0.5 + 0.5 * Math.sin(t * 2.2));
          const cx = a.x + a.w / 2,
            cy = a.y + a.h / 2;
          const gr = c.createRadialGradient(cx, cy, 0, cx, cy, a.w);
          gr.addColorStop(0, `rgba(${a.color},${pulse})`);
          gr.addColorStop(1, `rgba(${a.color},0)`);
          c.fillStyle = gr;
          c.fillRect(a.x - a.w / 2, a.y - a.w / 2, a.w * 2, a.w * 2);
        } else if (a.kind === "pitch") {
          const w = a.x1 - a.x0,
            h = a.y1 - a.y0;
          const pos = players.map((p) => ({
            x:
              a.x0 +
              w *
                (0.08 +
                  0.84 *
                    (0.5 +
                      0.45 * Math.sin(t * p.sp * 6 + p.ph * 1.7 + p.u * 6))),
            y:
              a.y0 +
              h *
                (0.12 +
                  0.76 *
                    (0.5 + 0.45 * Math.cos(t * p.sp * 5 + p.ph + p.v * 6))),
            team: p.team,
          }));
          const pass =
            ((Math.floor(t / 2.4) % pos.length) + pos.length) % pos.length;
          const from = pos[pass],
            to = pos[(pass + 3) % pos.length];
          const u = (t % 2.4) / 2.4;
          c.strokeStyle = "rgba(255,255,255,0.85)";
          c.setLineDash([4, 4]);
          c.lineWidth = 1.4;
          c.beginPath();
          c.moveTo(from.x, from.y);
          c.lineTo(
            from.x + (to.x - from.x) * Math.min(1, u * 1.6),
            from.y + (to.y - from.y) * Math.min(1, u * 1.6),
          );
          c.stroke();
          c.setLineDash([]);
          for (const p of pos) {
            c.fillStyle = p.team ? "#ff4d4d" : "#2f6bff";
            c.fillRect(p.x - 2.5, p.y - 2.5, 5, 5);
            c.fillStyle = "rgba(255,255,255,0.9)";
            c.fillRect(p.x - 1, p.y - 1, 2, 2);
          }
        } else if (a.kind === "flicker") {
          const n =
            Math.sin(t * (1.3 + a.seed * 0.37) + a.seed * 9) *
            Math.sin(t * 0.7 + a.seed);
          c.fillStyle =
            n > 0
              ? `rgba(255,255,255,${n * 0.14})`
              : `rgba(0,10,40,${-n * 0.18})`;
          c.fillRect(a.x0, a.y0, a.x1 - a.x0, a.y1 - a.y0);
        } else if (a.kind === "wave") {
          c.fillStyle = "rgba(4,24,30,0.85)";
          c.fillRect(a.x0, a.y0, a.x1 - a.x0, a.y1 - a.y0);
          c.fillStyle = "#4dffd2";
          const bars = 14,
            bw = (a.x1 - a.x0) / bars;
          for (let i = 0; i < bars; i++) {
            const hgt =
              (0.2 +
                0.8 *
                  Math.abs(Math.sin(t * 6 + i * 0.9) * Math.sin(t * 2.3 + i))) *
              (a.y1 - a.y0 - 4);
            c.fillRect(
              a.x0 + i * bw + 1,
              (a.y0 + a.y1) / 2 - hgt / 2,
              bw - 2,
              hgt,
            );
          }
        }
      }
      drawGuide(
        c,
        g.x,
        g.y,
        d.guide.height,
        g.facing,
        pose,
        Math.floor(clock * 9),
        night,
        0.6,
      );
      if (visible && !document.hidden) raf = requestAnimationFrame(draw);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(draw);
    });
    io.observe(el);
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, [d, night, targetRef]);
  return <canvas ref={ref} className="ambient" aria-hidden="true" />;
}

/** Every object leads to a section of the shared project page. */
const exhibits: Record<HotspotKind, { note: string; target?: string }> = {
  desk: { note: "Choose an object to look around" },
  screen: { note: "Product screen", target: ".project-capture" },
  gallery: { note: "How a play becomes commentary", target: ".project-flow" },
  rack: { note: "Technology", target: ".project-edition > .project-stack" },
  lounge: { note: "My contribution", target: ".project-notes" },
  roof: { note: "Related projects", target: ".project-related" },
};

/** The broadcast studio, shown in the art position of the shared project cover. */
export function StudioExhibit({
  slug,
  night,
}: {
  slug: string;
  night: boolean;
}) {
  const d = painted[slug];
  const [index, setIndex] = useState(0);
  const [hover, setHover] = useState<HotspotKind | null>(null);
  const [seen, setSeen] = useState<Set<HotspotKind>>(
    () => new Set<HotspotKind>(["desk"]),
  );
  const [target, setTarget] = useState({
    stand: "door",
    x: d.hotspots[0].x,
    y: d.hotspots[0].y,
    at: 0,
  });
  const figure = useRef<HTMLElement>(null);
  const count = d.hotspots.length;
  const current = d.hotspots[index];
  const lit = hover ?? current.id;
  const exhibit = exhibits[current.id];

  function choose(next: number, at: number) {
    const i = (next + count) % count;
    const h = d.hotspots[i];
    setIndex(i);
    setSeen((s) => new Set(s).add(h.id));
    setTarget({ stand: h.stand, x: h.x, y: h.y, at });
  }

  function show(selector: string) {
    const section = figure.current
      ?.closest(".interior")
      ?.querySelector<HTMLElement>(selector);
    if (!section) return;
    section.tabIndex = -1;
    section.focus({ preventScroll: true });
    section.scrollIntoView({
      block: "center",
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }

  return (
    <figure
      ref={figure}
      className={"project-art studio" + (target.at ? " engaged" : "")}
    >
      <div
        className="lens"
        style={{ aspectRatio: d.art.w + " / " + d.art.h }}
      >
        <picture>
          <source
            media="(max-width: 900px)"
            srcSet={night ? d.art.small.night : d.art.small.day}
          />
          <img
            className="art"
            src={night ? d.art.night : d.art.day}
            alt={
              "Cutaway of the " +
              d.room +
              ": " +
              d.hotspots.map((h) => h.object.toLowerCase()).join(", ")
            }
            width={d.art.w}
            height={d.art.h}
          />
        </picture>
        <AmbientLayer d={d} night={night} target={target} />
        <svg
          className="objects"
          viewBox={`0 0 ${d.art.w} ${d.art.h}`}
          aria-label={"Objects in the " + d.room}
          role="group"
        >
          <defs>
            <filter id="objGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="6" />
            </filter>
          </defs>
          {d.hotspots.map((h, i) => {
            const pts = h.area.map((q) => q.join(",")).join(" ");
            return (
              <g
                key={h.id}
                className={
                  "obj" +
                  (lit === h.id ? " lit" : "") +
                  (index === i ? " sel" : "")
                }
                role="button"
                tabIndex={0}
                aria-pressed={index === i}
                aria-label={h.object + ", " + exhibits[h.id].note}
                onPointerEnter={() => setHover(h.id)}
                onPointerLeave={() => setHover(null)}
                onFocus={() => setHover(h.id)}
                onBlur={() => setHover(null)}
                onClick={(e) => choose(i, e.timeStamp)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    choose(i, e.timeStamp);
                  }
                }}
              >
                <polygon points={pts} className="halo" filter="url(#objGlow)" />
                <polygon points={pts} className="edge" />
                {!seen.has(h.id) && (
                  <circle cx={h.x} cy={h.y} r="5" className="hint" />
                )}
              </g>
            );
          })}
        </svg>
      </div>
      <figcaption>
        <button
          type="button"
          aria-label="Previous object"
          onClick={(e) => choose(index - 1, e.timeStamp)}
        >
          <ChevronLeft size={18} aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="Next object"
          onClick={(e) => choose(index + 1, e.timeStamp)}
        >
          <ChevronRight size={18} aria-hidden="true" />
        </button>
        <span className="studio-note" aria-live="polite">
          <strong>{current.object}</strong>
          {exhibit.target ? (
            <button type="button" onClick={() => show(exhibit.target!)}>
              {exhibit.note} <ArrowDown size={15} aria-hidden="true" />
            </button>
          ) : (
            <span>{exhibit.note}</span>
          )}
        </span>
        <small>Concept illustration</small>
      </figcaption>
    </figure>
  );
}

export const studioFor = (slug: string) => painted[slug];
