import { tours } from "@/lib/world";

export type Phase = "travelling" | "arriving" | "exploring";
export type TourStatus = Phase | "inactive" | "intro" | "paused" | "completed";
export type State = {
  status: TourStatus;
  tour: number;
  stop: number;
  resume: Phase;
};
export type Progress = {
  state: State;
  /** Completed routes stay replayable even while another route is in progress. */
  completed: number[];
};
export const key = "asv-tour-v3";
export const empty: State = {
  status: "inactive",
  tour: -1,
  stop: 0,
  resume: "travelling",
};
export const fresh: Progress = { state: empty, completed: [] };

export function validStop(tour: number, stop: number) {
  return (
    Number.isInteger(tour) &&
    Number.isInteger(stop) &&
    stop >= 0 &&
    stop < (tours[tour]?.steps.length ?? 0)
  );
}

export function encode({ state, completed }: Progress) {
  const route = tours[state.tour];
  return JSON.stringify({
    version: 3,
    completed: completed.map((i) => tours[i].name),
    bookmark: route && {
      route: route.name,
      destination: route.steps[state.stop],
      status: state.status,
      resume: state.resume,
    },
  });
}

/** Store stable route and destination names. Only accept numeric positions from v2. */
export function decode(raw: string | null, legacy = false): Progress {
  if (!raw) return fresh;
  try {
    const value = JSON.parse(raw);
    if (!legacy && value?.version !== 3) return fresh;
    const completed = tours.flatMap((t, i) =>
      !legacy &&
      Array.isArray(value.completed) &&
      value.completed.includes(t.name)
        ? [i]
        : [],
    );
    const mark = legacy ? value : value.bookmark;
    const tour = legacy
      ? mark?.tour
      : tours.findIndex((t) => t.name === mark?.route);
    const stop = legacy
      ? mark?.stop
      : tours[tour]?.steps.indexOf(mark?.destination);
    const status = mark?.status;
    if (
      !validStop(tour, stop) ||
      ![
        "travelling",
        "arriving",
        "paused",
        "exploring",
        "completed",
        "inactive",
      ].includes(status) ||
      (status === "completed" && stop !== tours[tour].steps.length - 1)
    )
      return { state: empty, completed };
    const resume =
      status === "exploring" || status === "arriving" || status === "travelling"
        ? status
        : (mark.resume ?? "travelling");
    if (!["exploring", "arriving", "travelling"].includes(resume))
      return { state: empty, completed };
    if (status === "completed" && !completed.includes(tour))
      completed.push(tour);
    return { state: { tour, stop, status, resume }, completed };
  } catch {
    return fresh;
  }
}

export function loadProgress(): Progress {
  try {
    const saved = sessionStorage.getItem(key);
    return saved === null
      ? decode(sessionStorage.getItem("asv-tour-v2"), true)
      : decode(saved);
  } catch {
    return fresh;
  }
}

export function saveProgress(progress: Progress) {
  try {
    sessionStorage.setItem(key, encode(progress));
  } catch {
    // Private browsing can disable storage. The current tour still works.
  }
}
