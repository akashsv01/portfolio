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
export const key = "asv-tour-v4";

// v2 stored indices into this exact itinerary. v3 used display names and
// destination slugs. Never look up an old position in today's list of stops.
const previousRoutes = [
  { id: "explore", name: "Island tour", steps: ["about", "experience", "projects", "skills", "education", "contact"] },
  { id: "ai", name: "AI & automation", steps: ["automation", "omnipitch", "tidewell", "phishing"] },
  { id: "backend", name: "Backend systems", steps: ["experience", "healthcare", "kickoff", "movie-mania"] },
  { id: "recruiter", name: "Recruiter overview", steps: ["recruiter", "experience", "education", "contact"] },
  { id: "software", name: "Selected engineering", steps: ["kickoff", "tidewell", "omnipitch"] },
  { id: "full-stack", name: "Full-stack engineering", steps: ["terp", "snaptask", "kickoff", "movie-mania"] },
];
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
    version: 4,
    completed: completed.map((i) => tours[i].id),
    bookmark: route && {
      route: route.id,
      destination: route.steps[state.stop],
      status: state.status,
      resume: state.resume,
    },
  });
}

export function decode(raw: string | null, legacy = false): Progress {
  if (!raw) return fresh;
  try {
    const value = JSON.parse(raw);
    if (!legacy && value?.version !== 3 && value?.version !== 4) return fresh;
    const version = legacy ? 2 : value.version;
    const previous = (name: string) => previousRoutes.find((r) => r.name === name);
    const completedIds = version !== 2 && Array.isArray(value.completed)
      ? value.completed.map((id: string) => version === 3 ? previous(id)?.id : id)
      : [];
    const completed = tours.flatMap((t, i) => completedIds.includes(t.id) ? [i] : []);
    const mark = legacy ? value : value.bookmark;
    if (legacy && (!Number.isInteger(mark?.tour) || !Number.isInteger(mark?.stop)))
      return fresh;
    const old = legacy ? previousRoutes[mark.tour] : previous(mark?.route);
    const routeId = version === 4 ? mark?.route : old?.id;
    const tour = tours.findIndex((t) => t.id === routeId);
    const destination = legacy ? old?.steps[mark.stop] : mark?.destination;
    if (old && !old.steps.includes(destination)) return { state: empty, completed };
    const stop = tours[tour]?.steps.indexOf(destination);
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
    const saved = sessionStorage.getItem(key) ?? sessionStorage.getItem("asv-tour-v3");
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
