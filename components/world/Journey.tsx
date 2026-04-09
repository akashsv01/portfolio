"use client";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { directions, stopTitle, tours, stopAt } from "@/lib/world";
import { ChatIcon } from "@/components/chat/ChatIcon";

const storageKey = "asv-journey-v1";
function save(value: string) {
  try {
    if (value) sessionStorage.setItem(storageKey, value);
    else sessionStorage.removeItem(storageKey);
  } catch {}
}
export function Journey({
  tour,
  page,
  end,
}: {
  tour: number;
  page: string;
  end: () => void;
}) {
  const trip = tours[tour],
    stop = stopAt(tour, page);
  const key = trip.steps[stop];
  const next = trip.steps[stop + 1];
  useEffect(() => {
    save(tour + "/" + key);
  }, [tour, key]);
  return (
    <section className="tourBar" aria-label="Guided tour">
      <div className="tourHead">
        <ChatIcon size={33} />
        <strong>{trip.name}</strong>
        <small>
          {stop + 1} / {trip.steps.length}
        </small>
        <button aria-label="End tour" title="Pause tour" onClick={end}>
          <X size={18} />
        </button>
      </div>
      <p aria-live="polite">{directions[key]}</p>
      <div className="tourControls">
        <a
          aria-label="Previous stop"
          href={"#" + (trip.steps[stop - 1] || "tours")}
        >
          <ChevronLeft size={16} />
        </a>
        <select
          aria-label="Jump to tour stop"
          value={key}
          onChange={(e) => (location.hash = e.target.value)}
        >
          {trip.steps.map((id, i) => (
            <option value={id} key={id}>
              {i + 1}. {stopTitle(id)}
            </option>
          ))}
        </select>
        <a
          className="forward"
          href={"#" + (next || "home")}
          onClick={() => {
            if (!next) save("");
          }}
        >
          {next ? "Next" : "Finish"}
          <ChevronRight size={16} />
        </a>
      </div>
      <div
        className="distance"
        style={{ width: ((stop + 1) / trip.steps.length) * 100 + "%" }}
      />
    </section>
  );
}
export function Tours({ start }: { start: (n: number, id: string) => void }) {
  const [last] = useState(() => {
    try {
      const [n, id] = (sessionStorage.getItem(storageKey) || "").split("/");
      if (tours[+n]?.steps.includes(id)) return { tour: +n, id };
    } catch {}
    return undefined;
  });
  return (
    <section className="recruit routes">
      <small>Guided tours</small>
      <h2>Explore the world</h2>
      <p>
        Every district represents a part of my engineering journey. Pick a route
        and set the pace.
      </p>
      {last && (
        <button
          className="resumeTrip"
          onClick={() => start(last.tour, last.id)}
        >
          Resume {tours[last.tour].name} · {stopTitle(last.id)}{" "}
          <ChevronRight size={18} />
        </button>
      )}
      <div className="results">
        {tours.map((t, i) => (
          <button key={i} onClick={() => start(i, t.steps[0])}>
            <span>
              {t.name}
              <small>{t.steps.map(stopTitle).join(" → ")}</small>
            </span>
            <ChevronRight size={18} />
          </button>
        ))}
      </div>
    </section>
  );
}
