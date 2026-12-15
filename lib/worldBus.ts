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
