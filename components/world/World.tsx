"use client";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import dynamic from "next/dynamic";
import {
  ArrowRight,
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
import { ChatSlot } from "@/components/chat/ChatLauncher";
import ThemeToggle from "@/components/ui/ThemeToggle";
import { personal, careerTimeline } from "@/lib/data";
import { atlasOrder, places, project, tours, width, height } from "@/lib/world";
import { brand } from "@/lib/brand";
import { islandNodes } from "@/lib/islandNav";
import { buildCity, CITY_W, CITY_H } from "@/lib/projectCity";
import {
  onCommand,
  takeRequestedTour,
  command,
  validDestination,
} from "@/lib/worldBus";
import { useWorldCamera, type Fit, type View } from "./engine/camera";
import { guide, placeGuide, type SceneId } from "./engine/walker";
import IslandScene, { fitIsland, MiniMap } from "./island/IslandScene";
import { DistrictIcon } from "./MapScene";
import { useDoor } from "./useDoor";
import { entrance } from "./tour/journey";
import { useTour } from "./tour/useTour";
import { TourDock, TourChooser, GuideIntro } from "./tour/TourDock";

// A first visit only needs the island. Fetch exhibit code when a visitor
// approaches a door, or immediately when opening a direct link.
const loadDestination = () => import("./interiors/Destination");
const Destination = dynamic(loadDestination, { ssr: false });

const loadProjectCity = () => import("./city/ProjectCity");
const ProjectCity = dynamic(loadProjectCity, { ssr: false });
/** The city is the next stop for most visitors. Fetch it before they arrive. */
const warmCity = (night: boolean) => {
  void loadProjectCity();
  void import("./city/ground").then((city) => city.loadCity(night)).catch(() => {});
};
const Directory = dynamic(() => import("./Directory").then((m) => m.Directory));
const Finder = dynamic(() => import("./Directory").then((m) => m.Finder));
const Recruiter = dynamic(() => import("./Recruiter"));

type Overlay = "" | "list" | "recruiter" | "tours";
type Route = { scene: SceneId; place: string; overlay: Overlay };
const interiorIds = new Set([
  ...places.map((p) => p.id),
  "certifications",
  "testimonials",
]);
/** URL → route. Hash first, then ?place= for legacy links. */
export function parseRoute(raw: string): Route {
  const id = raw.replace(/^#/, "");
  const job = careerTimeline.find((e) => e.id === id);
  if (job)
    return {
      scene: "island",
      place: ["masters", "bachelors"].includes(id) ? "education" : "experience",
      overlay: "",
    };
  if (id === "projects") return { scene: "city", place: "", overlay: "" };
  if (id === "archive" || id === "list")
    return { scene: "city", place: "", overlay: "list" };
  if (project(id)) return { scene: "city", place: id, overlay: "" };
  if (id === "recruiter")
    return { scene: "island", place: "", overlay: "recruiter" };
  if (id === "tours") return { scene: "island", place: "", overlay: "tours" };
  if (id === "achievements")
    return { scene: "island", place: "honors", overlay: "" };
  if (interiorIds.has(id)) return { scene: "island", place: id, overlay: "" };
  return { scene: "island", place: "", overlay: "" };
}
const readUrl = () =>
  parseRoute(
    location.hash.slice(1) ||
      new URLSearchParams(location.search).get("place") ||
      "",
  );

const fitCity: Fit = (w, h) => {
  const portrait = w < 710;
  const s = Math.min(w / CITY_W, h / CITY_H);
  // The painted bay has 240 units of extra water on each side. Never
  // zoom out past the edge of that painting, even on a tall phone.
  const minZ = Math.max(1, w / (s * (CITY_W + 478)), h / (s * (CITY_H + 478)));
  return {
    s,
    home: { x: CITY_W / 2, y: 735, z: Math.max(minZ, portrait ? 1.17 : 1.02) },
    minZ,
    maxZ: Math.max(minZ, portrait ? 5.5 : 3.5),
  };
};
const CAM_KEY = "asv-camera-v4";
const savedView = (scene: SceneId) => (): View | null => {
  try {
    const v = JSON.parse(sessionStorage.getItem(CAM_KEY) || "{}")[scene];
    return v && [v.x, v.y, v.z].every(Number.isFinite) && v.z > 0 ? v : null;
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
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => mo.disconnect();
  }, []);
  return night;
}
function focusDocument(document: HTMLElement | null) {
  document?.focus({ preventScroll: true });
}
const labels: Record<string, string> = {
  recruiter: "Recruiter view",
  tours: "Guided tours",
  certifications: "Certifications",
  testimonials: "Recommendations",
  home: "Island overview",
  archive: "Project directory",
};
/** The header has room for one word here. The page and menu say "About me". */
const short: Record<string, string> = { about: "About" };
const title = (id: string) =>
  labels[id] || places.find((p) => p.id === id)?.name || "Island";

export default function World({ pages }: { pages: Record<string, ReactNode> }) {
  const city = useMemo(() => buildCity(), []);
  const [route, setRoute] = useState<Route>({
    scene: "island",
    place: "",
    overlay: "",
  });
  const [ready, setReady] = useState(false);
  const followLock = useRef(false);
  const islandCam = useWorldCamera({
    followLock,
    width,
    height,
    fit: fitIsland,
    alignCoast: true,
    slack: 0,
    initial: savedView("island"),
  });
  const cityCam = useWorldCamera({
    followLock,
    width: CITY_W,
    height: CITY_H,
    fit: fitCity,
    slack: 0,
    initial: savedView("city"),
  });
  const night = useNight();
  // The small ground image makes the first frame of the city immediate.
  useEffect(() => {
    const id = window.setTimeout(() => {
      new Image().src = "/world/city/bay-" + (night ? "night" : "day") + "-low.webp";
    }, 2500);
    return () => window.clearTimeout(id);
  }, [night]);
  const [hot, hover] = useState("");
  const [paused, pause] = useState(false);
  const [menu, toggle] = useState<"" | "nav" | "search">("");
  const [origin, setOrigin] = useState<{ x: number; y: number } | null>(null);
  const [intro, setIntro] = useState(false);
  /** The scene shown when no tour forces one. */
  const [forced, force] = useState<SceneId | null>(null);
  const scene: SceneId = forced ?? route.scene;
  const searchBtn = useRef<HTMLButtonElement>(null);

  const go = useCallback((id: string) => {
    const next = "#" + id;
    if (location.hash === next) return;
    // A bare location.hash creates a history entry without the App Router
    // context. Back from a case study must restore the world and its tour.
    const oldURL = location.href;
    history.pushState(null, "", next);
    window.dispatchEvent(
      new HashChangeEvent("hashchange", { oldURL, newURL: location.href }),
    );
  }, []);
  const camFor = useCallback(
    (s: SceneId) => (s === "island" ? islandCam : cityCam),
    [islandCam, cityCam],
  );

  const follow = useCallback(
    (s: SceneId, on: boolean) => {
      const cam = s === "island" ? islandCam : cityCam;
      const other = s === "island" ? cityCam : islandCam;
      other.follow(null);
      if (!on) return cam.follow(null);
      const h = s === "city" ? 54 : 31;
      const narrow = cam.size.w > 0 && cam.size.w < 710;
      cam.follow(
        () =>
          guide.scene === s ? { x: guide.x, y: guide.y, height: h } : null,
        s === "island" ? (narrow ? 2.25 : 1.68) : narrow ? 4.1 : 1.73,
      );
    },
    [islandCam, cityCam],
  );
  // A prefetched link to the root can append its fragment twice on return.
  // Normalize that exact case before restoring a saved tour or camera.
  useEffect(() => {
    const match = /^#([\w-]+)#\1$/.exec(location.hash);
    if (match && validDestination(match[1]))
      history.replaceState(null, "", "#" + match[1]);
  }, []);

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
      if (id === "projects") cityCam.establish();
      go(id);
    },
    follow,
  });
  const touring = tour.state.status !== "inactive";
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
    if (
      travelling &&
      guide.scene === scene &&
      (scene === "city" ? cityReady : islandReady)
    )
      followRef.current(scene, true);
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
    if (!guide.visible) {
      const entry = entrance(
        city,
        r.place || (r.scene === "city" ? "projects" : "arrival"),
      );
      placeGuide(entry.scene, entry.at);
    }
    if (first && !r.place && !r.overlay && r.scene === "island") setIntro(true);
    return () => window.removeEventListener("hashchange", read);
  }, [city]);
  // A user-driven scene change clears a tour-forced scene.
  useEffect(() => {
    if (!touring) {
      force(null);
      followLock.current = false;
    }
  }, [route.scene, touring]);

  // The camera objects change during a pan. Subscribe only to their stable
  // readers and measurement status to avoid storage writes on every frame.
  const getIsland = islandCam.getView,
    getCity = cityCam.getView;
  useEffect(() => {
    const save = () => {
      try {
        const prev = JSON.parse(sessionStorage.getItem(CAM_KEY) || "{}");
        sessionStorage.setItem(
          CAM_KEY,
          JSON.stringify({
            island: islandReady ? getIsland() : prev.island,
            city: cityReady ? getCity() : prev.city,
          }),
        );
      } catch {}
    };
    window.addEventListener("pagehide", save);
    const id = window.setInterval(save, 2000);
    return () => {
      save();
      window.removeEventListener("pagehide", save);
      window.clearInterval(id);
    };
  }, [getIsland, getCity, islandReady, cityReady]);

  // A deep link opens immediately. When its exhibit closes the guide is at the same door.
  useEffect(() => {
    if (touring || !ready) return;
    if (route.place || guide.scene !== route.scene) {
      const dest = entrance(city, route.place || "projects");
      if (route.scene === "island" && !route.place)
        placeGuide("island", {
          x: islandNodes.projects[0],
          y: islandNodes.projects[1],
        });
      else placeGuide(dest.scene, dest.at);
    }
  }, [city, route, ready, touring]);
  useEffect(() => {
    if (!ready) return;
    window.scrollTo({ top: 0, behavior: "instant" });
    document.querySelector(".world")?.scrollTo(0, 0);
  }, [scene, route, ready, travelling]);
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
          followLock.current = false;
          tour.start(c.tour);
        } else if (c.type === "explore") islandCam.focus(770, 321, 1.35);
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [go, islandCam],
  );

  useEffect(() => {
    if (!ready) return;
    const queued = takeRequestedTour();
    if (queued !== undefined && location.hash === "#tours")
      command({ type: "tour", tour: queued });
  }, [ready]);

  const dismissIntro = () => {
    setIntro(false);
    try {
      sessionStorage.setItem("asv-guide-met", "1");
    } catch {}
  };
  const cam = camFor(scene);
  const door = useDoor(city, scene, cam, go);
  const enter = (id: string, from?: { x: number; y: number }) => {
    setOrigin(from ?? null);
    if (intro) dismissIntro();
    if (touring || id === "projects") go(id);
    else {
      void loadDestination();
      door.open(id);
    }
  };
  const leave = () => {
    go(scene === "city" ? "projects" : "home");
  };
  const overview = () => {
    door.cancel();
    islandCam.reset();
    go("home");
    toggle("");
  };
  const openTours = () => {
    dismissIntro();
    door.cancel();
    toggle("");
    go("tours");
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
        if (door.target) return;
        if (route.place || route.overlay) leave();
        else if (scene === "city") go("home");
      }
      if (
        (e.key === "k" && (e.metaKey || e.ctrlKey)) ||
        (e.key === "/" && !typing)
      ) {
        e.preventDefault();
        toggle("search");
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  const interior = route.place;
  const atHome =
    scene === "island" &&
    !interior &&
    !route.overlay &&
    !door.target &&
    !touring &&
    islandCam.snap.z < 1.05;
  const p = project(interior);
  const nav = (id: string, compact = false) => (
    <a
      key={id}
      href={"#" + id}
      aria-current={
        id === (route.place || (scene === "city" ? "projects" : ""))
          ? "page"
          : undefined
      }
      onClick={() => toggle("")}
    >
      {(compact && short[id]) || title(id)}
    </a>
  );

  return (
    <main
      onClick={(event) => {
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        )
          return;
        const link = (event.target as Element).closest<HTMLAnchorElement>(
          'a[href^="#"]',
        );
        if (!link || link.target || link.hasAttribute("download")) return;
        const id = link.hash.slice(1);
        if (
          !validDestination(id) &&
          !careerTimeline.some((entry) => entry.id === id)
        )
          return;
        event.preventDefault();
        go(id);
      }}
      data-opening={door.target || undefined}
      data-location={
        route.overlay || interior || (scene === "city" ? "projects" : "home")
      }
      data-scene={scene}
      data-tour={tour.state.status}
      data-journey={touring ? tours[tour.state.tour]?.name : undefined}
      className={
        "world v2 scene-" +
        scene +
        (interior || route.overlay === "recruiter" ? " inside" : "") +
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
          {personal.name} ·{" "}
          {p?.name ||
            (interior
              ? title(interior)
              : scene === "city"
                ? "Project City"
                : "Island")}
        </h1>
      )}
      <header className="worldHeader">
        <button
          className="logo"
          aria-label={"ASV. " + brand + " home"}
          onClick={overview}
        >
          ASV<span>.</span>
        </button>
        <nav aria-label="Destinations">
          {atlasOrder.map((id) => nav(id, true))}
        </nav>
        <div className="worldActions">
          <button
            className="tourLink"
            onClick={openTours}
            aria-label={
              tour.completed.length
                ? "Retake tour or choose a guided tour"
                : tour.state.tour >= 0 && !touring
                  ? "Guided tours · Continue tour"
                  : "Guided tours"
            }
          >
            <RouteIcon size={17} />
            <span>
              {tour.completed.length
                ? "Retake tour"
                : tour.state.tour >= 0 && !touring
                  ? "Continue tour"
                  : "Tours"}
            </span>
          </button>
          <button
            className="recruitButton"
            aria-pressed={route.overlay === "recruiter"}
            onClick={() =>
              go(route.overlay === "recruiter" ? "home" : "recruiter")
            }
          >
            {route.overlay === "recruiter" ? "Explorer" : "Recruiter view"}
          </button>
          <button
            ref={searchBtn}
            aria-label="Search the atlas"
            onClick={() => toggle("search")}
          >
            <Search size={20} />
          </button>
          {(!!interior || !!route.overlay || touring) && <ChatSlot />}
          <ThemeToggle />
          <a
            className="download"
            aria-label="Resume"
            href={personal.resumePath}
            target="_blank"
            rel="noopener"
          >
            <span>Resume</span>
            <ArrowUpRight className="wideArrow" size={17} />
            <FileText className="mobileFile" size={18} />
          </a>
          <button
            className="mobileMenu trigger"
            aria-label="Menu"
            aria-expanded={menu === "nav"}
            aria-controls="atlas-menu"
            onClick={() => toggle(menu === "nav" ? "" : "nav")}
          >
            <Menu size={23} aria-hidden="true" />
            <span>Menu</span>
          </button>
        </div>
        {menu === "nav" && (
          <nav className="popup" id="atlas-menu" aria-label="All destinations">
            <div>
              <strong>Destinations</strong>
              {atlasOrder.map((id) => nav(id))}
            </div>
            <div>
              <strong>Shortcuts</strong>
              {["home", "recruiter", "tours", "archive", "certifications", "testimonials"].map(
                (id) => nav(id),
              )}
              <a href={personal.resumePath} target="_blank" rel="noopener">
                Resume
              </a>
            </div>
          </nav>
        )}
      </header>
      {menu === "search" && (
        <Finder
          go={go}
          close={() => {
            toggle("");
            searchBtn.current?.focus();
          }}
        />
      )}
      <section
        className="ocean"
        data-overlay={route.overlay}
        aria-label={scene === "city" ? "Project City" : "Explore " + brand}
      >
        {scene === "island" ? (
          <IslandScene
            cam={islandCam}
            inactive={!!interior || !!route.overlay}
            active={
              interior && !p
                ? interior === "certifications"
                  ? "honors"
                  : interior === "testimonials"
                    ? "experience"
                    : interior
                : undefined
            }
            hot={door.target || hot}
            hover={hover}
            paused={paused || !!interior || !!route.overlay}
            night={night}
            onEnter={enter}
          />
        ) : (
          <div
            inert={!!interior || !!route.overlay}
            className={
              "viewfinder cityFrame" + (cityCam.snap.moving ? " moving" : "")
            }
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
                hot={door.target || hot}
                onHover={hover}
                onEnter={enter}
                active={!interior && !route.overlay}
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
            <p className="pitch">{personal.intro}</p>
            <div className="cta">
              <a
                className="ctaMain"
                href="#projects"
                onClick={dismissIntro}
                onPointerEnter={() => warmCity(night)}
                onFocus={() => warmCity(night)}
              >
                Explore my work <ArrowRight size={18} aria-hidden="true" />
              </a>
              <a href="#recruiter">Recruiter view</a>
            </div>
          </div>
        )}
        {scene === "city" && !interior && route.overlay !== "list" && (
          <div
            className={"cityTitle" + (cityCam.snap.z > 1.35 ? " compact" : "")}
          >
            <small>{brand}</small>
            <h2>Project City</h2>
            <p>
              Discover my engineering projects across the city.
            </p>
          </div>
        )}
        {!interior && !route.overlay && (
          <div className="mapDock" data-no-pan inert={!!route.overlay}>
            {scene === "island" && (
              <MiniMap
                cam={islandCam}
                onPick={(x, y) =>
                  islandCam.focus(x, y, Math.max(1.5, islandCam.getView().z))
                }
              />
            )}
            {!touring && <ChatSlot />}
            <div className="zoomer">
              <button
                aria-label="Zoom in"
                onClick={() => cam.zoomAt(1.3)}
                disabled={
                  !!cam.metrics && cam.snap.z >= cam.metrics.maxZ - 0.01
                }
              >
                <Plus />
              </button>
              <button
                aria-label="Zoom out"
                onClick={() => cam.zoomAt(1 / 1.3)}
                disabled={
                  !!cam.metrics && cam.snap.z <= cam.metrics.minZ + 0.01
                }
              >
                <Minus />
              </button>
              <button aria-label="Reset view" onClick={cam.reset}>
                <Maximize />
              </button>
              <button
                aria-label={paused ? "Play city life" : "Pause city life"}
                onClick={() => pause(!paused)}
              >
                {paused ? <Play /> : <Pause />}
              </button>
            </div>
            {scene === "city" ? (
              <div className="sceneSwitch">
                <a href="#home">
                  <MapIcon size={16} /> Island
                </a>
                <a href="#archive">
                  <List size={16} /> Directory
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
        {scene === "city" && !interior && !touring && !route.overlay && (
          <nav className="cityIndex" aria-label="Project City addresses">
            {city.buildings.map((x) => (
              <a href={"#" + x.slug} key={x.slug}>
                {project(x.slug)?.name}
                <ArrowUpRight size={16} />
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
          <section
            className="recruiterSurface"
            aria-label="Recruiter view"
            tabIndex={-1}
            ref={focusDocument}
          >
            <Recruiter embedded />
          </section>
        )}
        {route.overlay === "tours" && (
          <TourChooser
            tour={tour}
            start={(n) => {
              dismissIntro();
              followLock.current = false;
              tour.start(n);
            }}
            close={overview}
          />
        )}
        {intro &&
          atHome &&
          !touring &&
          !route.overlay &&
          !interior &&
          scene === "island" && (
            <GuideIntro
              start={() => {
                dismissIntro();
                go("tours");
              }}
              dismiss={dismissIntro}
            />
          )}
        {interior && (
          <Destination
            key={interior}
            place={interior}
            night={night}
            origin={origin}
            pages={pages}
            onBack={leave}
          />
        )}
        {door.target && (
          <div className="threshold" role="status">
            <span>{door.title}</span>
            <button onClick={door.skip}>
              Enter now <ArrowUpRight size={15} />
            </button>
          </div>
        )}
        {route.overlay !== "tours" && (
          <TourDock
            tour={tour}
            following={camFor(guide.scene).following}
            recenter={() => camFor(guide.scene).resumeFollow()}
            stopFollow={() => camFor(guide.scene).manual()}
          />
        )}
      </section>
    </main>
  );
}
