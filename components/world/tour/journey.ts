import { project } from "@/lib/world";
import { islandNodes, islandRoute, nearestIslandNode } from "@/lib/islandNav";
import {
  CITY_GATE,
  cityDoor,
  cityRoute,
  tileCenter,
  toTile,
  type City,
} from "@/lib/projectCity";
import { guide, type SceneId, type Pt } from "../engine/walker";

export const ISLAND_SPEED = 70;
export const CITY_SPEED = 135;
type Target = { scene: SceneId; island?: string; tile?: [number, number] };
/** Where the guide stands for a stop. */
export function targetOf(city: City, id: string): Target {
  if (id === "projects") return { scene: "city", tile: CITY_GATE };
  if (project(id)) return { scene: "city", tile: cityDoor(city, id) };
  if (id === "recruiter" || id === "tours" || id === "home")
    return { scene: "island", island: "about" };
  if (id === "certifications") return { scene: "island", island: "honors" };
  if (id === "testimonials") return { scene: "island", island: "experience" };
  if (islandNodes[id]) return { scene: "island", island: id };
  return { scene: "island", island: "arrival" };
}
export type Leg = {
  scene: SceneId;
  route: Pt[];
  speed: number;
  place?: { scene: SceneId; at: Pt };
};
/** Plan legs from the guide's current position, crossing scenes through the gateway. */
export function plan(city: City, target: Target): Leg[] {
  const legs: Leg[] = [];
  const islandLeg = (from: string, to: string): Leg => ({
    scene: "island",
    route: islandRoute(from, to),
    speed: ISLAND_SPEED,
  });
  const cityLeg = (from: [number, number], to: [number, number]): Leg => ({
    scene: "city",
    route: cityRoute(city, from, to).map(([i, j]) =>
      tileCenter(i + 0.5, j + 0.5),
    ),
    speed: CITY_SPEED,
  });
  const here = guide.scene;
  const cityTile = (): [number, number] => {
    const t = toTile(guide.x, guide.y);
    return [Math.floor(t.i), Math.floor(t.j)];
  };
  if (here === "island") {
    const from = nearestIslandNode(guide);
    if (target.scene === "island") legs.push(islandLeg(from, target.island!));
    else {
      legs.push(islandLeg(from, "projects"));
      const gate = tileCenter(CITY_GATE[0] + 0.5, CITY_GATE[1] + 0.5);
      legs.push({
        ...cityLeg(CITY_GATE, target.tile!),
        place: { scene: "city", at: gate },
      });
    }
  } else {
    if (target.scene === "city") legs.push(cityLeg(cityTile(), target.tile!));
    else {
      legs.push(cityLeg(cityTile(), CITY_GATE));
      const [x, y] = islandNodes.projects;
      legs.push({
        ...islandLeg("projects", target.island!),
        place: { scene: "island", at: { x, y } },
      });
    }
  }
  return legs;
}

export function entrance(city: City, id: string) {
  const t = targetOf(city, id);
  if (t.tile)
    return { scene: t.scene, at: tileCenter(t.tile[0] + 0.5, t.tile[1] + 0.5) };
  const [x, y] = islandNodes[t.island ?? "arrival"];
  return { scene: t.scene, at: { x, y } };
}

const distance = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
const duration = ({ route, speed }: Leg) =>
  route.reduce((d, p, i) => (i ? d + distance(route[i - 1], p) : d), 0) / speed;

/** Clip along existing road segments. Never cut a corner between nodes. */
function prefix(points: Pt[], budget: number) {
  const result = points.slice(0, 1);
  for (let i = 1; i < points.length && budget > 0; i++) {
    const a = points[i - 1],
      b = points[i],
      d = distance(a, b);
    if (!d) continue;
    const f = Math.min(1, budget / d);
    result.push(
      f === 1 ? b : { x: a.x + f * (b.x - a.x), y: a.y + f * (b.y - a.y) },
    );
    budget -= d;
  }
  return result;
}

/** A short walk, or departure and approach joined by one covered cut. */
export function stage(legs: Leg[], from: Pt): Leg[] {
  const first = { ...legs[0] };
  const start = { x: from.x, y: from.y };
  if (!first.route.length || distance(start, first.route[0]) > 0.01)
    first.route = [start, ...first.route];
  const last = legs[legs.length - 1];
  const out = duration(first),
    back = duration(last);
  if (legs.length === 1 && out <= 3.45) return [first];
  const total = out + (legs.length > 1 ? back : 0);
  const opening = back ? Math.min(1, 0.6 + total * 0.04) : 1.65;
  const closing = out ? Math.min(1.34, 1.11 + back * 0.02) : 1.7;
  const route = prefix(
    [...last.route].reverse(),
    last.speed * closing,
  ).reverse();
  if (!route.length) return [first];
  return [
    { ...first, route: prefix(first.route, first.speed * opening) },
    { ...last, route, place: { scene: last.scene, at: route[0] } },
  ];
}
