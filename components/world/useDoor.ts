"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { City } from "@/lib/projectCity";
import {
  guide,
  gesture,
  placeGuide,
  stopGuide,
  walk,
  type SceneId,
} from "./engine/walker";
import { entrance, plan, targetOf } from "./tour/journey";
import type { WorldCamera } from "./engine/camera";
import { places, project } from "@/lib/world";

/** Architectural cut from a live, in-place approach. No separate building overlay.
 * The editor crops a long path at its last segment, under the closing shutter. */
export function useDoor(
  city: City,
  scene: SceneId,
  cam: WorldCamera,
  go: (id: string) => void,
) {
  const [target, setTarget] = useState("");
  const tasks = useRef<number[]>([]);
  const restore = useRef<(() => void) | null>(null);
  const cancel = useCallback(() => {
    if (tasks.current.length) {
      restore.current?.();
      restore.current = null;
      stopGuide();
      guide.alpha = 1;
      tasks.current.forEach((id) => window.clearTimeout(id));
      tasks.current = [];
    }
    setTarget("");
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") cancel();
    };
    window.addEventListener("hashchange", cancel);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("hashchange", cancel);
      window.removeEventListener("keydown", key);
      tasks.current.forEach((id) => window.clearTimeout(id));
    };
  }, [cancel]);
  const finish = (id: string) => {
    cancel();
    const end = entrance(city, id);
    placeGuide(end.scene, end.at);
    go(id);
  };
  function open(id: string) {
    cancel();
    if (
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !cam.metrics
    ) {
      finish(id);
      return;
    }
    const at = entrance(city, id),
      b = city.buildings.find((x) => x.slug === id);
    if (scene !== at.scene) {
      go(id);
      return;
    }
    const site = places.find((p) => p.id === id);
    const leg = plan(city, targetOf(city, id)).at(-1);
    if (!leg?.route.length) {
      finish(id);
      return;
    }
    const delay = (f: () => void, ms: number) =>
      tasks.current.push(window.setTimeout(f, ms));
    const door = at.at;
    const { x, y, z: zoom } = cam.getView();
    // Unwind the approach while the interior covers the map. Browser Back,
    // Escape and a return from a separate case study then share the same frame.
    restore.current = () => cam.focus(x, y, zoom);
    setTarget(id);
    cam.focus(
      b?.x ?? site?.x ?? door.x,
      b ? b.y - b.span * 0.37 : (door.y + (site?.y ?? door.y)) / 2,
      Math.max(zoom, b ? 2.25 : 1.77),
    );
    const prev = leg.route.at(-2) ?? door;
    const d = Math.hypot(prev.x - door.x, prev.y - door.y);
    const u = Math.min(1, (leg.speed * 0.46) / (d || 1));
    const start = {
      x: door.x + (prev.x - door.x) * u,
      y: door.y + (prev.y - door.y) * u,
    };
    guide.alpha = 0;
    delay(() => {
      placeGuide(scene, start);
      if (d > 0) walk([start, door], leg.speed);
    }, 205);
    delay(() => gesture("point", 360), 878);
    delay(() => finish(id), 1110);
  }
  return {
    open,
    cancel,
    target,
    skip: () => finish(target),
    title: project(target)?.name ?? places.find((p) => p.id === target)?.site,
  };
}
