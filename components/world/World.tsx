"use client";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import {
  ArrowUpRight,
  FileText,
  Map as MapIcon,
  Maximize,
  Menu,
  Minus,
  Pause,
  Play,
  Plus,
  Search,
  List,
  Building2,
  Route as RouteIcon,
} from "lucide-react";
import ThemeToggle from "@/components/ui/ThemeToggle";
import { personal, careerTimeline } from "@/lib/data";
import { places, project, tours, width, height } from "@/lib/world";
import { islandNodes, islandRoute, nearestIslandNode } from "@/lib/islandNav";
import { buildCity, buildingAnchor, CITY_W, CITY_H, cityDoor, cityRoute, tileCenter, toTile } from "@/lib/projectCity";
import { onCommand } from "@/lib/worldBus";
import { useWorldCamera, type Fit, type View } from "./engine/camera";
import { guide, placeGuide, walk, type SceneId } from "./engine/walker";
import IslandScene, { fitIsland, MiniMap } from "./island/IslandScene";
import { DistrictIcon } from "./MapScene";
import { useTour, ISLAND_SPEED, CITY_SPEED } from "./tour/useTour";
import { TourDock, TourChooser, GuideIntro } from "./tour/TourDock";
import { Interior } from "./interiors/Interior";
import { ProjectReading } from "./interiors/ProjectReading";
import { PaintedInterior, hasPainted, type Rect } from "./interiors/PaintedInterior";

const ProjectCity = dynamic(() => import("./city/ProjectCity"), { ssr: false });
const Directory = dynamic(() => import("./Directory").then((m) => m.Directory));
const Finder = dynamic(() => import("./Directory").then((m) => m.Finder));
const Overview = dynamic(() => import("./Details").then((m) => m.Overview));

type Overlay = "" | "list" | "recruiter" | "tours";
type Route = { scene: SceneId; place: string; overlay: Overlay };
const interiorIds = new Set([...places.map((p) => p.id), "certifications", "testimonials"]);
/** URL → route. Hash first, then ?place= for legacy links. */
export function parseRoute(raw: string): Route {
  const id = raw.replace(/^#/, "");
  const job = careerTimeline.find((e) => e.id === id);
  if (job) return { scene: "island", place: ["masters", "bachelors"].includes(id) ? "education" : "experience", overlay: "" };
  if (id === "projects") return { scene: "city", place: "", overlay: "" };
  if (id === "archive" || id === "list") return { scene: "city", place: "", overlay: "list" };
  if (project(id)) return { scene: "city", place: id, overlay: "" };
  if (id === "recruiter") return { scene: "island", place: "", overlay: "recruiter" };
  if (id === "tours") return { scene: "island", place: "", overlay: "tours" };
  if (id === "achievements") return { scene: "island", place: "honors", overlay: "" };
  if (interiorIds.has(id)) return { scene: "island", place: id, overlay: "" };
  return { scene: "island", place: "", overlay: "" };
}
const readUrl = () =>
  parseRoute(location.hash.slice(1) || new URLSearchParams(location.search).get("place") || "");

const fitCity: Fit = (w, h) => {
  const s = Math.min(w / CITY_W, h / CITY_H) * 1.04;
  const phone = w < 700;
  return { s, home: { x: CITY_W / 2, y: 900, z: phone ? 2.1 : 1.05 }, minZ: phone ? 1 : 0.95, maxZ: 3.2 };
};
const CAM_KEY = "asv-camera-v2";
const savedView = (scene: SceneId) => (): View | null => {
  try {
    return JSON.parse(sessionStorage.getItem(CAM_KEY) || "{}")[scene] ?? null;
  } catch {
    return null;
  }
};
function useNight() {
  const [night, set] = useState(false);
  useEffect(() => {
    const read = () => set(document.documentElement.dataset.theme === "dark");
    read();
    const mo = new MutationObserver(read);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => mo.disconnect();
  }, []);
  return night;
}
const labels: Record<string, string> = {
  recruiter: "Recruiter view",
  tours: "Guided tours",
  certifications: "Certifications",
  testimonials: "Recommendations",
  home: "Island overview",
};
const title = (id: string) => labels[id] || places.find((p) => p.id === id)?.name || "Island";

export default function World({ pages }: { pages: Record<string, ReactNode> }) {
  const city = useMemo(() => buildCity(), []);
  const [route, setRoute] = useState<Route>({ scene: "island", place: "", overlay: "" });
  const [ready, setReady] = useState(false);
  const islandCam = useWorldCamera({ width, height, fit: fitIsland, slack: 36, initial: savedView("island") });
  const cityCam = useWorldCamera({ width: CITY_W, height: CITY_H, fit: fitCity, slack: 160, initial: savedView("city") });
  const night = useNight();
  const [hot, hover] = useState("");
  const [paused, pause] = useState(false);
  const [menu, toggle] = useState<"" | "nav" | "search">("");
  const [origin, setOrigin] = useState<{ x: number; y: number } | null>(null);
  /** On-screen rectangle of the building being entered (entrance match cut). */
  const [entryRect, setEntryRect] = useState<Rect | null>(null);
  const [intro, setIntro] = useState(false);
  /** The scene shown when no tour forces one. */
  const [forced, force] = useState<SceneId | null>(null);
  const scene: SceneId = forced ?? route.scene;
  const searchBtn = useRef<HTMLButtonElement>(null);

  const go = useCallback((id: string) => {
    const next = "#" + id;
    if (location.hash === next) setRoute(readUrl());
    else location.hash = next;
  }, []);
  const camFor = useCallback((s: SceneId) => (s === "island" ? islandCam : cityCam), [islandCam, cityCam]);

  const follow = useCallback(
    (s: SceneId, on: boolean) => {
      const cam = s === "island" ? islandCam : cityCam;
      const other = s === "island" ? cityCam : islandCam;
      other.follow(null);
      if (!on) return cam.follow(null);
      const lift = s === "island" ? 8 : 24;
      cam.follow(() => (guide.scene === s ? { x: guide.x, y: guide.y - lift } : null));
      const z = cam.getView().z;
      const want = s === "island" ? 1.7 : 1.3;
      if (z < want - 0.05) cam.focus(guide.x, guide.y - lift, want);
    },
    [islandCam, cityCam],
  );
  const tour = useTour({
    city,
    showScene: (s) => {
      force(s);
      const base = s === "city" ? "projects" : "home";
      if (route.place || route.overlay || route.scene !== s) go(base);
    },
    enter: (id) => {
      setOrigin(null);
      force(null);
      if (hasPainted(id) && guide.scene === "city") enterBuildingRef.current(id);
      else go(id);
    },
    follow,
  });
  const touring = tour.state.status !== "inactive";
  const enterBuildingRef = useRef<(id: string) => void>(() => {});
  // A scene that mounts mid-tour measures itself first; follow once it can.
  const travelling = tour.state.status === "travelling";
  const cityReady = !!cityCam.metrics,
    islandReady = !!islandCam.metrics;
  const followRef = useRef(follow);
  useEffect(() => {
    followRef.current = follow;
  });
  // Only when the scene or travel state changes, never on ordinary re-renders:
  // a visitor's manual camera move must keep follow suspended.
  useEffect(() => {
    if (travelling && guide.scene === scene && (scene === "city" ? cityReady : islandReady)) followRef.current(scene, true);
  }, [travelling, scene, cityReady, islandReady]);

  // URL is the source of truth for scene and interior; back/forward work.
  useEffect(() => {
    const read = () => {
      const r = readUrl();
      setRoute(r);
      hover("");
      toggle((m) => (m === "search" ? m : ""));
    };
    read();
    setReady(true);
    window.addEventListener("hashchange", read);
    let first = true;
    try {
      first = !sessionStorage.getItem("asv-guide-met");
    } catch {}
    const r = readUrl();
    if (!guide.visible) placeGuide(r.scene === "city" ? "city" : "island", r.scene === "city" ? tileCenter(9.5, 12.5) : { x: islandNodes.arrival[0], y: islandNodes.arrival[1] }, "sw");
    if (first && !r.place && !r.overlay && r.scene === "island") setIntro(true);
    return () => window.removeEventListener("hashchange", read);
  }, []);
  // A user-driven scene change clears a tour-forced scene.
  useEffect(() => {
    if (!touring) force(null);
  }, [route.scene, touring]);

  // Remember camera views so returning from a case study restores them.
  useEffect(() => {
    const save = () => {
      try {
        const prev = JSON.parse(sessionStorage.getItem(CAM_KEY) || "{}");
        sessionStorage.setItem(
          CAM_KEY,
          JSON.stringify({ island: islandCam.metrics ? islandCam.getView() : prev.island, city: cityCam.metrics ? cityCam.getView() : prev.city }),
        );
      } catch {}
    };
    window.addEventListener("pagehide", save);
    const id = window.setInterval(save, 2000);
    return () => {
      window.removeEventListener("pagehide", save);
      window.clearInterval(id);
    };
  }, [islandCam, cityCam]);

  // The guide accompanies free exploration: it walks to the chosen door.
  useEffect(() => {
    if (touring || !route.place || !guide.visible) return;
    if (route.scene === "island" && guide.scene === "island" && islandNodes[route.place])
      walk(islandRoute(nearestIslandNode(guide), route.place), ISLAND_SPEED);
    if (route.scene === "city" && guide.scene === "city") {
      const door = cityDoor(city, route.place);
      const t = toTile(guide.x, guide.y);
      if (door) walk(cityRoute(city, [Math.floor(t.i), Math.floor(t.j)], door).map(([i, j]) => tileCenter(i + 0.5, j + 0.5)), CITY_SPEED);
    }
  }, [route.place, route.scene, touring, city]);
  // Entering Project City freely: the guide comes along through the gate.
  useEffect(() => {
    if (touring || !guide.visible) return;
    if (route.scene === "city" && guide.scene === "island") placeGuide("city", tileCenter(9.5, 12.5), "se");
    if (route.scene === "island" && guide.scene === "city") placeGuide("island", { x: islandNodes.projects[0], y: islandNodes.projects[1] }, "se");
  }, [route.scene, touring]);

  // Assistant and other UI talk to the world through the typed bus.
  useEffect(
    () =>
      onCommand((c) => {
        if (c.type === "go") {
          setOrigin(null);
          go(c.id);
        } else if (c.type === "highlight") {
          hover(c.id);
          window.setTimeout(() => hover((h) => (h === c.id ? "" : h)), 3200);
        } else if (c.type === "tour") {
          setIntro(false);
          tour.start(c.tour);
        } else if (c.type === "explore") islandCam.focus(770, 321, 1.35);
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [go, islandCam],
  );

  const dismissIntro = () => {
    setIntro(false);
    try {
      sessionStorage.setItem("asv-guide-met", "1");
    } catch {}
  };
  const enter = (id: string, from?: { x: number; y: number }) => {
    setOrigin(from ?? null);
    if (intro) dismissIntro();
    go(id);
  };
  useEffect(() => {
    enterBuildingRef.current = enterBuilding;
  });
  const leave = () => {
    setEntryRect(null);
    go(scene === "city" ? "projects" : "home");
  };
  /** Approach a Project City building: frame it, then open its interior from its own silhouette. */
  const enterBuilding = (slug: string) => {
    const b = city.buildings.find((x) => x.slug === slug);
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!b || !hasPainted(slug) || reduce || scene !== "city") return enter(slug);
    if (intro) dismissIntro();
    const a = buildingAnchor(b);
    const v0 = cityCam.getView();
    cityCam.focus(a.x, a.y - 170, Math.max(1.9, v0.z));
    window.setTimeout(() => {
      const m = cityCam.metrics,
        v = cityCam.getView(),
        el = document.querySelector(".cityFrame");
      if (m && el) {
        const r = el.getBoundingClientRect();
        const sz = m.s * v.z;
        setEntryRect({ x: r.left + r.width / 2 + (a.x - 165 - v.x) * sz, y: r.top + r.height / 2 + (a.y - 300 - v.y) * sz, w: 330 * sz, h: 300 * sz });
      }
      setOrigin(null);
      go(slug);
    }, 620);
  };

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (document.querySelector("dialog[open]")) return;
      const typing = (e.target as Element)?.closest?.("input,textarea,select");
      if (e.key === "Escape") {
        if (menu) {
          toggle("");
          return;
        }
        if (route.place || route.overlay) leave();
        else if (scene === "city") go("home");
      }
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        toggle("search");
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  const cam = camFor(scene);
  const interior = route.place;
  const atHome = scene === "island" && !interior && !route.overlay && islandCam.snap.z < 1.05;
  const p = project(interior);
  const content = p ? (
    <ProjectReading p={p} />
  ) : interior ? (
    <>
      {pages[interior === "automation" ? "skills" : interior === "certifications" ? "honors" : interior]}
      {interior === "honors" && pages.certifications}
      {interior === "experience" && pages.testimonials}
    </>
  ) : null;
  const nav = (id: string) => (
    <a key={id} href={"#" + id} aria-current={id === (route.place || (scene === "city" ? "projects" : "")) ? "page" : undefined} onClick={() => toggle("")}>
      {title(id)}
    </a>
  );

  return (
    <main
      data-location={interior || (scene === "city" ? "projects" : "home")}
      data-scene={scene}
      data-tour={tour.state.status}
      data-journey={touring ? tours[tour.state.tour]?.name : undefined}
      className={
        "world v2 scene-" +
        scene +
        (interior ? " inside" : "") +
        (paused ? " frozen" : "") +
        (atHome ? " atHome" : " away") +
        (touring ? " touring" : "")
      }
    >
      <a className="skip" href="/recruiter">
        Skip map and read portfolio
      </a>
      {!atHome && (
        <h1 className="sr-only">
          {personal.name} · {p?.name || (interior ? title(interior) : scene === "city" ? "Project City" : "Island")}
        </h1>
      )}
      <header className="worldHeader">
        <button className="logo" aria-label="ASV. Akash World overview" onClick={() => go("home")}>
          ASV<span>.</span>
        </button>
        <nav aria-label="Quick links">{places.slice(0, 7).map((x) => nav(x.id))}</nav>
        <div className="worldActions">
          <button className="recruitButton" aria-pressed={route.overlay === "recruiter"} onClick={() => go(route.overlay === "recruiter" ? "home" : "recruiter")}>
            {route.overlay === "recruiter" ? "Explorer" : "Recruiter view"}
          </button>
          <button ref={searchBtn} aria-label="Search the world" onClick={() => toggle("search")}>
            <Search size={20} />
          </button>
          <ThemeToggle />
          <a className="download" href={personal.resumePath} target="_blank" rel="noopener">
            Résumé <ArrowUpRight size={17} />
          </a>
          <button className="mobileMenu trigger" aria-label="Navigation" aria-expanded={menu === "nav"} onClick={() => toggle(menu === "nav" ? "" : "nav")}>
            <Menu size={23} />
          </button>
        </div>
        {menu === "nav" && (
          <div className="popup">
            {["home", "recruiter", ...places.map((x) => x.id), "tours", "certifications", "testimonials"].map(nav)}
          </div>
        )}
      </header>
      {menu === "search" && (
        <Finder
          close={() => {
            toggle("");
            searchBtn.current?.focus();
          }}
        />
      )}
      <section className="ocean" aria-label={scene === "city" ? "Project City" : "Explore Akash World"}>
        {scene === "island" ? (
          <IslandScene
            cam={islandCam}
            active={interior && !p ? (interior === "certifications" ? "honors" : interior === "testimonials" ? "experience" : interior) : undefined}
            hot={hot}
            hover={hover}
            paused={paused || !!interior}
            night={night}
            onEnter={enter}
          />
        ) : (
          <div
            className={"viewfinder cityFrame" + (cityCam.snap.moving ? " moving" : "")}
            ref={cityCam.setFrame}
            role="region"
            aria-label="Project City map. Drag or use arrow keys to move, plus and minus to zoom, 0 to reset. Tab to the buildings."
            tabIndex={0}
            {...cityCam.handlers}
          >
            {ready && (
              <ProjectCity
                cam={cityCam}
                night={night}
                paused={paused || !!interior}
                selected={interior || undefined}
                hot={hot}
                onHover={hover}
                onEnter={enterBuilding}
                active={!interior}
              />
            )}
          </div>
        )}
        {atHome && (
          <div className="signature">
            <p className="role">{personal.title}</p>
            <h1>
              Hi, I’m
              <br />
              {personal.name}
              <span>.</span>
            </h1>
            <p className="pitch">I build AI tools for network engineers and backend systems for real‑time apps.</p>
            <div className="cta">
              <a href="#tours">
                Take the guided tour <RouteIcon size={18} />
              </a>
              <a href={personal.resumePath} target="_blank" rel="noopener">
                View résumé <FileText size={16} />
              </a>
            </div>
          </div>
        )}
        {scene === "city" && !interior && route.overlay !== "list" && (
          <div className="cityTitle">
            <small>Akash World · one level down</small>
            <h2>Project City</h2>
            <p>12 projects, each with its own building. Select one to step inside.</p>
          </div>
        )}
        {!interior && (
          <div className="mapDock" data-no-pan>
            {scene === "island" && <MiniMap cam={islandCam} onPick={(x, y) => islandCam.focus(x, y, Math.max(1.5, islandCam.getView().z))} />}
            <div className="zoomer">
              <button aria-label="Zoom in" onClick={() => cam.zoomAt(1.3)} disabled={!!cam.metrics && cam.snap.z >= cam.metrics.maxZ - 0.01}>
                <Plus />
              </button>
              <button aria-label="Zoom out" onClick={() => cam.zoomAt(1 / 1.3)} disabled={!!cam.metrics && cam.snap.z <= cam.metrics.minZ + 0.01}>
                <Minus />
              </button>
              <button aria-label="Reset view" onClick={cam.reset}>
                <Maximize />
              </button>
              <button aria-label={paused ? "Play city life" : "Pause city life"} onClick={() => pause(!paused)}>
                {paused ? <Play /> : <Pause />}
              </button>
            </div>
            {scene === "city" ? (
              <div className="sceneSwitch">
                <a href="#home">
                  <MapIcon size={16} /> Island
                </a>
                <a href="#archive">
                  <List size={16} /> List view
                </a>
              </div>
            ) : (
              <div className="sceneSwitch">
                <a href="#projects">
                  <Building2 size={16} /> Project City
                </a>
              </div>
            )}
          </div>
        )}
        {scene === "island" && !interior && !route.overlay && (
          <nav className="mobilePlaces" aria-label="Island landmarks">
            {places.map((x) => (
              <a key={x.id} href={"#" + x.id}>
                <DistrictIcon id={x.id} />
                {x.name}
              </a>
            ))}
          </nav>
        )}
        {route.overlay === "list" && (
          <div className="listOverlay">
            <Directory />
          </div>
        )}
        {route.overlay === "recruiter" && (
          <aside className="sideSheet" aria-label="Recruiter view">
            <Overview />
          </aside>
        )}
        {route.overlay === "tours" && (
          <TourChooser
            start={(n) => {
              dismissIntro();
              tour.start(n);
            }}
            close={() => go("home")}
          />
        )}
        {intro && !touring && !route.overlay && !interior && scene === "island" && (
          <GuideIntro
            start={() => {
              dismissIntro();
              go("tours");
            }}
            dismiss={dismissIntro}
          />
        )}
        {interior && hasPainted(interior) && <PaintedInterior key={interior} slug={interior} night={night} onBack={leave} from={entryRect} />}
        {interior && !hasPainted(interior) && (
          <Interior
            key={interior}
            place={interior}
            night={night}
            origin={origin}
            content={content}
            onBack={leave}
            onClose={leave}
          />
        )}
        <TourDock
          tour={tour}
          following={camFor(guide.scene).following}
          recenter={() => camFor(guide.scene).resumeFollow()}
          stopFollow={() => camFor(guide.scene).manual()}
        />
      </section>
    </main>
  );
}
