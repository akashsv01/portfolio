"use client";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import Image from "next/image";
import { ArrowUpRight, ChevronLeft, ChevronRight, X } from "lucide-react";
import Icon from "@/components/ui/Icon";
import { studies, type Study } from "@/lib/studies";
import {
  painted,
  type PaintedDestination,
  type HotspotKind,
} from "@/lib/destinations";
import { buildCity } from "@/lib/projectCity";
import { drawGuide, facingFor, type Facing, type Pose } from "../engine/guide";
import { useLatest } from "../engine/useLatest";

const city = buildCity();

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

/** "How it works" as a live diagram: data travels through the real steps. */
function FlowDiagram({ p }: { p: Study }) {
  const [step, setStep] = useState(0);
  const n = p.flow.length;
  return (
    <div className="flowDiagram">
      <svg
        viewBox={`0 0 ${n * 120} 80`}
        role="img"
        aria-label={"Architecture: " + p.flow.map((f) => f[0]).join(" to ")}
      >
        {p.flow.map(([title], i) => (
          <g key={title}>
            {i < n - 1 && (
              <>
                <line
                  x1={i * 120 + 98}
                  y1="40"
                  x2={i * 120 + 126}
                  y2="40"
                  className="wire"
                />
                <circle r="3.5" className="packet">
                  <animateMotion
                    dur="1.6s"
                    begin={i * 0.4 + "s"}
                    repeatCount="indefinite"
                    path={`M${i * 120 + 98},40 L${i * 120 + 126},40`}
                  />
                </circle>
              </>
            )}
            <g
              className={"node" + (i === step ? " on" : "")}
              onClick={() => setStep(i)}
            >
              <rect x={i * 120 + 6} y="14" width="92" height="52" rx="8" />
              <text x={i * 120 + 52} y="35" textAnchor="middle" className="num">
                {String(i + 1).padStart(2, "0")}
              </text>
              <text x={i * 120 + 52} y="53" textAnchor="middle">
                {title.length > 13 ? title.slice(0, 12) + "…" : title}
              </text>
            </g>
          </g>
        ))}
      </svg>
      <ol className="flowSteps">
        {p.flow.map(([title, text], i) => (
          <li key={title}>
            <button aria-expanded={step === i} onClick={() => setStep(i)}>
              <span>{String(i + 1).padStart(2, "0")}</span> {title}
            </button>
            {step === i && <p>{text}</p>}
          </li>
        ))}
      </ol>
    </div>
  );
}

function Segment({ p, id }: { p: Study; id: HotspotKind }) {
  switch (id) {
    case "desk":
      return (
        <>
          <p className="lede">{p.desc}</p>
          <dl className="facts">
            <div>
              <dt>Role</dt>
              <dd>{p.role}</dd>
            </div>
            <div>
              <dt>Year</dt>
              <dd>{p.year}</dd>
            </div>
            <div>
              <dt>Domain</dt>
              <dd>{p.domain}</dd>
            </div>
          </dl>
          <h4>The problem</h4>
          <p>{p.problem}</p>
        </>
      );
    case "screen":
      return (
        <>
          <figure className="evidence onAir">
            {p.screen ? (
              <Image
                src={p.screen}
                alt={(p.caption ?? p.name) + " screen"}
                width={640}
                height={400}
                unoptimized
              />
            ) : (
              <Image
                src={p.image}
                alt=""
                width={640}
                height={426}
                unoptimized
              />
            )}
            <figcaption>
              {p.screen
                ? "Real product screen · " + p.caption
                : "Concept illustration, not a product screen"}
            </figcaption>
          </figure>
          {p.demo && (
            <a className="inline" href={p.demo} target="_blank" rel="noopener">
              Try the live replay desk <ArrowUpRight size={15} />
            </a>
          )}
        </>
      );
    case "gallery":
      return <FlowDiagram p={p} />;
    case "rack":
      return (
        <>
          <p>{p.decision}</p>
          <ul className="stackList">
            {p.skills.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </>
      );
    case "lounge":
      return (
        <>
          <p>{p.contribution}</p>
          <h4>Outcome</h4>
          <p>{p.outcome}</p>
        </>
      );
    case "roof":
      return (
        <ul className="links">
          <li>
            <a href={"/projects/" + p.slug}>
              Full case study with architecture <ArrowUpRight size={16} />
            </a>
          </li>
          <li>
            <a href={p.url} target="_blank" rel="noopener">
              <Icon name="github" size={16} /> Repository
            </a>
          </li>
          <li>
            <a href={p.source} target="_blank" rel="noopener">
              Representative source file <ArrowUpRight size={16} />
            </a>
          </li>
          {p.demo && (
            <li>
              <a href={p.demo} target="_blank" rel="noopener">
                Live demo <ArrowUpRight size={16} />
              </a>
            </li>
          )}
        </ul>
      );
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
  const site = city.buildings.find((b) => b.slug === slug);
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

  const order = studies.map((s) => s.slug);
  const idx = order.indexOf(slug);
  const prev = studies[(idx + order.length - 1) % order.length];
  const next = studies[(idx + 1) % order.length];
  const choose = (id: HotspotKind, at: number) => {
    const h = d.hotspots.find((x) => x.id === id)!;
    setSel(id);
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
      className={"interior painted " + phase + (target.at ? " engaged" : "")}
      style={style}
      tabIndex={-1}
      aria-label={p.name + " · " + d.room}
    >
      <div className="interiorBar">
        <button onClick={onBack}>
          <ChevronLeft size={18} />
          Project City
        </button>
        <span className="where">
          Akash World / Project City / {p.name} / {current.title}
        </span>
        <nav aria-label="Neighbouring buildings">
          <a
            href={"#" + prev.slug}
            aria-label={"Previous building: " + prev.name}
          >
            <ChevronLeft size={17} />
          </a>
          <a href={"#" + next.slug}>
            {next.name} <ChevronRight size={17} />
          </a>
        </nav>
        <button
          className="closeRoom"
          aria-label="Leave building"
          onClick={onBack}
        >
          <X size={19} />
        </button>
      </div>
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
                      aria-label={h.object + ": " + h.title}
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
                  style={{
                    left: (h.x / d.art.w) * 100 + "%",
                    top:
                      (Math.min(...h.area.map((q) => q[1])) / d.art.h) * 100 +
                      "%",
                  }}
                  aria-hidden="true"
                >
                  {h.object}
                  <small>{h.title}</small>
                </span>
              ))}
            </div>
          </div>
          <p className="sceneHint" aria-hidden="true">
            Select anything in the studio
          </p>
        </div>
        <aside className="rundown" aria-label={p.name + " rundown"}>
          <header>
            <small>
              {site?.quarter} · {p.domain} · {p.role}
            </small>
            <h2>{p.name}</h2>
          </header>
          <section className="segment" aria-live="polite" key={sel}>
            <p className="nowShowing">
              <i aria-hidden="true" /> Now showing · {current.object}
            </p>
            <h3>{current.title}</h3>
            <Segment p={p} id={sel} />
          </section>
          <nav className="running" aria-label="Running order">
            <p>Running order</p>
            <ol>
              {d.hotspots.map((h, k) => (
                <li key={h.id}>
                  <button
                    aria-current={sel === h.id ? "true" : undefined}
                    onClick={(e) => choose(h.id, e.timeStamp)}
                  >
                    <span>{String(k + 1).padStart(2, "0")}</span>
                    <b>{h.title}</b>
                    <em>{h.object}</em>
                  </button>
                </li>
              ))}
            </ol>
          </nav>
          <footer>
            <a className="primary" href={"/projects/" + p.slug}>
              Read the case study <ArrowUpRight size={16} />
            </a>
            {p.demo && (
              <a href={p.demo} target="_blank" rel="noopener">
                Live demo <ArrowUpRight size={16} />
              </a>
            )}
          </footer>
        </aside>
      </div>
    </article>
  );
}
export const hasPainted = (slug: string) => !!painted[slug];
