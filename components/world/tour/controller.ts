import { stopAt, tours } from "@/lib/world";
import type { City } from "@/lib/projectCity";
import {
  gesture,
  guide,
  onGuide,
  placeGuide,
  stopGuide,
  walk,
  type SceneId,
} from "../engine/walker";
import { entrance, plan, stage, targetOf, type Leg } from "./journey";
import {
  empty,
  fresh,
  loadProgress,
  saveProgress,
  validStop,
  type Progress,
  type State,
} from "./progress";

export type Deps = {
  city: City;
  showScene: (scene: SceneId) => void;
  enter: (id: string) => void;
  follow: (scene: SceneId, on: boolean) => void;
};

const currentPlace = () =>
  location.hash.slice(1) ||
  new URLSearchParams(location.search).get("place") ||
  "home";
const overview = (scene: SceneId) => (scene === "city" ? "projects" : "home");
const destination = (s: State) => tours[s.tour]?.steps[s.stop];
function matches(s: State, place: string) {
  return stopAt(s.tour, place) === s.stop;
}

/**
 * The walker can signal arrival synchronously. Update the tour before
 * starting it, so playback never depends on a React commit or stale closure.
 */
export function createTour(city: City, deps: () => Omit<Deps, "city">) {
  let snapshot = { ...fresh, covered: false };
  const listeners = new Set<() => void>();
  let approach: Leg | undefined;
  let timer: number | undefined;
  let interrupted = false;
  let restored = false;
  let returning = false;
  const publish = (
    state: State,
    covered = false,
    completed = snapshot.completed,
  ) => {
    snapshot = { state, covered, completed };
    if (state.status !== "intro") saveProgress(snapshot);
    listeners.forEach((notify) => notify());
  };
  const cancel = () => {
    window.clearTimeout(timer);
    approach = undefined;
    guide.hold = false;
    restored = interrupted = false;
    stopGuide();
  };
  function placeAtStop(s: State) {
    const { scene, at } = entrance(city, destination(s));
    placeGuide(scene, at);
  }
  function enter() {
    const s = snapshot.state;
    cancel();
    placeAtStop(s);
    deps().follow(guide.scene, false);
    publish({ ...s, status: "exploring", resume: "exploring" });
    deps().enter(destination(s));
  }
  function arrive() {
    const s = snapshot.state;
    publish({ ...s, status: "arriving", resume: "arriving" });
    gesture("point", 500);
    timer = window.setTimeout(enter, 480);
  }
  function begin(leg: Leg) {
    deps().follow(leg.scene, true);
    walk(leg.route, leg.speed);
  }
  function finishWalk() {
    if (snapshot.state.status !== "travelling") return;
    if (!approach) return arrive();
    // Fade the map under the persistent dialogue. Move only while covered.
    publish(snapshot.state, true);
    timer = window.setTimeout(() => {
      const leg = approach!;
      approach = undefined;
      placeGuide(leg.scene, leg.place!.at, guide.facing);
      if (leg.scene !== snapshotScene) deps().showScene(leg.scene);
      deps().follow(leg.scene, true);
      timer = window.setTimeout(() => {
        publish(snapshot.state);
        begin(leg);
      }, 100);
    }, 190);
    const snapshotScene = guide.scene;
  }
  function depart(tour: number, stop: number) {
    if (!validStop(tour, stop)) return;
    cancel();
    returning = false;
    guide.visible = true;
    const s: State = { tour, stop, status: "travelling", resume: "travelling" };
    publish(s);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return enter();
    const route = plan(city, targetOf(city, destination(s)));
    if (route.some((leg) => !leg.route.length)) return enter();
    const [first, last] = stage(route, guide);
    approach = last;
    deps().showScene(guide.scene);
    begin(first);
    // The assistant can start a route while its dialog is still closing.
    visibility();
  }
  function pause() {
    const s = snapshot.state;
    if (
      s.status !== "travelling" &&
      s.status !== "arriving" &&
      s.status !== "exploring"
    )
      return;
    window.clearTimeout(timer);
    guide.hold = true;
    // If the map was covered before the cut, repeat the fade on resume.
    // After the cut, replan only the remaining approach.
    restored = snapshot.covered && !approach;
    publish({ ...s, status: "paused", resume: s.status });
  }
  function resume() {
    const s = snapshot.state;
    if (s.status !== "paused" && s.status !== "inactive") return;
    if (!validStop(s.tour, s.stop)) return;
    guide.hold = false;
    if (s.resume === "exploring") {
      if (s.status === "inactive" || !matches(s, currentPlace())) enter();
      else publish({ ...s, status: "exploring" });
    } else if (s.resume === "arriving") {
      if (s.status === "inactive") enter();
      else arrive();
    } else if (s.status === "inactive" || restored) {
      depart(s.tour, s.stop);
    } else {
      publish({ ...s, status: "travelling" });
      if (!guide.moving) finishWalk();
    }
  }
  function exit() {
    const s = snapshot.state;
    cancel();
    returning = false;
    deps().follow(guide.scene, false);
    publish(
      s.status === "completed" || s.status === "intro"
        ? empty
        : { ...s, status: "inactive" },
    );
  }
  function next() {
    const s = snapshot.state;
    if (s.status !== "exploring") return;
    if (validStop(s.tour, s.stop + 1)) return depart(s.tour, s.stop + 1);
    const completed = Array.from(new Set([...snapshot.completed, s.tour]));
    publish({ ...s, status: "completed" }, false, completed);
    gesture("wave", 2400);
    deps().follow(guide.scene, false);
  }
  function restore(progress: Progress) {
    const s = progress.state;
    const page = currentPlace();
    if (s.status === "inactive") return publish(s, false, progress.completed);
    if (
      matches(s, page) &&
      (s.status === "completed" || s.resume === "exploring")
    ) {
      placeAtStop(s);
      publish(s, false, progress.completed);
    } else if (
      s.resume !== "exploring" &&
      s.status !== "completed" &&
      (page === "home" || page === "projects")
    ) {
      // A refresh has no in-flight animation. Resume from a known path node,
      // never claim the visitor has already seen the upcoming stop.
      const scene = page === "projects" ? "city" : "island";
      const last = tours[s.tour].steps[s.stop - 1] ?? "arrival";
      const start = entrance(
        city,
        s.resume === "arriving" ? destination(s) : last,
      );
      const point =
        start.scene === scene
          ? start
          : entrance(city, scene === "city" ? "projects" : "arrival");
      placeGuide(scene, point.at);
      restored = true;
      publish({ ...s, status: "paused" }, false, progress.completed);
      deps().follow(scene, true);
    } else {
      returning = s.status !== "completed";
      publish(
        returning ? { ...s, status: "inactive" } : empty,
        false,
        progress.completed,
      );
    }
  }
  function navigate() {
    const s = snapshot.state;
    const page = currentPlace();
    if (s.status === "inactive") {
      if (returning && s.resume === "exploring" && matches(s, page)) {
        returning = false;
        placeAtStop(s);
        publish({ ...s, status: "exploring" });
      }
      return;
    }
    if (
      s.resume === "exploring"
        ? matches(s, page)
        : page === overview(guide.scene)
    )
      return;
    // A visitor navigated away. Stop pending callbacks from overriding the URL.
    exit();
    returning = s.status !== "completed";
  }
  function visibility() {
    if (document.hidden || document.querySelector("dialog[open]")) {
      if (
        snapshot.state.status === "travelling" ||
        snapshot.state.status === "arriving"
      ) {
        pause();
        interrupted = true;
      }
    } else if (interrupted) {
      interrupted = false;
      resume();
    }
  }
  function connect() {
    const unsubscribe = onGuide((e) => {
      if (e === "arrive") finishWalk();
    });
    restore(loadProgress());
    const dialogs = new MutationObserver(visibility);
    dialogs.observe(document.body, {
      subtree: true,
      attributes: true,
      attributeFilter: ["open"],
    });
    window.addEventListener("hashchange", navigate);
    window.addEventListener("popstate", navigate);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      unsubscribe();
      dialogs.disconnect();
      window.removeEventListener("hashchange", navigate);
      window.removeEventListener("popstate", navigate);
      document.removeEventListener("visibilitychange", visibility);
      if (snapshot.state.status !== "inactive") cancel();
    };
  }
  return {
    connect,
    subscribe: (notify: () => void) => {
      listeners.add(notify);
      return () => {
        listeners.delete(notify);
      };
    },
    getSnapshot: () => snapshot,
    actions: {
      start: (tour: number) => depart(tour, 0),
      next,
      pause,
      resume,
      exit,
      restart: () => depart(snapshot.state.tour, 0),
      prev: () =>
        depart(snapshot.state.tour, Math.max(0, snapshot.state.stop - 1)),
      goto: (stop: number) => depart(snapshot.state.tour, stop),
      skip: () => {
        if (
          ["travelling", "arriving", "paused"].includes(snapshot.state.status)
        )
          enter();
      },
      intro: () => publish({ ...empty, status: "intro" }),
    },
  };
}
