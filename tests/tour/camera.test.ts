import { test } from "node:test";
import assert from "node:assert/strict";
import { Module } from "node:module";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { cameraWindow, protectGuide, useWorldCamera, type WorldCamera } from "../../components/world/engine/camera";
import type { Tour } from "../../components/world/tour/useTour";
import { createTour } from "../../components/world/tour/controller";
import { buildCity } from "../../lib/projectCity";
import { tours } from "../../lib/world";

// Only Next processes this side-effect import. Keep the Node markup tests
// scoped to this one stylesheet without installing a global CSS loader.
const load = Module.createRequire(import.meta.url);
const stylesheet = load.resolve("../../app/itinerary.css");
load.cache[stylesheet] = Object.assign(new Module(stylesheet), { loaded: true });
const { TourChooser, TourDock } = load("../../components/world/tour/TourDock") as
  typeof import("../../components/world/tour/TourDock");
delete load.cache[stylesheet];

const rect = (left: number, top: number, right: number, bottom: number) => ({ left, top, right, bottom });

test("camera protects the entire guide from navigation, dock, map controls and inspectors", () => {
  for (const [w, h] of [[1440, 900], [1024, 720], [768, 1024], [390, 844], [320, 568], [844, 390]]) {
    for (const offset of [0, 64]) {
      const frame = rect(0, offset, w, h);
      const viewport = rect(0, 0, w, h);
      const blockers = [
        rect(0, 0, w, 64),
        rect(8, h - 200, w < 901 ? w - 8 : 468, h - 8),
        rect(w - 70, h - 260, w, h),
      ];
      if (w > 900) blockers.push(rect(w - 400, 85, w, h));
      const area = cameraWindow(frame, viewport, blockers);
      assert.ok(area);
      assert.ok(area.left >= 0 && area.right <= w);
      assert.ok(area.top + offset >= 64 && area.bottom + offset <= h);
      const size = { w, h: h - offset };
      for (const [x, y] of [[40, 100], [660, 450], [1120, 620]]) {
        const view = protectGuide({ x: 600, y: 330, z: 1.7 }, { x, y, height: 34 }, area, size, 1);
        const px = w / 2 + (x - view.x) * view.z;
        const py = offset + size.h / 2 + (y - view.y) * view.z;
        for (const b of blockers)
          assert.ok(px + 16 <= b.left || px - 16 >= b.right || py + 6 <= b.top || py - 58 >= b.bottom);
      }
    }
  }
});

test("an unobstructed island shot places the subject at 52% across and 40% down", () => {
  const frame = rect(0, 0, 1440, 900);
  const area = cameraWindow(frame, frame, [rect(0, 0, 1440, 72), rect(40, 690, 500, 880)]);
  assert.equal(area?.x, 1440 * 0.52);
  assert.equal(area?.y, 360);
  assert.equal(cameraWindow(frame, frame, [frame]), null);
  assert.equal(cameraWindow(frame, rect(0, 990, 800, 1800), []), null);
});

test("manual override crosses the gateway until the visitor explicitly follows again", () => {
  // Exercise the hook's imperative controls without mounting DOM or running a frame.
  const lock = { current: false };
  const cameras: WorldCamera[] = [];
  function Camera() {
    const camera = useWorldCamera({
      width: 1200, height: 675, followLock: lock,
      fit: () => ({ s: 1, home: { x: 600, y: 338, z: 1 }, minZ: 1, maxZ: 3 }),
    });
    cameras.push(camera);
    return null;
  }
  renderToStaticMarkup(createElement(Camera));
  renderToStaticMarkup(createElement(Camera));
  const [island, city] = cameras;
  const subject = () => ({ x: 700, y: 330 });
  const previous = globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame = () => 1;
  try {
    island.follow(subject, 1.7);
    island.manual();
    assert.equal(lock.current, true);
    island.follow(null);
    city.follow(subject, 1.5);
    city.focus(700, 330, 1.5);
    assert.equal(lock.current, true);
    city.resumeFollow();
    assert.equal(lock.current, false);
    city.manual();
    assert.equal(lock.current, true);
  } finally {
    globalThis.requestAnimationFrame = previous;
  }
});

test("route list and dock expose continuation, restart and replay even without the welcome", () => {
  const controller = createTour(buildCity(), () => ({ enter() {}, follow() {}, showScene() {} }));
  const stop = tours[0].steps.length - 1;
  const tour: Tour = {
    ...controller.actions,
    state: { status: "completed", tour: 0, stop, resume: "exploring" },
    covered: false, completed: [0], steps: tours[0].steps,
  };
  const dock = renderToStaticMarkup(createElement(TourDock, { tour, following: false, recenter() {}, stopFollow() {} }));
  assert.match(dock, /Retake tour/);
  assert.match(dock, /Explore freely/);
  tour.state = { status: "inactive", tour: 1, stop: 1, resume: "travelling" };
  const chooser = renderToStaticMarkup(createElement(TourChooser, { tour, start() {}, close() {} }));
  for (const label of ["Continue tour", "Restart tour", "Retake tour", "Start tour", "OmniPitch"])
    assert.ok(chooser.includes(label), label);
});

test("each walk and arrival has distinct visitor copy and usable controls", () => {
  const controller = createTour(buildCity(), () => ({ enter() {}, follow() {}, showScene() {} }));
  const chooser = renderToStaticMarkup(createElement(TourChooser, { start() {}, close() {} }));
  const internal = /\b(?:selected|claude|gemini)\b|r[ée]sumé|résume|\/blob\/|\/tree\/|\w+\/(?:\w+\/)*\w+\.(?:py|tsx?|js)\b/i;
  assert.doesNotMatch(chooser, internal);
  const lines = new Set<string>();
  for (const [index, route] of tours.entries()) {
    assert.ok(chooser.includes(`data-route="${route.id}"`));
    for (const [stop, id] of route.steps.entries()) {
      for (const status of ["travelling", "exploring"] as const) {
        const tour: Tour = {
          ...controller.actions, covered: false, completed: [], steps: route.steps,
          state: { status, resume: status, tour: index, stop },
        };
        const html = renderToStaticMarkup(createElement(TourDock, { tour, following: false, recenter() {}, stopFollow() {} }));
        assert.doesNotMatch(html, internal);
        assert.ok(html.includes(`data-stop="${id}"`));
        const line = html.match(/<p class="line"[^>]*>([^<]+)<\/p>/)?.[1];
        assert.ok(line && !lines.has(line), route.name + " " + id + " " + status);
        lines.add(line);
        if (status === "travelling") {
          assert.match(html, /Take me there/);
          assert.match(html, /Follow the guide/);
          assert.match(html, /aria-label="Pause"/);
        } else if (stop) {
          assert.match(html, /aria-label="Previous stop"/);
        }
      }
    }
  }
});
