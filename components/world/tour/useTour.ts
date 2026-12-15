"use client";
import { useCallback, useEffect, useReducer, useRef } from "react";
import { tours, project } from "@/lib/world";
import { islandNodes, islandRoute, nearestIslandNode } from "@/lib/islandNav";
import {
  CITY_GATE,
  cityDoor,
  cityRoute,
  tileCenter,
  toTile,
  type City,
} from "@/lib/projectCity";
import { useLatest } from "../engine/useLatest";
import { guide, walk, placeGuide, stopGuide, gesture, onGuide, type SceneId, type Pt } from "../engine/walker";

export type TourStatus =
  | "inactive"
  | "intro"
  | "travelling"
  | "arriving"
  | "exploring"
  | "paused"
  | "completed";
type State = { status: TourStatus; tour: number; stop: number; resume: TourStatus };
type Action =
  | { t: "intro" }
  | { t: "depart"; tour: number; stop: number }
  | { t: "arrive" }
  | { t: "explore" }
  | { t: "pause" }
  | { t: "resume" }
  | { t: "complete" }
  | { t: "restore"; tour: number; stop: number }
  | { t: "exit" };
function reducer(s: State, a: Action): State {
  switch (a.t) {
    case "intro":
      return { ...s, status: "intro" };
    case "depart":
      return { status: "travelling", tour: a.tour, stop: a.stop, resume: "travelling" };
    case "arrive":
      return s.status === "travelling" ? { ...s, status: "arriving" } : s;
    case "explore":
      return s.status === "arriving" || s.status === "travelling" ? { ...s, status: "exploring" } : s;
    case "pause":
      return s.status === "travelling" || s.status === "arriving"
        ? { ...s, resume: s.status, status: "paused" }
        : s;
    case "resume":
      return s.status === "paused" ? { ...s, status: s.resume } : s;
    case "complete":
      return { ...s, status: "completed" };
    case "restore":
      return { status: "exploring", tour: a.tour, stop: a.stop, resume: "travelling" };
    case "exit":
      return { status: "inactive", tour: -1, stop: 0, resume: "travelling" };
  }
}
const TOUR_KEY = "asv-tour-v2";
export const ISLAND_SPEED = 70;
export const CITY_SPEED = 135;
type Target = { scene: SceneId; island?: string; tile?: [number, number] };
/** Where the guide stands for a stop. */
export function targetOf(city: City, id: string): Target {
  if (project(id)) return { scene: "city", tile: cityDoor(city, id) };
  if (id === "recruiter" || id === "tours" || id === "home") return { scene: "island", island: "about" };
  if (id === "certifications") return { scene: "island", island: "honors" };
  if (id === "testimonials") return { scene: "island", island: "experience" };
  if (islandNodes[id]) return { scene: "island", island: id };
  return { scene: "island", island: "arrival" };
}
type Leg = { scene: SceneId; route: Pt[]; speed: number; place?: { scene: SceneId; at: Pt } };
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
    route: cityRoute(city, from, to).map(([i, j]) => tileCenter(i + 0.5, j + 0.5)),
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
      legs.push({ ...cityLeg(CITY_GATE, target.tile!), place: { scene: "city", at: gate } });
    }
  } else {
    if (target.scene === "city") legs.push(cityLeg(cityTile(), target.tile!));
    else {
      legs.push(cityLeg(cityTile(), CITY_GATE));
      const [x, y] = islandNodes.projects;
      legs.push({ ...islandLeg("projects", target.island!), place: { scene: "island", at: { x, y } } });
    }
  }
  return legs;
}

type Deps = {
  city: City;
  /** Show a scene without opening an interior. */
  showScene: (scene: SceneId) => void;
  /** Open the destination for a stop (sets the URL). */
  enter: (id: string) => void;
  /** Camera follow for the scene the guide is in. */
  follow: (scene: SceneId, on: boolean) => void;
};
export function useTour({ city, showScene, enter, follow }: Deps) {
  const [state, dispatch] = useReducer(reducer, {
    status: "inactive",
    tour: -1,
    stop: 0,
    resume: "travelling",
  });
  const legs = useRef<Leg[]>([]);
  const timer = useRef(0);
  const st = useLatest(state);
  const deps = useLatest({ showScene, enter, follow });

  // Survive a round trip to a case study page: save, and restore on load.
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(TOUR_KEY);
      if (!raw) return;
      const { tour, stop, status } = JSON.parse(raw) as { tour: number; stop: number; status: TourStatus };
      const steps = tours[tour]?.steps;
      if (!steps || stop < 0 || stop >= steps.length || status === "inactive" || status === "completed") return;
      const t = targetOf(city, steps[stop]);
      const at = t.scene === "island" ? { x: islandNodes[t.island!][0], y: islandNodes[t.island!][1] } : tileCenter(t.tile![0] + 0.5, t.tile![1] + 0.5);
      placeGuide(t.scene, at, "sw");
      dispatch({ t: "restore", tour, stop });
    } catch {}
  }, [city]);
  useEffect(() => {
    try {
      if (state.status === "inactive") sessionStorage.removeItem(TOUR_KEY);
      else sessionStorage.setItem(TOUR_KEY, JSON.stringify({ tour: state.tour, stop: state.stop, status: state.status }));
    } catch {}
  }, [state.status, state.tour, state.stop]);

  const runLeg = useCallback(() => {
    const leg = legs.current.shift();
    if (!leg) return false;
    if (leg.place) {
      placeGuide(leg.place.scene, leg.place.at, "se");
      deps.current.showScene(leg.place.scene);
    }
    deps.current.follow(leg.scene, true);
    walk(leg.route, leg.speed);
    return true;
  }, [deps]);

  const depart = useCallback(
    (tour: number, stop: number) => {
      const steps = tours[tour]?.steps;
      if (!steps || stop < 0 || stop >= steps.length) return;
      window.clearTimeout(timer.current);
      guide.hold = false;
      guide.visible = true;
      const id = steps[stop];
      const target = targetOf(city, id);
      // Leave any open interior but stay in the guide's scene.
      deps.current.showScene(guide.scene);
      legs.current = plan(city, target);
      dispatch({ t: "depart", tour, stop });
      if (!runLeg()) dispatch({ t: "arrive" });
    },
    [city, runLeg, deps],
  );

  useEffect(
    () =>
      onGuide((e) => {
        if (e !== "arrive") return;
        const s = st.current;
        if (s.status !== "travelling" && s.status !== "paused") return;
        if (runLeg()) return;
        dispatch({ t: "arrive" });
      }),
    [runLeg, st],
  );

  // Arriving: turn to the door, point, then enter.
  useEffect(() => {
    if (state.status !== "arriving") return;
    gesture("point", 1100);
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    timer.current = window.setTimeout(
      () => {
        if (st.current.status !== "arriving") return;
        const id = tours[st.current.tour].steps[st.current.stop];
        deps.current.follow(guide.scene, false);
        deps.current.enter(id);
        dispatch({ t: "explore" });
      },
      reduce ? 150 : 1100,
    );
    return () => window.clearTimeout(timer.current);
  }, [state.status, st, deps]);

  const api = {
    state,
    steps: state.tour >= 0 ? tours[state.tour].steps : [],
    start: (tour: number) => depart(tour, 0),
    next: () => {
      const n = st.current.stop + 1;
      if (n >= tours[st.current.tour].steps.length) {
        dispatch({ t: "complete" });
        gesture("wave", 2400);
        deps.current.follow(guide.scene, false);
      } else depart(st.current.tour, n);
    },
    prev: () => depart(st.current.tour, Math.max(0, st.current.stop - 1)),
    goto: (n: number) => depart(st.current.tour, n),
    pause: () => {
      guide.hold = true;
      dispatch({ t: "pause" });
    },
    resume: () => {
      guide.hold = false;
      dispatch({ t: "resume" });
    },
    /** Skip walking: finish the remaining route immediately with a short fade. */
    skip: () => {
      if (st.current.status !== "travelling" && st.current.status !== "paused") return;
      guide.hold = false;
      // Jump through every remaining leg.
      let last: Leg | undefined;
      while (legs.current.length) last = legs.current.shift();
      const end = last ?? { scene: guide.scene, route: guide.route, speed: 0 };
      const p = end.route[end.route.length - 1] ?? { x: guide.x, y: guide.y };
      if (end.scene !== guide.scene) deps.current.showScene(end.scene);
      placeGuide(end.scene, p, guide.facing);
      dispatch({ t: "resume" });
      dispatch({ t: "arrive" });
    },
    exit: () => {
      window.clearTimeout(timer.current);
      legs.current = [];
      guide.hold = false;
      stopGuide();
      deps.current.follow(guide.scene, false);
      dispatch({ t: "exit" });
    },
    intro: () => dispatch({ t: "intro" }),
  };
  return api;
}
export type Tour = ReturnType<typeof useTour>;
