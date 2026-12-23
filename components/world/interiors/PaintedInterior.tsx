"use client";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { studies, type Study } from "@/lib/studies";
import {
  painted,
  type PaintedDestination,
  type HotspotKind,
} from "@/lib/destinations";
import { LocationBar } from "./LocationBar";
import { ProjectActions } from "./ProjectExhibit";
import { ProjectCapture } from "./ProjectCapture";
import { RelatedProjects } from "./ProjectReading";
import { Workflow } from "./Workflow";
import "@/app/project-edition.css";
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

const sections: Record<HotspotKind, { label: string; heading: string }> = {
  desk: { label: "Overview", heading: "A closer look at the play" },
  screen: { label: "Match replay", heading: "Match replay" },
  gallery: { label: "Commentary", heading: "How a play becomes commentary" },
  rack: { label: "Architecture", heading: "The replay clock" },
  lounge: { label: "My contribution", heading: "My contribution" },
  roof: { label: "Related projects", heading: "Related projects" },
};

function Segment({ p, id }: { p: Study; id: HotspotKind }) {
  switch (id) {
    case "desk":
      return <p className="project-intro">{p.desc}</p>;
    case "screen":
      return (
        <>
          {p.screen && <ProjectCapture slug={p.slug} src={p.screen} caption={p.caption} eager />}
          <p>{p.outcome}</p>
        </>
      );
    case "gallery":
      return <Workflow study={p} />;
    case "rack":
      return (
        <>
          <p>{p.decision}</p>
          <p className="project-stack">{p.skills.join(" · ")}</p>
        </>
      );
    case "lounge":
      return <p>{p.contribution}</p>;
    case "roof":
      return <RelatedProjects slug={p.slug} />;
  }
}

export function PaintedInterior({
  slug,
  night,
  onBack,
}: {
  slug: string;
  night: boolean;
  onBack: () => void;
}) {
  const d = painted[slug];
  const p = studies.find((s) => s.slug === slug)!;
  const [sel, setSel] = useState<HotspotKind>("desk");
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
  const [phase, setPhase] = useState<"start" | "open">("start");
  const ref = useRef<HTMLElement>(null);

  // The live city handles the approach. Reveal the studio directly in place.
  useLayoutEffect(() => {
    ref.current?.focus({ preventScroll: true });
    const id = requestAnimationFrame(() => setPhase("open"));
    return () => cancelAnimationFrame(id);
  }, [d]);

  const panel = useRef<HTMLElement>(null);
  const choose = (id: HotspotKind, at: number) => {
    const h = d.hotspots.find((x) => x.id === id)!;
    setSel(id);
    if (panel.current) {
      panel.current.scrollTop = 0;
      if (panel.current.getBoundingClientRect().top > window.innerHeight / 3) {
        panel.current.scrollIntoView({ block: "start", behavior: "instant" });
      }
    }
    setSeen((s) => new Set(s).add(id));
    setTarget({ stand: h.stand, x: h.x, y: h.y, at });
  };
  const current = d.hotspots.find((h) => h.id === sel)!;
  const lit = hover ?? sel;
  const style = {
    "--studio-bg": night ? d.background.night : d.background.day,
    "--fx": (current.x / d.art.w) * 100 + "%",
    "--fy": (current.y / d.art.h) * 100 + "%",
  } as CSSProperties;
  return (
    <article
      ref={ref}
      className={"interior painted " + phase + " destination" + (target.at ? " engaged" : "")}
      data-destination={slug}
      data-light={night ? "night" : "day"}
      style={style}
      tabIndex={-1}
      aria-label={p.name + " · " + d.room}
    >
      <LocationBar place={slug} leave={onBack} />
      <div className="studio">
        <div className="scene">
          <div
            className="frame"
            style={{ aspectRatio: d.art.w + " / " + d.art.h }}
          >
            <div className="lens">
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
                aria-label="Exhibits in the studio"
                role="group"
              >
                <defs>
                  <filter
                    id="objGlow"
                    x="-20%"
                    y="-20%"
                    width="140%"
                    height="140%"
                  >
                    <feGaussianBlur stdDeviation="6" />
                  </filter>
                </defs>
                {d.hotspots.map((h) => {
                  const pts = h.area.map((q) => q.join(",")).join(" ");
                  return (
                    <g
                      key={h.id}
                      className={
                        "obj" +
                        (lit === h.id ? " lit" : "") +
                        (sel === h.id ? " sel" : "")
                      }
                      role="button"
                      tabIndex={0}
                      aria-pressed={sel === h.id}
                      aria-label={h.object + ", " + sections[h.id].label}
                      onPointerEnter={() => setHover(h.id)}
                      onPointerLeave={() => setHover(null)}
                      onFocus={() => setHover(h.id)}
                      onBlur={() => setHover(null)}
                      onClick={(e) => choose(h.id, e.timeStamp)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          choose(h.id, e.timeStamp);
                        }
                      }}
                    >
                      <polygon
                        points={pts}
                        className="halo"
                        filter="url(#objGlow)"
                      />
                      <polygon points={pts} className="edge" />
                      {!seen.has(h.id) && (
                        <circle cx={h.x} cy={h.y} r="5" className="hint" />
                      )}
                    </g>
                  );
                })}
              </svg>
              {d.hotspots.map((h) => (
                <span
                  key={h.id}
                  className={"objLabel" + (lit === h.id ? " show" : "")}
                  data-object={h.id}
                  style={{
                    left: (h.x / d.art.w) * 100 + "%",
                    top:
                      (Math.min(...h.area.map((q) => q[1])) / d.art.h) * 100 +
                      "%",
                  }}
                  aria-hidden="true"
                >
                  {h.object}
                  <small>{sections[h.id].label}</small>
                </span>
              ))}
            </div>
          </div>
          <p className="sceneHint" aria-hidden="true">
            Choose an object to explore the studio
          </p>
        </div>
        <aside ref={panel} className="rundown project-edition" aria-label={p.name + " broadcast studio"}>
          <header>
            <h2>{p.name}</h2>
            <p className="project-meta">{p.role} · {p.year} · {p.domain}</p>
          </header>
          <nav className="studio-chapters" aria-label="Explore the studio">
            {d.hotspots.map((h) => (
              <button
                type="button"
                key={h.id}
                aria-pressed={sel === h.id}
                aria-controls="studio-segment"
                onFocus={() => setHover(h.id)}
                onBlur={() => setHover(null)}
                onPointerEnter={() => setHover(h.id)}
                onPointerLeave={() => setHover(null)}
                onClick={(e) => choose(h.id, e.timeStamp)}
              >
                {sections[h.id].label}
              </button>
            ))}
          </nav>
          <div id="studio-segment" aria-live="polite">
            <section className="segment" key={sel}>
              <p className="nowShowing"><i aria-hidden="true" />{current.object}</p>
              {sel !== "roof" && <h3>{sections[sel].heading}</h3>}
              <Segment p={p} id={sel} />
            </section>
          </div>
          <footer>
            <ProjectActions study={p} />
          </footer>
        </aside>
      </div>
    </article>
  );
}
export const hasPainted = (slug: string) => !!painted[slug];
