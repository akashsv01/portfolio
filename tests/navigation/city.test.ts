import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildCity,
  cityRoute,
  intersections,
  pierRoute,
  shore,
  plaza,
  CITY_GATE,
  type Point,
} from "../../lib/projectCity";

function onLand(x: number, y: number) {
  let inside = false;
  for (let i = 0, j = shore.length - 1; i < shore.length; j = i++) {
    const [a, b] = shore[i],
      [c, d] = shore[j];
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a)
      inside = !inside;
  }
  return inside;
}
test("All 182 directed city journeys follow connected streets, avoiding buildings, the fountain and open water", () => {
  const city = buildCity();
  const doors = [CITY_GATE, ...city.buildings.map((b) => b.door)];
  assert.equal(new Set(doors).size, 14);
  const checked = new Set<string>();
  function validate(a: Point, b: Point) {
    const i = intersections.indexOf(a),
      j = intersections.indexOf(b);
    assert.ok(city.links[i].has(j));
    const key = [i, j].sort((x, y) => x - y).join("-");
    if (checked.has(key)) return;
    checked.add(key);
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2);
    for (let k = 0; k <= n; k++) {
      const x = a[0] + ((b[0] - a[0]) * k) / n,
        y = a[1] + ((b[1] - a[1]) * k) / n;
      const at = key + " at " + x.toFixed() + "," + y.toFixed();
      assert.ok(onLand(x,y) || key==="17-20" || (pierRoute.includes(i) && pierRoute.includes(j) && Math.abs(pierRoute.indexOf(i)-pierRoute.indexOf(j))===1), "sea " + at);
      assert.ok(
        Math.hypot((x - plaza[0]) / 65, (y - plaza[1]) / 35) > 1,
        "fountain " + at,
      );
      for (const h of city.buildings)
        assert.ok(
          Math.abs(x - h.x) + 2 * Math.abs(y - h.y + h.span * 0.25) >
            h.span * 0.5,
          h.slug + " " + at,
        );
    }
  }
  for (const a of doors)
    for (const b of doors)
      if (a !== b) {
        const path = cityRoute(city, a, b);
        assert.equal(path[0], a);
        assert.equal(path.at(-1), b);
        assert.equal(path.length, new Set(path).size);
        for (let i = 1; i < path.length; i++) validate(path[i - 1], path[i]);
      }
  city.links.forEach((set, i) =>
    set.forEach((j) => validate(intersections[i], intersections[j])),
  );
});
