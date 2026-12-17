import assert from "node:assert/strict";
import test from "node:test";
import {
  islandEdges,
  islandNodes,
  islandObstacles,
  islandRoute,
  nearestIslandNode,
  type P,
} from "../../lib/islandNav";
import { places, project, tours } from "../../lib/world";

const stops = ["arrival", ...places.map(({ id }) => id)];
const point = (id: string): P => {
  const [x, y] = islandNodes[id];
  return { x, y };
};
const dist = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y);
const footprints = islandObstacles.map(({ name, poly }) => {
  const xs = poly.map(([x]) => x), ys = poly.map(([, y]) => y);
  return {
    name, poly,
    left: Math.min(...xs) - 2, right: Math.max(...xs) + 2,
    top: Math.min(...ys) - 2, bottom: Math.max(...ys) + 2,
  };
});

// Independent of the routing algorithm. Crossing parity catches a point
// deep inside a footprint. The segment test also catches a grazed edge.
function checkFoot({ x, y }: P) {
  for (const { name, poly, left, right, top, bottom } of footprints) {
    if (x < left || x > right || y < top || y > bottom) continue;
    let inside = false;
    for (let i = 0; i < poly.length; i++) {
      const [a, b] = poly[i], [c, d] = poly[(i + 1) % poly.length];
      const dx = c - a, dy = d - b;
      if ((b > y) !== (d > y) && x < a + (y - b) * dx / dy) inside = !inside;
      const t = Math.min(1, Math.max(0, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy)));
      if (Math.hypot(a + dx * t - x, b + dy * t - y) < 2)
        assert.fail(`Foot clearance at ${x}, ${y} beside ${name}`);
    }
    if (inside) assert.fail(`Inside ${name} at ${x}, ${y}`);
  }
}

function sample(points: P[], visit = checkFoot) {
  let count = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    const steps = Math.ceil(dist(a, b) / 0.5);
    assert.ok(steps > 0 && Number.isFinite(steps), "Invalid segment");
    for (let j = 0; j <= steps; j++) {
      visit({ x: a.x + (b.x - a.x) * j / steps, y: a.y + (b.y - a.y) * j / steps });
      count++;
    }
  }
  return count;
}

test("All surveyed streets, including the less-used side of the fountain, clear solid footprints", (t) => {
  let n = 0;
  const seen = new Set<string>();
  for (const [a, b] of islandEdges) {
    const key = [a, b].sort().join("/");
    assert.ok(!seen.has(key), key);
    seen.add(key);
    n += sample([point(a), point(b)]);
  }
  for (const id of Object.keys(islandNodes)) {
    assert.equal(nearestIslandNode(point(id)), id);
    assert.deepEqual(islandRoute("arrival", id).at(-1), point(id));
  }
  t.diagnostic(`${seen.size} edges, ${n} samples`);
});

test("All directed island trips terminate at the matching entrance without corner cuts", (t) => {
  let count = 0, samples = 0;
  for (const from of stops) {
    assert.deepEqual(islandRoute(from, from), [point(from)]);
    for (const to of stops) {
      if (to === from) continue;
      const route = islandRoute(from, to);
      assert.deepEqual(route[0], point(from));
      assert.deepEqual(route.at(-1), point(to));
      samples += sample(route);
      count++;
    }
  }
  t.diagnostic(`${count} trips, ${samples} samples over ${footprints.length} obstacle footprints`);
});

test("A mid-walk restart stays on the same road", () => {
  for (const id of stops.slice(1)) {
    sample(islandRoute("arrival", id), (p) => {
      const resume = point(nearestIslandNode(p));
      if (dist(p, resume) > 0) sample([p, resume]);
    });
  }
});

test("Tour aliases and scene transitions pass through the island gateway", () => {
  const aliases: Record<string, string> = {
    recruiter: "about", certifications: "honors", testimonials: "experience",
  };
  for (const tour of tours) {
    let from = "arrival";
    for (const id of tour.steps) {
      const to = project(id) ? "projects" : (aliases[id] ?? id);
      assert.ok(stops.includes(to), `${tour.name} has an unmapped stop ${id}`);
      const route = islandRoute(from, to);
      assert.deepEqual(route.at(-1), point(to));
      sample(route);
      from = to;
    }
  }
});

test("Painted landmarks constrain travel independently of the collision polygons", () => {
  const passes = (id: string, x: number, y: number, radius: number) =>
    islandRoute("arrival", id).some((p) => dist(p, { x, y }) < radius);
  for (const id of stops.filter((s) => !["arrival", "contact"].includes(s)))
    assert.ok(passes(id, 904, 467, 7), `${id} skipped the quayside steps`);
  assert.ok(passes("projects", 588, 317, 5));
  assert.ok(passes("education", 1076, 309, 6));
  assert.ok(passes("experience", 915, 193, 6));
  assert.ok(passes("contact", 702, 537, 4));
  assert.ok(passes("honors", 531, 486, 5));
  assert.ok(passes("about", 776, 299, 4));
  assert.ok(passes("automation", 545, 176, 4));
  assert.ok(passes("skills", 994, 445, 4));
  for (const id of ["", "missing", "constructor", "__proto__"]) {
    assert.deepEqual(islandRoute(id, "about"), []);
    assert.deepEqual(islandRoute("about", id), []);
  }
});
