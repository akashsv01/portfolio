"use client";
import { useEffect, useRef, useState } from "react";
import { height, width } from "@/lib/world";
type Camera = { x: number; y: number; z: number };
type Point = { x: number; y: number };
const limit = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));
const origin = { x: width / 2, y: height / 2, z: 1 };
export function useCamera(panelOpen: boolean) {
  const frame = useRef<HTMLDivElement>(null);
  const [viewport, size] = useState({ w: 0, h: 0 });
  const [camera, set] = useState<Camera>(origin);
  const [moving, move] = useState(false);
  const pointers = useRef(new Map<number, Point>());
  const dragged = useRef(false);
  const { w, h } = viewport;
  const phone = w <= 900 || (w < 1150 && (h <= 370 || h > w * 0.75));
  const base = Math.max(0.01, (w / width) * (phone ? 1.31 : 0.94));
  const scale = base * camera.z;
  const sy = Math.max(
    0.01,
    (h / height) * (phone ? 1 : 0.9),
    phone && panelOpen ? base * 0.94 : 0,
  );
  const scaleY = sy * camera.z;
  const cy = h / 2;
  const home = { x: width - (w * 0.5) / base, y: height - cy / sy, z: 1 };
  function constrain(c: Camera) {
    const z = limit(c.z, 1, 1.78);
    const dx = (w * 0.5) / (z * base),
      dy = cy / (z * sy);
    return {
      x: limit(
        c.x,
        dx,
        width -
          dx +
          (panelOpen && !phone ? Math.min(500, w * 0.46) / (z * base) : 0),
      ),
      y: limit(c.y, dy, height - dy),
      z,
    };
  }
  function fly(x = home.x, y = home.y, z = 1, panel = false) {
    const offset = panel ? (phone ? 0 : Math.min(500, w * 0.46) * 0.5) : 0;
    if (z === 1) set(origin);
    else set(constrain({ x: x + offset / (base * z), y, z }));
  }
  function zoom(factor: number, point?: Point) {
    set((prev) => {
      const c = prev.z === 1 ? home : prev;
      const z = limit(c.z * factor, 1, 1.78),
        k = (1 / c.z - 1 / z) / base;
      return constrain({
        x: c.x + (point ? point.x - w / 2 : 0) * k,
        y: c.y + ((point ? point.y - cy : 0) * k * base) / sy,
        z,
      });
    });
  }
  useEffect(() => {
    const el = frame.current!;
    const ro = new ResizeObserver(
      ([
        {
          contentRect: { width: w, height: h },
        },
      ]) => {
        size((old) => (old.w === w && old.h === h ? old : { w, h }));
      },
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const end = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (!pointers.current.size) move(false);
  };
  const controls = {
    onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
      if (!pointers.current.size) dragged.current = false;
      if (e.button !== 0 || camera.z === 1) return;
      pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    },
    onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
      const points = pointers.current,
        old = points.get(e.pointerId);
      if (!old) return;
      const dx = e.clientX - old.x,
        dy = e.clientY - old.y;
      if (!dragged.current && Math.hypot(dx, dy) < 5) return;
      dragged.current = true;
      move(true);
      e.currentTarget.setPointerCapture(e.pointerId);
      const other = Array.from(points.values()).find((p) => p !== old);
      if (other) {
        const dist = (x: number, y: number) =>
          Math.max(10, Math.hypot(other.x - x, other.y - y));
        const rect = e.currentTarget.getBoundingClientRect();
        zoom(dist(e.clientX, e.clientY) / dist(old.x, old.y), {
          x: (e.clientX + other.x) / 2 - rect.left,
          y: (e.clientY + other.y) / 2 - rect.top,
        });
      } else
        set((c) =>
          constrain({ ...c, x: c.x - dx / scale, y: c.y - dy / scaleY }),
        );
      points.set(e.pointerId, { x: e.clientX, y: e.clientY });
    },
    onPointerUp: end,
    onPointerCancel: end,
    onPointerLeave: end,
    onClickCapture(e: React.MouseEvent) {
      if (dragged.current && e.detail) {
        e.preventDefault();
        e.stopPropagation();
        dragged.current = false;
      }
    },
    onKeyDown(e: React.KeyboardEvent) {
      const shifts: Record<string, number[]> = {
        ArrowUp: [0, -1],
        ArrowDown: [0, 1],
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
      };
      const shift = shifts[e.key];
      if (e.ctrlKey || e.metaKey) return;
      if (shift && camera.z > 1) {
        e.preventDefault();
        set((c) =>
          constrain({
            ...c,
            x: c.x + (shift[0] * 110) / scale,
            y: c.y + (shift[1] * 110) / scaleY,
          }),
        );
      }
      if (!panelOpen && ["+", "=", "-"].includes(e.key))
        zoom(e.key === "-" ? 0.8 : 1.25);
      if (e.key === "Home") {
        e.preventDefault();
        if (panelOpen) location.hash = "home";
        else fly();
      }
    },
  };
  return {
    frame,
    controls,
    moving,
    w,
    h,
    scale,
    scaleY,
    phone,
    camera: camera.z === 1 ? home : camera,
    cy,
    fly,
    zoom,
  };
}
