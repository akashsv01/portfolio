import assert from "node:assert/strict";
import { test } from "node:test";
import { createTour } from "../../components/world/tour/controller";
import { entrance } from "../../components/world/tour/journey";
import { decode, fresh, key } from "../../components/world/tour/progress";
import { guide, placeGuide, stepGuide, type SceneId } from "../../components/world/engine/walker";
import { buildCity } from "../../lib/projectCity";
import { buildings, directions, stopTitle, tours } from "../../lib/world";

const city = buildCity();

// Drive the actual controller, walker, storage and URL callbacks in this
// isolated Node test process. There is no browser, network or wall-clock wait.
function fixture() {
  const store = new Map<string, string>();
  const location = { hash: "#home", search: "" };
  const timers = new Map<number, { at: number; run: () => void }>();
  let now = 0, id = 0, modal = false, reduce = false;
  let changed = () => {};
  const window = Object.assign(new EventTarget(), {
    setTimeout: (run: () => void, delay: number) => {
      timers.set(++id, { run, at: now + delay });
      return id;
    },
    clearTimeout: (n: number) => timers.delete(n),
  });
  const document = Object.assign(new EventTarget(), { hidden: false, body: {}, querySelector: () => modal });
  const globals = {
    window, document, location,
    matchMedia: () => ({ matches: reduce }),
    sessionStorage: {
      setItem: (k: string, v: string) => store.set(k, v),
      getItem: (k: string) => store.get(k) ?? null,
    },
    MutationObserver: class {
      constructor(cb: () => void) { changed = cb; }
      observe() {}
      disconnect() {}
    },
  };
  for (const [name, value] of Object.entries(globals))
    Object.defineProperty(globalThis, name, { configurable: true, value });
  const entered: string[] = [];
  function visit(page: string, event = "hashchange") {
    location.hash = "#" + page;
    window.dispatchEvent(new Event(event));
  }
  const hooks = {
    showScene: (s: SceneId) => visit(s === "city" ? "projects" : "home"),
    enter: (name: string) => { entered.push(name); visit(name); },
    follow: () => {},
  };
  placeGuide("island", entrance(city, "arrival").at);
  let tour = createTour(city, () => hooks);
  let disconnect = tour.connect();
  function reload() {
    disconnect();
    tour = createTour(city, () => hooks);
    disconnect = tour.connect();
  }
  const state = () => tour.getSnapshot().state;
  function advance(seconds: number, fps = 60, stop = () => false) {
    const start = now;
    const dt = 1 / fps;
    for (let n = 0; n < seconds * fps && !stop(); n++) {
      now += dt * 1000;
      stepGuide(dt, false);
      for (const [k, timer] of timers) if (now >= timer.at) {
        timers.delete(k);
        timer.run();
      }
    }
    return (now - start) / 1000;
  }
  return {
    get actions() { return tour.actions; },
    snapshot: () => tour.getSnapshot(),
    state, reload, visit, store, advance, entered, location,
    done: () => disconnect(),
    reduced: () => { reduce = true; },
    dialog: (value: boolean) => { modal = value; changed(); },
    hide: (value: boolean) => { document.hidden = value; document.dispatchEvent(new Event("visibilitychange")); },
  };
}

test("all six tours reach their doors without skips, at 24, 60 and 120 Hz", (t) => {
  let min = Infinity, max = 0;
  for (const fps of [24, 60, 120]) {
    for (const [i, route] of tours.entries()) {
      const f = fixture();
      f.actions.start(i);
      for (const [stop, id] of route.steps.entries()) {
        const seconds = f.advance(6, fps, () => f.state().status === "exploring");
        assert.equal(f.state().status, "exploring", id);
        assert.equal(f.state().stop, stop);
        assert.equal(f.entered[stop], id);
        const { scene, at } = entrance(city, id);
        assert.deepEqual([guide.scene, guide.x, guide.y], [scene, at.x, at.y]);
        assert.ok(seconds >= 2 && seconds <= 5, id + " took " + seconds + "s");
        min = Math.min(min, seconds);
        max = Math.max(max, seconds);
        f.actions.next();
      }
      assert.equal(f.state().status, "completed");
      f.done();
    }
  }
  t.diagnostic("Controller time to entry " + min.toFixed(2) + "–" + max.toFixed(2) + "s, excluding scene loading and interior transitions");
});

test("finish, reload, explore, open tours, retake, and restart keep completion independent", () => {
  const f = fixture();
  f.actions.start(0);
  for (const id of tours[0].steps) {
    f.actions.skip();
    assert.equal(f.location.hash, "#" + id);
    f.actions.next();
  }
  f.reload();
  assert.equal(f.state().status, "completed");
  assert.deepEqual(f.snapshot().completed, [0]);
  f.actions.exit();
  f.visit("tours");
  f.reload();
  assert.equal(f.state().status, "inactive");
  assert.deepEqual(f.snapshot().completed, [0]);
  f.actions.start(0);
  f.actions.goto(2);
  f.actions.restart();
  assert.equal(f.state().stop, 0);
  assert.equal(f.state().status, "travelling");
  assert.deepEqual(f.snapshot().completed, [0]);
  f.done();
});

test("paused travel survives refresh, exit offers continue, skip cancels pending work", () => {
  const f = fixture();
  f.actions.start(1);
  f.advance(0.45);
  f.actions.pause();
  const before = [guide.x, guide.y];
  stepGuide(0, false);
  f.advance(4);
  assert.deepEqual([guide.x, guide.y], before);
  f.reload();
  assert.equal(f.state().status, "paused");
  f.actions.resume();
  assert.equal(f.state().status, "travelling");
  f.actions.exit();
  f.visit("tours");
  f.reload();
  assert.equal(f.state().tour, 1);
  f.actions.resume();
  f.actions.skip();
  f.actions.next();
  f.actions.skip();
  f.advance(6);
  assert.deepEqual(f.entered, ["automation", "omnipitch"]);
  f.reload();
  assert.equal(f.state().status, "exploring");
  assert.equal(f.state().stop, 1);
  assert.equal(guide.scene, "city");
  f.done();
});

test("manual pauses and assistant suspensions survive either side of the cut", () => {
  for (const after of [0, 0.21]) {
    const f = fixture();
    f.actions.start(4);
    f.advance(4, 60, () => f.snapshot().covered);
    assert.ok(f.snapshot().covered);
    f.advance(after);
    f.actions.pause();
    f.dialog(true);
    f.advance(4);
    f.dialog(false);
    assert.equal(f.state().status, "paused");
    assert.equal(f.entered.length, 0);
    f.actions.resume();
    f.advance(5);
    assert.deepEqual(f.entered, ["kickoff"]);
    f.done();
  }
});

test("hidden tabs and the assistant do not advance the tour or dismiss a manual pause", () => {
  const f = fixture();
  f.actions.start(0);
  f.dialog(true);
  f.hide(true);
  f.dialog(false);
  f.advance(6);
  assert.equal(f.state().status, "paused");
  f.hide(false);
  assert.equal(f.state().status, "travelling");
  f.actions.skip();
  f.actions.pause();
  f.reload();
  assert.equal(f.state().status, "paused");
  f.actions.resume();
  assert.equal(f.state().status, "exploring");
  f.done();
});

test("back interrupts a pending arrival, forward restores a visited stop, repeat visits cannot hang", () => {
  const f = fixture();
  f.actions.start(0);
  f.actions.skip();
  f.visit("home", "popstate");
  assert.equal(f.state().status, "inactive");
  f.visit("about", "popstate");
  assert.equal(f.state().status, "exploring");
  f.actions.restart();
  assert.equal(f.state().status, "arriving");
  f.visit("tours", "popstate");
  f.advance(4);
  assert.equal(f.location.hash, "#tours");
  assert.equal(f.entered.length, 1);
  f.done();
});

test("reduced motion, missing storage and invalid commands are safe", () => {
  const f = fixture();
  Object.defineProperty(globalThis, "sessionStorage", {
    configurable: true,
    get() { throw new Error("blocked"); },
  });
  f.reload();
  f.reduced();
  f.actions.next();
  f.actions.start(-1);
  assert.equal(f.state().status, "inactive");
  f.actions.start(5);
  assert.equal(f.state().status, "exploring");
  f.actions.goto(0.5);
  assert.equal(f.state().stop, 0);
  assert.deepEqual(f.entered, ["terp"]);
  f.done();
});

test("v2 is migrated once, unknown versions and invalid indices are discarded", () => {
  for (const raw of [null, "{", "null", "[]", '{"version":5}', '{"version":3,"bookmark":{}}'])
    assert.deepEqual(decode(raw), fresh);
  for (const stop of [-1, 0.25, 999, "1", null])
    assert.deepEqual(decode(JSON.stringify({ tour: 0, stop, status: "exploring" }), true), fresh);
  assert.deepEqual(decode('{"tour":0,"stop":1,"status":"other"}', true), fresh);
  const f = fixture();
  f.store.delete(key);
  f.store.set("asv-tour-v2", JSON.stringify({ tour: 0, stop: 1, status: "travelling" }));
  f.reload();
  assert.equal(f.state().status, "paused");
  assert.equal(f.state().stop, 1);
  assert.equal(JSON.parse(f.store.get(key)!).version, 4);
  f.done();
});

test("the six menu entries keep their action indices and cover every project once", () => {
  assert.deepEqual(tours.map((t) => t.name), [
    "Explore The Vora Atlas", "Intelligence & Automation", "Backend & Data Systems",
    "Recruiter Express", "Software Engineering", "Full-Stack Development",
  ]);
  assert.deepEqual(tours[0].steps, ["about", "experience", "projects", "skills", "education", "honors", "contact"]);
  assert.deepEqual(tours[1].steps.slice(0, 2), ["automation", "omnipitch"]);
  assert.equal(tours[3].steps[0], "recruiter");
  const slugs = buildings.map((b) => b.slug);
  assert.equal(slugs.length, 13);
  assert.deepEqual(tours.flatMap((t) => t.steps).filter((s) => slugs.includes(s)).sort(), slugs.sort());
  assert.equal(new Set(tours.map((t) => t.id)).size, tours.length);
  for (const route of tours) {
    assert.equal(new Set(route.steps).size, route.steps.length);
    assert.ok(route.description && !route.description.includes("→"));
    for (const id of route.steps) {
      assert.ok(directions[id], id);
      assert.notEqual(stopTitle(id), id);
    }
  }
});

test("old indices and display names migrate by destination, never by the new position", () => {
  const v2 = (tour: number, stop: number) =>
    decode(JSON.stringify({ tour, stop, status: "exploring" }), true).state;
  assert.equal(v2(0, 5).stop, 6); // Contact moved past Achievements.
  assert.equal(v2(3, 3).stop, 2);
  assert.equal(v2(5, 3).stop, 2);
  for (const [tour, stop] of [[0, 6], [1, 2], [2, 2], [3, 1], [4, 2], [5, 1]])
    assert.deepEqual(v2(tour, stop), fresh.state);

  const f = fixture();
  f.store.delete(key);
  f.store.set("asv-tour-v3", JSON.stringify({
    version: 3,
    completed: ["Island tour", "AI & automation", "Unknown"],
    bookmark: { route: "Recruiter overview", destination: "contact", status: "exploring" },
  }));
  f.visit("contact");
  f.reload();
  assert.deepEqual(f.state(), { tour: 3, stop: 2, status: "exploring", resume: "exploring" });
  assert.deepEqual(f.snapshot().completed, [0, 1]);
  const saved = JSON.parse(f.store.get(key)!);
  assert.deepEqual(saved.completed, ["explore", "ai"]);
  assert.equal(saved.bookmark.route, "recruiter");
  assert.equal(saved.bookmark.destination, "contact");
  f.actions.exit();
  f.reload();
  assert.equal(f.state().status, "inactive");
  f.done();
});

test("retired bookmarks leave replay history intact without opening another building", () => {
  for (const [version, route] of [[3, "AI & automation"], [4, "ai"]]) {
    const saved = decode(JSON.stringify({
      version, completed: [route],
      bookmark: { route, destination: "tidewell", status: "paused", resume: "exploring" },
    }));
    assert.deepEqual(saved, { state: fresh.state, completed: [1] });
  }
});

test("starting from the assistant waits for dismissal and restores the OmniPitch deep link", () => {
  const f = fixture();
  f.dialog(true);
  f.actions.start(1);
  f.advance(5);
  assert.equal(f.state().status, "paused");
  assert.deepEqual(f.entered, []);
  f.dialog(false);
  f.advance(5);
  f.actions.next();
  f.advance(5);
  assert.deepEqual(f.entered, ["automation", "omnipitch"]);
  f.location.hash = "";
  f.location.search = "?place=omnipitch";
  f.reload();
  assert.deepEqual(f.state(), { tour: 1, stop: 1, status: "exploring", resume: "exploring" });
  f.done();
});

test("recruiter, previous, jump and achievement aliases survive the right refresh", () => {
  const f = fixture();
  f.reduced();
  f.actions.start(3);
  assert.equal(f.location.hash, "#recruiter");
  f.reload();
  assert.equal(f.state().status, "exploring");
  f.actions.next();
  assert.equal(f.location.hash, "#testimonials");
  f.actions.prev();
  assert.equal(f.location.hash, "#recruiter");
  f.actions.start(0);
  f.actions.goto(5);
  for (const page of ["honors", "achievements", "certifications"]) {
    f.visit(page);
    f.reload();
    assert.equal(f.state().status, "exploring");
    assert.equal(f.state().stop, 5);
  }
  f.visit("education");
  assert.equal(f.state().status, "inactive");
  f.done();
});
