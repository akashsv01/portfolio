"use client";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import Image from "next/image";
import { ArrowUpRight, ChevronLeft, ChevronRight, Download, Mail, X } from "lucide-react";
import Icon from "@/components/ui/Icon";
import { personal, experiences, education } from "@/lib/data";
import { certifications } from "@/lib/certifications";
import { honors } from "@/lib/honors";
import { skillsNetworkGroups } from "@/lib/skills";
import { studies, type Study } from "@/lib/studies";
import { building, places, project, matchesSkill } from "@/lib/world";
import { buildCity } from "@/lib/projectCity";
import { Room, type RoomKind, type RoomTheme } from "./Room";
import { DistrictIcon } from "../MapScene";

const themes: Record<Exclude<RoomKind, "project">, RoomTheme> = {
  about: { wallL: "#efe3cc", wallR: "#e6d6b8", floorA: "#f4ece0", floorB: "#d9cbb2", trim: "#c7b08a", accent: "#b8892f", light: "#ffe2a6" },
  experience: { wallL: "#c9d3df", wallR: "#a9bfd4", floorA: "#d7dde4", floorB: "#c4ccd6", trim: "#6f8299", accent: "#2a62c9", light: "#cfe6ff" },
  skills: { wallL: "#123c41", wallR: "#0f3237", floorA: "#1b3e42", floorB: "#163539", trim: "#2fc6d6", accent: "#46f0e0", light: "#46f0e0" },
  automation: { wallL: "#2a1d55", wallR: "#21174a", floorA: "#3a2d6b", floorB: "#30245c", trim: "#9b84ff", accent: "#c4a8ff", light: "#b49cff" },
  education: { wallL: "#a8503c", wallR: "#94442f", floorA: "#8a5a3a", floorB: "#7a4d30", trim: "#e2c48a", accent: "#2f7d4f", light: "#ffe0a0" },
  honors: { wallL: "#f6f3ec", wallR: "#ece7dc", floorA: "#e9e2d4", floorB: "#ddd4c2", trim: "#b9a77a", accent: "#c79a2b", light: "#fff3cc" },
  contact: { wallL: "#000", wallR: "#000", floorA: "#a8754a", floorB: "#8e6240", trim: "#5a3a24", accent: "#e8574a", light: "#ffd27a" },
};
/** Per-building palettes so every project room is dressed differently. */
const projectThemes: Record<string, [string, string, string]> = {
  kickoff: ["#2f7d3c", "#cfd8e3", "#9be15d"],
  tidewell: ["#1f6f8b", "#e9f3f5", "#5fd4e6"],
  omnipitch: ["#1d4fb8", "#d7e2f4", "#64e08a"],
  snaptask: ["#e47a26", "#f6e7d6", "#ffd23f"],
  terp: ["#a8343a", "#f1e6cf", "#f2c14e"],
  "movie-mania": ["#9b2230", "#f3dccd", "#ffcf5c"],
  biteright: ["#2e8a57", "#fbe8cf", "#ff8c42"],
  healthcare: ["#2f9e7a", "#eef4f2", "#39d98a"],
  phishing: ["#5a3aa8", "#e6def7", "#c48bff"],
  "traffic-signs": ["#d6a515", "#fbf1cc", "#e8574a"],
  "delightful-drips": ["#4f9a6a", "#e8f4ea", "#f19ac2"],
  poetry: ["#2d4f9a", "#e8e4f2", "#e2c48a"],
};
const city = buildCity();

export function Interior({
  place,
  night,
  origin,
  content,
  onBack,
  onClose,
}: {
  place: string;
  night: boolean;
  origin: { x: number; y: number } | null;
  content?: ReactNode;
  onBack: () => void;
  onClose: () => void;
}) {
  const p = project(place);
  const kind: RoomKind = p ? "project" : place === "certifications" ? "honors" : place === "testimonials" ? "experience" : (place as RoomKind);
  const ref = useRef<HTMLElement>(null);
  const [opened, setOpened] = useState(false);
  useEffect(() => {
    const el = ref.current;
    el?.focus({ preventScroll: true });
    el?.scrollTo(0, 0);
    const id = requestAnimationFrame(() => setOpened(true));
    return () => cancelAnimationFrame(id);
  }, [place]);
  const theme: RoomTheme = p
    ? (() => {
        const [a, b, c] = projectThemes[p.slug] ?? ["#334", "#eee", "#8cdeff"];
        return { wallL: b, wallR: shade(b, -0.06), floorA: shade(a, -0.35), floorB: shade(a, -0.45), trim: a, accent: c, light: c };
      })()
    : themes[kind as Exclude<RoomKind, "project">];
  const site = p ? city.buildings.find((b) => b.slug === p.slug) : null;
  const loc = places.find((x) => x.id === (kind === "project" ? "projects" : kind));
  const order = p ? studies.map((s) => s.slug) : places.map((x) => x.id);
  const idx = order.indexOf(p ? p.slug : kind);
  const prev = order[(idx + order.length - 1) % order.length];
  const next = order[(idx + 1) % order.length];
  const name = (id: string) => project(id)?.name ?? places.find((x) => x.id === id)?.name ?? id;
  const style = {
    "--ox": (origin?.x ?? (typeof window !== "undefined" ? innerWidth / 2 : 600)) + "px",
    "--oy": (origin?.y ?? 400) + "px",
    "--room-accent": theme.accent,
    "--room-trim": theme.trim,
  } as CSSProperties;
  return (
    <article
      ref={ref}
      className={"interior in-" + kind + (opened ? " open" : "")}
      style={style}
      tabIndex={-1}
      aria-label={(p?.name ?? loc?.name ?? "Destination") + " · " + (site?.name ?? loc?.site ?? "")}
    >
      <div className="interiorBar">
        <button onClick={onBack}>
          <ChevronLeft size={18} />
          {p ? "Project City" : "Island"}
        </button>
        <span className="where">
          <DistrictIcon id={p ? "projects" : kind} />
          {site?.name ?? loc?.site}
        </span>
        <nav aria-label="Nearby destinations">
          <a href={"#" + prev} aria-label={"Previous: " + name(prev)}>
            <ChevronLeft size={17} />
          </a>
          <a href={"#" + next}>
            {name(next)} <ChevronRight size={17} />
          </a>
        </nav>
        <button className="closeRoom" aria-label="Leave building" onClick={onClose}>
          <X size={19} />
        </button>
      </div>
      <div className="stage">
        <Room kind={kind} theme={theme} night={night} />
        <div className="exhibits">{p ? <ProjectExhibits p={p} quarter={site?.quarter} /> : exhibits(kind, place)}</div>
      </div>
      {content && <div className="reading chapter">{content}</div>}
    </article>
  );
}

function shade(hex: string, k: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.round(Math.min(255, Math.max(0, k < 0 ? v * (1 + k) : v + (255 - v) * k)));
  return "#" + [f((n >> 16) & 255), f((n >> 8) & 255), f(n & 255)].map((v) => v.toString(16).padStart(2, "0")).join("");
}
const at = (x: number, y: number, extra?: CSSProperties): CSSProperties => ({ left: x + "%", top: y + "%", ...extra });
/**
 * Mount an exhibit on a wall plane. u runs from the back corner (0) to the
 * front edge (1); v is height (0 floor, 1 ceiling). The element's top-left
 * corner sits at (u0, v) and it spans to u1, skewed to the wall's slope.
 */
const onLeft = (u0: number, u1: number, v: number): CSSProperties => ({
  left: ((600 - 500 * u0) / 1200) * 100 + "%",
  top: ((230 + 250 * u0 - 210 * v) / 600) * 100 + "%",
  width: ((500 * (u0 - u1)) / 1200) * 100 + "%",
});
const onRight = (u0: number, u1: number, v: number): CSSProperties => ({
  left: ((600 + 500 * u0) / 1200) * 100 + "%",
  top: ((230 + 250 * u0 - 210 * v) / 600) * 100 + "%",
  width: ((500 * (u1 - u0)) / 1200) * 100 + "%",
});
function openDetail(id: string) {
  const d = document.getElementById(id);
  if (d instanceof HTMLDetailsElement) d.open = true;
  d?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function exhibits(kind: RoomKind, place: string) {
  switch (kind) {
    case "about":
      return (
        <>
          <div className="plaque carved wallL" style={onLeft(0.86, 0.14, 0.9)}>
            <small>City Hall · Central Plaza</small>
            <h2>{personal.name}</h2>
            <p>{personal.tagline}</p>
          </div>
          <div className="standing" style={at(50, 52)}>
            <h3>What I build</h3>
            <p>AI tools for network engineers and backend systems for real-time apps.</p>
          </div>
          <div className="standing" style={at(66, 60)}>
            <h3>How I work</h3>
            <p>I connect AI output to its evidence, from Cisco log analysis to OmniPitch’s match events.</p>
          </div>
          <div className="standing" style={at(80, 70)}>
            <h3>Where I’m headed</h3>
            <p>{personal.status}</p>
          </div>
          <a className="deskItem" style={at(36, 76)} href={personal.resumePath} target="_blank" rel="noopener">
            <Download size={16} /> Résumé on the desk
          </a>
        </>
      );
    case "experience": {
      const metric = ["Resolution time −28%", "Allocation efficiency +35%", "Processing time −67%"];
      return (
        <>
          <p className="wallTitle wallL" style={onLeft(0.9, 0.1, 0.95)}>
            Career archive · {experiences.length} roles
          </p>
          {experiences.map((e, k) => (
            <button
              key={e.id}
              className="bay wallL"
              style={onLeft(0.31 + k * 0.3, 0.06 + k * 0.3, 0.78)}
              onClick={() => openDetail(e.id)}
            >
              <small>{e.period}</small>
              <b>{e.company}</b>
              <span>{e.role}</span>
              <em>{metric[k]}</em>
            </button>
          ))}
          {place === "testimonials" && <p className="wallNote" style={at(60, 70)}>Recommendations are framed below.</p>}
        </>
      );
    }
    case "skills":
      return (
        <>
          <p className="wallTitle light wallL" style={onLeft(0.9, 0.1, 0.98)}>Engineering control centre</p>
          {skillsNetworkGroups.slice(0, 6).map((g, k) => {
            const used = studies.filter((s) => g.tools.some(([tool]) => matchesSkill(s, tool))).length;
            return (
              <button
                key={g.id}
                className={"console " + (k < 3 ? "wallL" : "wallR")}
                style={k < 3 ? onLeft(0.36 + k * 0.3, 0.1 + k * 0.3, 0.8) : onRight(0.08 + (k - 3) * 0.3, 0.34 + (k - 3) * 0.3, 0.8)}
                onClick={() => document.getElementById("skills")?.scrollIntoView({ behavior: "smooth" })}
              >
                <b>{g.label}</b>
                <span>{g.tools.length} tools · {used} projects</span>
              </button>
            );
          })}
        </>
      );
    case "automation": {
      const ai = studies.filter((s) => building(s.slug)?.group === "AI");
      return (
        <>
          <p className="wallTitle light wallL" style={onLeft(0.9, 0.1, 0.96)}>AI Observatory · {ai.length} projects in view</p>
          {ai.map((s, k) => (
            <a key={s.slug} className="star" href={"#" + s.slug} style={at(12 + ((k * 23) % 58), 16 + ((k * 31) % 44))}>
              <i aria-hidden="true" />
              {s.name}
            </a>
          ))}
        </>
      );
    }
    case "education":
      return (
        <>
          <p className="wallTitle light wallL" style={onLeft(0.9, 0.1, 0.95)}>University Campus · Reading room</p>
          {education.map((e, k) => (
            <button key={e.id} className="ledger" style={at(k ? 60 : 26, k ? 62 : 46)} onClick={() => openDetail(e.id)}>
              <small>{e.period}</small>
              <b>{e.role}</b>
              <span>{e.company}</span>
              <em>{e.points[0]}</em>
            </button>
          ))}
        </>
      );
    case "honors":
      return (
        <>
          <p className="wallTitle wallL" style={onLeft(0.9, 0.1, 0.97)}>Hall of Distinction</p>
          {honors
            .filter((h) => h.imageSrc)
            .map((h, k) => (
              <figure key={h.id} className="framed wallL" style={onLeft(0.31 + k * 0.3, 0.13 + k * 0.3, 0.8)}>
                <Image src={h.imageSrc!} alt="" width={120} height={90} unoptimized />
                <figcaption>{h.title}</figcaption>
              </figure>
            ))}
          {certifications.map((c, k) => (
            <a key={c.id} className="plinth wallR" href={c.credentialUrl} target="_blank" rel="noopener" style={onRight(0.1 + k * 0.28, 0.32 + k * 0.28, 0.78)}>
              <Image src={c.badgeImage} alt="" width={64} height={64} unoptimized />
              <span>{c.name}</span>
            </a>
          ))}
        </>
      );
    case "contact":
      return (
        <>
          <div className="noticeboard" style={at(8, 12)}>
            <small>Collaboration Harbour</small>
            <h2>Let’s build something together</h2>
            <p>{personal.status}</p>
            <ul>
              <li>
                <a href={"mailto:" + personal.email}>
                  <Mail size={16} /> {personal.email}
                </a>
              </li>
              <li>
                <a href={personal.linkedin} target="_blank" rel="noopener">
                  <Icon name="linkedin" size={16} /> LinkedIn
                </a>
              </li>
              <li>
                <a href={personal.github} target="_blank" rel="noopener">
                  <Icon name="github" size={16} /> GitHub
                </a>
              </li>
              <li>
                <a href={personal.resumePath} target="_blank" rel="noopener">
                  <Download size={16} /> Résumé
                </a>
              </li>
            </ul>
          </div>
        </>
      );
    default:
      return null;
  }
}

function ProjectExhibits({ p, quarter }: { p: Study; quarter?: string }) {
  const [step, setStep] = useState(0);
  return (
    <>
      <div className="plaque wallL" style={onLeft(0.88, 0.2, 0.92)}>
        <small>
          {quarter} · {p.domain}
        </small>
        <h2>{p.name}</h2>
        <p>{p.desc}</p>
        <p className="meta">
          {p.role} · {p.year}
        </p>
      </div>
      <figure className="display wallR" style={onRight(0.13, 0.86, 0.82)}>
        <Image src={p.screen ?? p.image} alt={p.screen ? p.caption ?? p.name + " screen" : ""} width={480} height={300} unoptimized />
        <figcaption>{p.screen ? "Real product screen · " + p.caption : "Concept illustration, not a product screen"}</figcaption>
      </figure>
      <ol className="flowWall" style={at(8, 70)} aria-label="How it works">
        {p.flow.map(([title], k) => (
          <li key={title}>
            <button aria-pressed={step === k} onClick={() => setStep(k)}>
              <span>{k + 1}</span>
              {title}
            </button>
          </li>
        ))}
      </ol>
      <p className="flowNote" style={at(8, 80)} aria-live="polite">
        {p.flow[step]?.[1]}
      </p>
      <div className="consoleLinks" style={at(54, 88)}>
        <a href={"/projects/" + p.slug}>
          Read the case study <ArrowUpRight size={16} />
        </a>
        <a href={p.url} target="_blank" rel="noopener">
          <Icon name="github" size={16} /> Source
        </a>
        {p.demo && (
          <a href={p.demo} target="_blank" rel="noopener">
            Live demo <ArrowUpRight size={16} />
          </a>
        )}
      </div>
    </>
  );
}
