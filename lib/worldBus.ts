/**
 * Typed navigation bus shared by the world, the tour and the assistant.
 * Replaces ad-hoc DOM CustomEvents. Every command is validated against the
 * world registry before it reaches a listener.
 */
import { places, project, tours } from "./world";

export type WorldCommand =
  | { type: "go"; id: string }
  | { type: "highlight"; id: string }
  | { type: "tour"; tour: number }
  | { type: "explore" };

const listeners = new Set<(c: WorldCommand) => void>();
const known = new Set([
  ...places.map((p) => p.id),
  "home",
  "recruiter",
  "tours",
  "certifications",
  "testimonials",
  "archive",
]);
/** True if an id names a real destination or project. */
export const validDestination = (id: string) => known.has(id) || !!project(id);

export function command(c: WorldCommand) {
  if ((c.type === "go" || c.type === "highlight") && !validDestination(c.id))
    return false;
  if (c.type === "tour" && !tours[c.tour]) return false;
  listeners.forEach((l) => l(c));
  return true;
}
export function onCommand(l: (c: WorldCommand) => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

// The persistent assistant can start a walk from a standalone case study.
// Pass just the validated tour index across a client transition, once.
let pendingTour: number | undefined;
export function requestTour(index: number) {
  if (!Number.isInteger(index) || !tours[index]) return false;
  pendingTour = index;
  return true;
}
export function takeRequestedTour() {
  const index = pendingTour;
  pendingTour = undefined;
  return index;
}
