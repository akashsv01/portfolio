"use client";
import { useEffect, useRef, useState } from "react";
import {
  BriefcaseBusiness,
  ChevronLeft,
  ChevronRight,
  CircuitBoard,
  CodeXml,
  Compass,
  Crosshair,
  Database,
  FastForward,
  PanelsTopLeft,
  Pause,
  Play,
  RotateCcw,
  X,
} from "lucide-react";
import "@/app/itinerary.css";
import { directions, stopTitle, tours } from "@/lib/world";
import { brand } from "@/lib/brand";
import { guideFrame } from "../engine/guide";
import type { Tour } from "./useTour";

/** Fit the live guide artwork at either sprite or high-resolution frame sizes. */
export function GuidePortrait({
  size = 44,
  wave = false,
}: {
  size?: number;
  wave?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const c = el.getContext("2d");
    if (!c) return;
    let f = 0,
      id = 0;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const draw = () => {
      window.clearTimeout(id);
      if (document.hidden) return;
      const img = guideFrame("se", wave ? "wave" : "idle", f);
      c.clearRect(0, 0, el.width, el.height);
      const side = img.height * 0.54;
      c.imageSmoothingEnabled = true;
      c.imageSmoothingQuality = "high";
      c.drawImage(
        img,
        (img.width - side) / 2,
        0,
        side,
        side,
        0,
        0,
        el.width,
        el.height,
      );
      f = (f + 1) % 8;
      if (!reduce.matches) id = window.setTimeout(draw, 140);
    };
    draw();
    document.addEventListener("visibilitychange", draw);
    reduce.addEventListener("change", draw);
    return () => {
      window.clearTimeout(id);
      document.removeEventListener("visibilitychange", draw);
      reduce.removeEventListener("change", draw);
    };
  }, [wave, size]);
  return (
    <canvas
      ref={ref}
      width={size * 2}
      height={size * 2}
      style={{ width: size, height: size }}
      className="portrait"
      aria-hidden="true"
    />
  );
}

const routeIcons: Record<string, typeof Compass> = {
  explore: Compass,
  ai: CircuitBoard,
  backend: Database,
  recruiter: BriefcaseBusiness,
  software: CodeXml,
  "full-stack": PanelsTopLeft,
};

export function TourChooser({
  start,
  close,
  tour,
}: {
  start: (n: number) => void;
  close: () => void;
  tour?: Tour;
}) {
  const saved = tour?.state;
  const resume =
    saved && saved.tour >= 0 && saved.status !== "completed" ? saved : null;
  return (
    <section className="chooser itinerary" aria-labelledby="chooser-title">
      <div className="chooserHead">
        <GuidePortrait size={52} wave />
        <div>
          <h2 id="chooser-title">Guided tours</h2>
          <p>Choose a route and set your own pace.</p>
        </div>
        <button
          className="iconBtn"
          aria-label="Close tour list"
          onClick={close}
        >
          <X size={19} />
        </button>
      </div>
      <ol className="routes">
        {resume && tour && (
          <li className="continueRoute">
            <button onClick={tour.resume}>
              <Play size={21} aria-hidden="true" />
              <b>Continue tour</b>
              <em>
                Stop {resume.stop + 1} of {tours[resume.tour].steps.length}
              </em>
              <span>
                {tours[resume.tour].name} ·{" "}
                {stopTitle(tours[resume.tour].steps[resume.stop])}
              </span>
            </button>
          </li>
        )}
        {tours.map((t, i) => {
          const Icon = routeIcons[t.id];
          const replay =
            resume?.tour === i
              ? "Restart tour"
              : tour?.completed.includes(i)
                ? "Retake tour"
                : null;
          return (
            <li key={t.id}>
              <button data-route={t.id} onClick={() => start(i)}>
                <Icon size={22} aria-hidden="true" />
                <b>{t.name}</b>
                <em>{t.steps.length} stops</em>
                <span>{t.description}</span>
                <small className={replay ? undefined : "sr-only"}>
                  {replay ?? "Start tour"}
                </small>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export function GuideIntro({
  start,
  dismiss,
}: {
  start: () => void;
  dismiss: () => void;
}) {
  return (
    <div className="guideIntro" role="dialog" aria-label="Your guide">
      <GuidePortrait size={52} wave />
      <div>
        <p>
          <b>Welcome to {brand}.</b> I’m your guide.
          <span className="long">
            {" "}
            I can walk you through Akash’s work, or you can explore on your own.
          </span>
        </p>
        <div className="introActions">
          <button className="primary" onClick={start}>
            Take a tour
          </button>
          <button onClick={dismiss}>
            Explore<span className="long"> on my own</span>
          </button>
        </div>
      </div>
    </div>
  );
}

const landmarks: Record<string, string> = {
  about: "City Hall",
  projects: "Project City",
  
};

/** Said on the way. Short enough to read during the walk. */
const walkLines: Record<string, string> = {
  about: "First, let me introduce you. City Hall is just ahead.",
  experience: "See the towers? That’s where Akash’s working life begins.",
  projects: "Through this gate is the city. Every building has a story.",
  skills: "Next door to the campus are the tools behind the work.",
  education: "Up the path is the campus, where Hyderabad meets Maryland.",
  honors: "Mind the steps. The Hall of Distinction has the best view.",
  contact: "Last stop is the harbour. Ships leave from here, and so do messages.",
  recruiter: "No detours. I’ll take you straight to the profile.",
  testimonials: "You’ve read Akash’s side. Let’s hear from colleagues.",
  automation: "That dome on the headland is the Intelligence Lab.",
  "terrapin-events": "Let’s cross the pier. Tickets are going fast.",
  omnipitch: "Next is a broadcast studio where you can question the commentator.",
  "traffic-signs": "Now for something earlier: teaching a computer to read the road.",
  phishing: "Our last stop is about trust. Would you have opened that email?",
  healthcare: "At the medical center, one patient’s story lives in three places.",
  poetry: "The archives hold years of questions about one Python tool.",
  snaptask: "One more. Have you ever screenshotted a deadline and missed it?",
  kickoff: "First, the stadium. Everything changes with one goal.",
  tidewell: "Down by the water, an app that listens before it speaks.",
  "delightful-drips": "Finally, a greenhouse. No screens needed.",
  terp: "First, the planning office. Let’s sort out a semester.",
  biteright: "Hungry? The next request starts with a photo of lunch.",
  "movie-mania": "Let’s end at the cinema, where it started.",
};

function narration(tour: Tour, id: string) {
  const { status, resume } = tour.state;
  const route = tours[tour.state.tour].id;
  if (status === "completed")
    return "Thanks for walking with me. Take this route again whenever you like, or keep exploring by yourself.";
  if (status === "paused")
    return resume === "exploring"
      ? "Take your time. I’ve kept our place."
      : "I’ll wait here until you’re ready to go.";
  const reading = status === "exploring";
  if (id === "experience" && route === "backend")
    return reading
      ? "This route starts at S&P Global. Akash connected Python APIs to AWS Lambda so people could stop processing data by hand. It cut that time by 67%."
      : "First, the job where Akash started working with data.";
  if (id === "contact" && route === "recruiter")
    return reading
      ? "That’s the short version. If you have a 2027 role in mind, Akash’s email, LinkedIn and resume are all here."
      : "One last thing: how to reach Akash.";
  return reading ? directions[id] : walkLines[id];
}

export function TourDock({
  tour,
  following,
  recenter,
  stopFollow,
}: {
  tour: Tour;
  following: boolean;
  recenter: () => void;
  stopFollow: () => void;
}) {
  const [expandedAt, setExpandedAt] = useState<string | null>(null);
  const moreButton = useRef<HTMLButtonElement>(null);
  const { state, steps } = tour;
  const key = state.tour + "/" + state.stop;
  const more = expandedAt === key;
  if (state.status === "inactive" || state.status === "intro") return null;
  const id = steps[state.stop];
  const route = tours[state.tour];
  const travelling =
    state.status === "travelling" || state.status === "arriving";
  const paused = state.status === "paused";
  const moving = travelling || (paused && state.resume !== "exploring");
  const done = state.status === "completed";
  const last = state.stop + 1 >= steps.length;
  const nextTitle = last ? "" : stopTitle(steps[state.stop + 1]);
  const shortNext = nextTitle.length > 14;
  const reading = state.status === "exploring";
  const choose = (action: () => void) => () => {
    setExpandedAt(null);
    action();
  };
  return (
    <>
      {moving && (
        <div
          className={"tourTransfer" + (tour.covered ? " covered" : "")}
          aria-hidden="true"
        />
      )}
      {moving && !following && (
        <button className="recenterChip" onClick={recenter}>
          <Crosshair size={15} /> Follow the guide
        </button>
      )}
      <section
        className={"tourDialogue itineraryGuide" + (more && !done ? " expanded" : "")}
        data-route={route.id}
        data-stop={id}
        aria-label={"Guided tour, " + route.name}
        onKeyDown={(event) => {
          if (more && event.key === "Escape") {
            event.stopPropagation();
            setExpandedAt(null);
            moreButton.current?.focus();
          }
        }}
      >
        <GuidePortrait size={56} wave={done || state.status === "arriving"} />
        <div className="talk">
          <p className="who">
            <b>{done ? "Tour complete" : landmarks[id] ?? stopTitle(id)}</b>
            <span>
              {route.name} · {done ? steps.length : state.stop + 1}
              /{steps.length}
            </span>
          </p>
          <p className="line" role="status" aria-atomic="true">
            {narration(tour, id)}
          </p>
          <div className="dots" aria-hidden="true">
            {steps.map((s, i) => (
              <i
                key={s}
                className={
                  i < state.stop || done
                    ? "past"
                    : i === state.stop
                      ? "now"
                      : ""
                }
              />
            ))}
          </div>
          <div className="say">
            {done ? (
              <>
                <button className="primary" onClick={tour.restart}>
                  Retake tour
                </button>
                <button className="ghost" onClick={tour.exit}>
                  Explore freely
                </button>
              </>
            ) : (
              <>
                {reading && state.stop > 0 && (
                  <button
                    className="ghost previous"
                    aria-label="Previous stop"
                    title={stopTitle(steps[state.stop - 1])}
                    onClick={choose(tour.prev)}
                  >
                    <ChevronLeft size={18} aria-hidden="true" />
                  </button>
                )}
                {paused ? (
                  <button className="primary" onClick={choose(tour.resume)}>
                    <Play size={15} /> {moving ? "Keep walking" : "Resume tour"}
                  </button>
                ) : travelling ? (
                  <button className="primary" onClick={choose(tour.skip)}>
                    Take me there <FastForward size={15} />
                  </button>
                ) : (
                  <button
                    className="primary"
                    aria-label={shortNext ? "Next stop, " + nextTitle : undefined}
                    onClick={choose(tour.next)}
                  >
                    {last
                      ? "Finish the tour"
                      : shortNext
                        ? "Next stop"
                        : `On to ${nextTitle}`}{" "}
                    <ChevronRight size={16} />
                  </button>
                )}
                {travelling && (
                  <button
                    className="ghost"
                    aria-label="Pause"
                    title="Pause"
                    onClick={choose(tour.pause)}
                  >
                    <Pause size={16} />
                  </button>
                )}
                <button
                  ref={moreButton}
                  className="ghost"
                  aria-expanded={more}
                  aria-controls={more ? "tour-options" : undefined}
                  onClick={() => setExpandedAt(more ? null : key)}
                >
                  More
                </button>
              </>
            )}
          </div>
          {more && !done && (
            <div id="tour-options" className="moreControls">
              {!reading && state.stop > 0 && (
                <button onClick={choose(tour.prev)}>
                  <ChevronLeft size={15} /> Previous stop
                </button>
              )}
              {reading && (
                <button onClick={choose(tour.pause)}>
                  <Pause size={15} /> Pause
                </button>
              )}
              {moving && following && (
                <button onClick={choose(stopFollow)}>
                  <Crosshair size={15} /> Stop following
                </button>
              )}
              {paused && moving && (
                <button onClick={choose(tour.skip)}>Take me there</button>
              )}
              <button onClick={choose(tour.restart)}>
                <RotateCcw size={15} /> Restart tour
              </button>
              <label className="jump">
                <span className="sr-only">Jump to stop</span>
                <select
                  value={state.stop}
                  onChange={(e) => {
                    setExpandedAt(null);
                    tour.goto(+e.target.value);
                  }}
                >
                  {steps.map((s, i) => (
                    <option key={s} value={i}>
                      {i + 1}. {stopTitle(s)}
                    </option>
                  ))}
                </select>
              </label>
              <button onClick={choose(tour.exit)}>
                <X size={15} /> Leave the tour
              </button>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
