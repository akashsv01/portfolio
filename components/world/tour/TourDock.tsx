"use client";
import { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Crosshair,
  FastForward,
  Pause,
  Play,
  X,
} from "lucide-react";
import { stopTitle, tours } from "@/lib/world";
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
    <section className="chooser" aria-labelledby="chooser-title">
      <div className="chooserHead">
        <GuidePortrait size={56} wave />
        <div>
          <small>Guided tours</small>
          <h2 id="chooser-title">Where shall we go?</h2>
          <p>
            Pick a route. You can move the map, skip a walk, or leave and come
            back.
          </p>
        </div>
        <button
          className="iconBtn"
          aria-label="Close tour list"
          onClick={close}
        >
          <X size={18} />
        </button>
      </div>
      <ol className="routes">
        {resume && tour && (
          <li>
            <button onClick={tour.resume}>
              <b>Continue tour</b>
              <span>
                {tours[resume.tour].name} ·{" "}
                {stopTitle(tours[resume.tour].steps[resume.stop])}
              </span>
              <em>
                Stop {resume.stop + 1} of {tours[resume.tour].steps.length}
              </em>
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </li>
        )}
        {tours.map((t, i) => (
          <li key={t.name}>
            <button onClick={() => start(i)}>
              <b>{t.name}</b>
              <span>{t.steps.map(stopTitle).join(" → ")}</span>
              <em>
                {resume?.tour === i
                  ? "Restart tour"
                  : tour?.completed.includes(i)
                    ? "Retake tour"
                    : "Start tour"}{" "}
                · {t.steps.length} stops
              </em>
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </li>
        ))}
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
          <b>Welcome to Akash World.</b> I’m your guide.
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

/** Keep travel copy short enough to read during the walk. */
const stories: Record<string, [string, string]> = {
  about: [
    "Let’s start at City Hall. I’ll introduce you to Akash.",
    "Before we head to the towers, see what drew Akash to engineering.",
  ],
  experience: [
    "See those towers? They trace Akash’s career.",
    "Start at S&P Global, then see how Akash automated network tasks at Cisco.",
  ],
  projects: [
    "Through the gateway, every building holds a project.",
    "Pick a building to explore. I’ll keep our place on the tour.",
  ],
  skills: [
    "Let’s see what Akash builds with.",
    "Choose a tool here to find a project or role where Akash used it.",
  ],
  education: [
    "We’ll take the campus path to the university.",
    "Explore both degree programs. You’ll also find Akash’s honors here.",
  ],
  contact: [
    "Let’s finish by the water at Collaboration Harbour.",
    "Here’s where to reach Akash about 2027 roles, or connect on LinkedIn.",
  ],
  recruiter: [
    "I’ll show you the highlights first.",
    "Here’s Akash’s résumé alongside three projects worth a closer look.",
  ],
  automation: [
    "Follow me up the hill to the AI Observatory.",
    "How do you check an AI answer? At our next stop, we’ll use a football replay.",
  ],
  omnipitch: [
    "At OmniPitch, we can pause a football match.",
    "Pick a line of commentary and check it against the play that inspired it.",
  ],
  tidewell: [
    "Next up is TideWell, a voice check-in for new parents.",
    "Follow a spoken update from the transcript to the decision to share it.",
  ],
  kickoff: [
    "Let’s try a tournament prediction at KickOff26.",
    "What if your team draws? Track where the live scores end and the simulation begins.",
  ],
  healthcare: [
    "Here’s a project with three databases behind one interface.",
    "Follow a patient record, a clinical note and a relationship through the same command line.",
  ],
  phishing: [
    "In this lab, a suspicious email has two kinds of clues.",
    "See how the detector uses both the words in an email and the brand imagery.",
  ],
  terp: [
    "Let’s see how TerpPlanner suggests a course.",
    "Trace a recommendation back to Maryland’s course data and degree requirements.",
  ],
  snaptask: [
    "Ever taken a screenshot to remember a task?",
    "SnapTask turns the screenshot into a plan. Follow it all the way to a calendar file.",
  ],
  "movie-mania": [
    "Our last stop is the Movie Mania cinema.",
    "Choose a film, then follow the booking through to a seat reservation.",
  ],
};

function narration(tour: Tour, id: string) {
  const { status, resume } = tour.state;
  if (status === "completed")
    return "Thanks for joining me. We can walk this route again, or you can explore on your own.";
  if (status === "paused")
    return resume === "exploring"
      ? "Take your time here. I’ve saved our place."
      : "I’ll wait here. We can pick up the walk whenever you’re ready.";
  // Keep the sentence stable through the brief pointing gesture.
  return (
    stories[id]?.[status === "exploring" ? 1 : 0] ??
    `Let’s take a closer look at ${stopTitle(id)}.`
  );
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
  const { state, steps } = tour;
  const key = state.tour + "/" + state.stop;
  const more = expandedAt === key;
  if (state.status === "inactive" || state.status === "intro") return null;
  const id = steps[state.stop];
  const title = stopTitle(id);
  const travelling =
    state.status === "travelling" || state.status === "arriving";
  const paused = state.status === "paused";
  const moving = travelling || (paused && state.resume !== "exploring");
  const done = state.status === "completed";
  const last = state.stop + 1 >= steps.length;
  const nextTitle = last ? "" : stopTitle(steps[state.stop + 1]);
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
        className={"tourDialogue" + (more ? " expanded" : "")}
        aria-label={"Guided tour: " + tours[state.tour]?.name}
      >
        <GuidePortrait size={56} wave={done || state.status === "arriving"} />
        <div className="talk">
          <p className="who">
            <b>
              {done
                ? "Tour complete"
                : id === "about"
                  ? "City Hall"
                  : id === "projects"
                    ? "Project City"
                    : title}
            </b>
            <span>
              {tours[state.tour]?.name} · {done ? steps.length : state.stop + 1}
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
                {paused ? (
                  <button className="primary" onClick={tour.resume}>
                    <Play size={15} /> {moving ? "Keep walking" : "Resume tour"}
                  </button>
                ) : travelling ? (
                  <button className="primary" onClick={tour.skip}>
                    Take me there <FastForward size={15} />
                  </button>
                ) : (
                  <button className="primary" onClick={tour.next}>
                    {last
                      ? "Finish the tour"
                      : nextTitle.length > 17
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
                    onClick={tour.pause}
                  >
                    <Pause size={16} />
                  </button>
                )}
                <button
                  className="ghost"
                  aria-expanded={more}
                  onClick={() => setExpandedAt(more ? null : key)}
                >
                  More
                </button>
              </>
            )}
          </div>
          {more && !done && (
            <div className="moreControls">
              <button onClick={tour.prev} disabled={state.stop === 0}>
                <ChevronLeft size={15} /> Previous stop
              </button>
              {state.status === "exploring" && (
                <button onClick={tour.pause}>
                  <Pause size={15} /> Pause
                </button>
              )}
              {moving && following && (
                <button onClick={stopFollow}>
                  <Crosshair size={15} /> Stop following
                </button>
              )}
              {paused && moving && (
                <button onClick={tour.skip}>Take me there</button>
              )}
              <button onClick={tour.restart}>Restart tour</button>
              <label className="jump">
                <span className="sr-only">Jump to stop</span>
                <select
                  value={state.stop}
                  onChange={(e) => tour.goto(+e.target.value)}
                >
                  {steps.map((s, i) => (
                    <option key={s} value={i}>
                      {i + 1}. {stopTitle(s)}
                    </option>
                  ))}
                </select>
              </label>
              <button onClick={tour.exit}>
                <X size={15} /> Leave the tour
              </button>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
