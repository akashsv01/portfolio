"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Search,
  Menu,
  Minus,
  Pause,
  Play,
  Plus,
  X,
  Maximize,
  FileText,
} from "lucide-react";
import ThemeToggle from "@/components/ui/ThemeToggle";
import { personal, careerTimeline } from "@/lib/data";
import { info, locate, project, places, tours, stopAt } from "@/lib/world";
import { useCamera } from "./useCamera";
import { MapScene, MiniMap, DistrictIcon } from "./MapScene";
import dynamic from "next/dynamic";
const Directory = dynamic(() => import("./Directory").then((m) => m.Directory));
const Finder = dynamic(() => import("./Directory").then((m) => m.Finder));
const Journey = dynamic(() => import("./Journey").then((m) => m.Journey));
const Tours = dynamic(() => import("./Journey").then((m) => m.Tours));
const Overview = dynamic(() => import("./Details").then((m) => m.Overview));
const CasePanel = dynamic(() => import("./Details").then((m) => m.CasePanel));
const links = places.slice(0, 7);
const labels: Record<string, string> = {
  about: "About",
  recruiter: "Recruiter view",
  tours: "Guided tours",
  certifications: "Certifications",
  testimonials: "Recommendations",
  home: "Island overview",
};
const title = (id: string) => labels[id] || locate(id)?.name || "Island";
export default function World({ pages }: { pages: Record<string, ReactNode> }) {
  const [page, show] = useState("");
  const cam = useCamera(!!page);
  const [hot, hover] = useState("");
  const [paused, pause] = useState(false);
  const [menu, toggle] = useState("");
  const [tour, route] = useState(-1);
  const [previous, remember] = useState("");
  const panel = useRef<HTMLElement>(null);
  const search = useRef<HTMLButtonElement>(null);
  const open = !!page;
  const target = locate(page);
  const item = project(page);
  const district = !!item || page === "projects";
  const sheet = open && page !== "projects";
  const index = places.findIndex((p) => p.id === target?.id);
  const trip = tours[tour];
  const stop = stopAt(tour, page);
  const journey =
    trip && stop >= 0 ? (
      <Journey tour={tour} page={page} end={() => route(-1)} />
    ) : null;
  function begin(n: number, id: string) {
    route(n);
    location.hash = id;
  }
  useEffect(() => {
    const explore = () => {
      if (cam.phone) {
        cam.frame.current?.scrollIntoView({ block: "center" });
        cam.frame.current?.focus({ preventScroll: true });
      } else fly(770, 321, 1.29);
    };
    window.addEventListener("asv:explore", explore);
    return () => window.removeEventListener("asv:explore", explore);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cam.w, cam.h]);
  const fly = cam.fly;
  const zoomed = cam.camera.z > 1.01 && !open;
  useEffect(() => {
    const read = () => {
      const id =
        location.hash.slice(1) ||
        new URLSearchParams(location.search).get("place") ||
        "";
      const job = careerTimeline.find((e) => e.id === id);
      const key = job
        ? ["masters", "bachelors"].includes(id)
          ? "education"
          : "experience"
        : id === "archive"
          ? "projects"
          : id === "achievements"
            ? "honors"
            : id;
      show(project(key) || info.includes(key) ? key : "");
      if (job)
        requestAnimationFrame(() => {
          const d = document.getElementById(id);
          if (d instanceof HTMLDetailsElement) {
            d.open = true;
            d.scrollIntoView({ block: "nearest" });
          }
        });
      hover("");
      toggle((old) => (old === "search" ? old : ""));
      route((n) => (stopAt(n, key) >= 0 ? n : -1));
    };
    const signal = (e: Event) => {
      const p = locate((e as CustomEvent).detail);
      if (p) {
        hover(p.id);
        window.setTimeout(
          () => hover((old) => (old === p.id ? "" : old)),
          3000,
        );
      }
    };
    window.addEventListener("hashchange", read);
    window.addEventListener("asv:signal", signal);
    read();
    return () => {
      window.removeEventListener("hashchange", read);
      window.removeEventListener("asv:signal", signal);
    };
  }, []);
  useEffect(() => {
    if (!cam.w) return;
    if (target && !district)
      fly(
        target.x,
        target.y,
        cam.phone ? 1.28 : page === "tours" ? 1.28 : 1.52,
        true,
      );
    else fly();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, cam.w, cam.h]);
  useEffect(() => {
    const el = panel.current;
    if (page || window.scrollY)
      window.scrollTo({ top: 0, behavior: "instant" });
    if (page) {
      const dest = el ?? document.querySelector<HTMLElement>(".district");
      dest?.focus({ preventScroll: true });
      el?.scrollTo(0, 0);
    }
  }, [page]);
  function exit() {
    if (location.hash || location.search) location.hash = "home";
    show("");
    route(-1);
    toggle("");
    hover("");
    fly();
    requestAnimationFrame(() =>
      document
        .querySelector<HTMLButtonElement>(".logo")
        ?.focus({ preventScroll: true }),
    );
  }
  function back() {
    if (item) location.hash = "projects";
    else exit();
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (document.querySelector("dialog[open]")) return;
      if (e.key === "Escape") {
        if (menu) {
          toggle("");
          document.querySelector<HTMLButtonElement>(".mobileMenu")?.focus();
        } else back();
      }
      if (
        (e.key === "k" && (e.metaKey || e.ctrlKey)) ||
        (e.key === "/" && !(e.target as Element)?.closest("input,textarea"))
      ) {
        e.preventDefault();
        toggle("search");
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [menu, page, cam.w, cam.h]);
  const nav = (id: string) => (
    <a
      key={id}
      href={"#" + id}
      aria-current={id === target?.id ? "page" : undefined}
      onClick={() => toggle("")}
    >
      {title(id)}
    </a>
  );
  const recruiter = page === "recruiter";
  return (
    <main
      data-location={page || "home"}
      data-journey={trip?.name}
      className={
        "world" +
        (open ? " inspecting" : "") +
        (paused ? " frozen" : "") +
        (zoomed ? " zoomed" : "") +
        (district ? " inDistrict" : "") +
        (sheet ? " hasSheet" : "")
      }
      onPointerDown={(e) => {
        if (
          menu === "nav" &&
          !(e.target as HTMLElement).closest(".popup,.trigger")
        )
          toggle("");
      }}
    >
      <a className="skip" href="/recruiter">
        Skip map and read portfolio
      </a>
      {(zoomed || open) && (
        <h1 className="sr-only">
          {personal.name} · {item?.name || title(page)}
        </h1>
      )}
      <header className="worldHeader">
        <button
          className="logo"
          aria-label="ASV. Akash World overview"
          onClick={exit}
        >
          ASV<span>.</span>
        </button>
        <nav aria-label="Quick links">{links.map((p) => nav(p.id))}</nav>
        <div className="worldActions">
          <button
            className="recruitButton"
            aria-pressed={recruiter}
            onClick={() => {
              if (recruiter) location.hash = previous || "home";
              else {
                remember(page);
                location.hash = "recruiter";
              }
            }}
          >
            {recruiter ? "Explorer" : "Recruiter view"}
          </button>
          <button
            ref={search}
            aria-label="Search island"
            onClick={() => toggle("search")}
          >
            <Search size={20} />
          </button>
          <ThemeToggle />
          <a
            className="download"
            href={personal.resumePath}
            target="_blank"
            rel="noopener"
          >
            Résumé <ArrowUpRight size={17} />
          </a>
          <button
            className="mobileMenu trigger"
            aria-label="Navigation"
            aria-expanded={menu === "nav"}
            onClick={() => toggle(menu === "nav" ? "" : "nav")}
          >
            <Menu size={23} />
          </button>
        </div>
        {menu === "nav" && (
          <div className="popup">
            <button
              onClick={() => {
                toggle("");
                document
                  .querySelector<HTMLButtonElement>(".portfolio-chat-fab-btn")
                  ?.click();
              }}
            >
              Ask the island guide
            </button>
            {[
              "home",
              "recruiter",
              ...places.map((p) => p.id),
              "tours",
              "certifications",
              "testimonials",
            ].map(nav)}
          </div>
        )}
      </header>
      {menu === "search" && (
        <Finder
          close={() => {
            toggle("");
            search.current?.focus();
          }}
        />
      )}
      <section className="ocean" aria-label="Explore Akash World">
        <MapScene
          cam={cam}
          active={target?.id}
          hot={hot}
          hover={hover}
          paused={paused}
          hidden={district}
        />
        {!open && !zoomed && (
          <div className="signature">
            <p className="role">{personal.title}</p>
            <h1>
              Hi, I’m
              <br />
              {personal.name}
              <span>.</span>
            </h1>
            <p className="pitch">
              I build AI tools for network engineers and backend systems for
              real‑time apps.
            </p>
            <div className="cta">
              <a href="#tours">
                Explore the world <ArrowUpRight size={18} />
              </a>
              <a href={personal.resumePath} target="_blank" rel="noopener">
                View résumé <FileText size={16} />
              </a>
            </div>
          </div>
        )}
        {!district && (
          <div className="mapTools">
            {!open && <MiniMap cam={cam} />}
            <div className="zoomer">
              {!open && (
                <>
                  <button
                    aria-label="Zoom in"
                    onClick={() =>
                      cam.camera.z === 1 ? fly(750, 323, 1.32) : cam.zoom(1.27)
                    }
                    disabled={cam.camera.z >= 1.78}
                  >
                    <Plus />
                  </button>
                  <button
                    aria-label="Zoom out"
                    onClick={() =>
                      cam.camera.z <= 1.33 ? fly() : cam.zoom(0.78)
                    }
                    disabled={cam.camera.z <= 1}
                  >
                    <Minus />
                  </button>
                  {zoomed && (
                    <button aria-label="Reset map" onClick={exit}>
                      <Maximize />
                    </button>
                  )}
                </>
              )}
              <button
                aria-label={paused ? "Play island" : "Pause island"}
                onClick={() => pause(!paused)}
              >
                {paused ? <Play /> : <Pause />}
              </button>
            </div>
          </div>
        )}
        {!open && (
          <nav className="mobilePlaces" aria-label="Island landmarks">
            {places.map((p) => (
              <a key={p.id} href={"#" + p.id}>
                <DistrictIcon id={p.id} />
                {p.name}
              </a>
            ))}
          </nav>
        )}

        {district && (
          <Directory selected={item?.slug} journey={!item ? journey : null} />
        )}
        {sheet && (
          <aside
            className="citySheet"
            key={page}
            tabIndex={-1}
            aria-label={item?.name || title(page)}
            ref={panel}
          >
            <div className="sheetBar">
              <button onClick={back}>
                <ChevronLeft size={18} />
                {item ? "Project District" : "Island"}
              </button>
              {target && !item && <small>{target.site}</small>}
              <button aria-label="Close panel" onClick={exit}>
                <X size={19} />
              </button>
            </div>
            {journey}
            <div className="chapter">
              {item ? (
                <CasePanel item={item} />
              ) : recruiter ? (
                <>
                  <Overview />
                </>
              ) : page === "tours" ? (
                <Tours start={begin} />
              ) : (
                pages[page === "automation" ? "skills" : page]
              )}
              {page === "honors" && pages.certifications}
              {page === "education" && (
                <div className="shortcuts">
                  <a href="#honors">
                    Visit the Hall of Distinction <ChevronRight size={16} />
                  </a>
                </div>
              )}
              {page === "experience" && (
                <div className="shortcuts">
                  {nav("testimonials")}
                  {nav("education")}
                </div>
              )}
              {page === "contact" && (
                <div className="shortcuts">
                  <a href={personal.resumePath}>
                    Résumé <ArrowUpRight />
                  </a>
                </div>
              )}
            </div>
            {!item && index >= 0 && !journey && page !== "tours" && (
              <div className="placesNav">
                <a
                  href={
                    "#" + places[(index + places.length - 1) % places.length].id
                  }
                >
                  <ChevronLeft size={17} />
                  Previous
                </a>
                <a href={"#" + places[(index + 1) % places.length].id}>
                  Next · {places[(index + 1) % places.length].name}
                  <ChevronRight size={17} />
                </a>
              </div>
            )}
          </aside>
        )}
      </section>
    </main>
  );
}
