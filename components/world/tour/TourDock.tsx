"use client";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Crosshair, FastForward, Pause, Play, X } from "lucide-react";
import { directions, stopTitle, tours } from "@/lib/world";
import { guideFrame } from "../engine/guide";
import type { Tour } from "./useTour";

/** The guide's portrait, drawn from the same pixel sprite. */
export function GuidePortrait({ size = 44, wave = false }: { size?: number; wave?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const c = el.getContext("2d")!;
    let f = 0,
      id = 0;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const draw = () => {
      const img = guideFrame("se", wave ? "wave" : "idle", f);
      c.clearRect(0, 0, el.width, el.height);
      c.imageSmoothingEnabled = false;
      const k = Math.max(1, Math.floor(el.height / img.height));
      c.drawImage(img, (el.width - img.width * k) / 2, el.height - img.height * k, img.width * k, img.height * k);
      f = (f + 1) % 8;
      if (!reduce) id = window.setTimeout(draw, 140);
    };
    draw();
    return () => window.clearTimeout(id);
  }, [wave]);
  return <canvas ref={ref} width={size * 2} height={size * 2} style={{ width: size, height: size }} className="portrait" aria-hidden="true" />;
}

export function TourChooser({ start, close }: { start: (n: number) => void; close: () => void }) {
  return (
    <section className="chooser" aria-labelledby="chooser-title">
      <div className="chooserHead">
        <GuidePortrait size={56} wave />
        <div>
          <small>Guided tours</small>
          <h2 id="chooser-title">Where shall we walk?</h2>
          <p>I’ll walk the route and you can move the map at any time. Pause, skip ahead or leave whenever you like.</p>
        </div>
        <button className="iconBtn" aria-label="Close tour list" onClick={close}>
          <X size={18} />
        </button>
      </div>
      <ol className="routes">
        {tours.map((t, i) => (
          <li key={t.name}>
            <button onClick={() => start(i)}>
              <b>{t.name}</b>
              <span>{t.steps.map(stopTitle).join(" → ")}</span>
              <em>{t.steps.length} stops</em>
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function GuideIntro({ start, dismiss }: { start: () => void; dismiss: () => void }) {
  return (
    <div className="guideIntro" role="dialog" aria-label="Your guide">
      <GuidePortrait size={52} wave />
      <div>
        <p>
          <b>Welcome to Akash World.</b> I’m your guide.<span className="long"> I can walk you through Akash’s work, or you can explore on your own.</span>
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

/** Narration in the guide's voice, one line per state. */
function narration(status: string, id: string, title: string, last: boolean) {
  if (status === "travelling") return `Follow me to ${title}.`;
  if (status === "paused") return `We’ve stopped on the way to ${title}. Take your time.`;
  if (status === "arriving") return `Here we are: ${title}.`;
  if (status === "completed") return "That’s the whole route. Thanks for walking with me — explore anywhere you like.";
  return (directions[id] ?? `This is ${title}.`) + (last ? "" : "");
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
  const [more, setMore] = useState(false);
  const { state, steps } = tour;
  if (state.status === "inactive" || state.status === "intro") return null;
  const id = steps[state.stop];
  const title = stopTitle(id);
  const travelling = state.status === "travelling";
  const paused = state.status === "paused";
  const done = state.status === "completed";
  const last = state.stop + 1 >= steps.length;
  const nextTitle = last ? "" : stopTitle(steps[state.stop + 1]);
  return (
    <>
      {(travelling || paused) && !following && (
        <button className="recenterChip" onClick={recenter}>
          <Crosshair size={15} /> Follow the guide
        </button>
      )}
      <section className={"tourDialogue" + (more ? " expanded" : "")} aria-label={"Guided tour: " + tours[state.tour]?.name}>
        <GuidePortrait size={56} wave={done || state.status === "arriving"} />
        <div className="talk">
          <p className="who">
            <b>Your guide</b>
            <span>
              {tours[state.tour]?.name} · {done ? steps.length : state.stop + 1}/{steps.length}
            </span>
          </p>
          <p className="line" aria-live="polite">
            {narration(state.status, id, title, last)}
          </p>
          <div className="dots" aria-hidden="true">
            {steps.map((s, i) => (
              <i key={s} className={i < state.stop || done ? "past" : i === state.stop ? "now" : ""} />
            ))}
          </div>
          <div className="say">
            {done ? (
              <button className="primary" onClick={tour.exit}>
                Explore freely
              </button>
            ) : travelling || paused ? (
              paused ? (
                <button className="primary" onClick={tour.resume}>
                  <Play size={15} /> Keep walking
                </button>
              ) : (
                <button className="primary" onClick={tour.skip}>
                  Take me there <FastForward size={15} />
                </button>
              )
            ) : (
              <button className="primary" onClick={tour.next}>
                {last ? "Finish the tour" : `On to ${nextTitle}`} <ChevronRight size={16} />
              </button>
            )}
            <button className="ghost" aria-expanded={more} onClick={() => setMore(!more)}>
              More
            </button>
          </div>
          {more && (
            <div className="moreControls">
              <button onClick={tour.prev} disabled={state.stop === 0}>
                <ChevronLeft size={15} /> Previous stop
              </button>
              {(travelling || state.status === "arriving") && (
                <button onClick={tour.pause}>
                  <Pause size={15} /> Pause
                </button>
              )}
              {(travelling || paused) && (
                <button onClick={following ? stopFollow : recenter} aria-pressed={following}>
                  <Crosshair size={15} /> {following ? "Stop following" : "Follow the guide"}
                </button>
              )}
              {!done && !last && !travelling && !paused && (
                <button onClick={tour.next}>
                  Next stop <ChevronRight size={15} />
                </button>
              )}
              <label className="jump">
                <span className="sr-only">Jump to stop</span>
                <select value={state.stop} onChange={(e) => tour.goto(+e.target.value)}>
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
