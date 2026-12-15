"use client";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

/**
 * One camera for every scene. World units are the scene's own coordinate
 * space (1200 × 675 for the island, isometric pixels for Project City).
 *
 * Separation of concerns (design pack §6):
 * - `target` is where the camera wants to be, `view` is where it is now.
 *   A critically damped spring moves view → target every frame.
 * - Manual input (drag, wheel, pinch, keys) writes the target directly and
 *   suspends follow mode. It never depends on panels or tour state.
 * - Follow mode reads a world point every frame (the guide) and keeps it in
 *   a central dead zone.
 * Rendering is applied straight to the DOM through `bind` so a moving camera
 * does not re-render React every frame.
 */
export type View = { x: number; y: number; z: number };
export type Fit = (w: number, h: number) => {
  /** CSS px per world unit at z = 1 */
  s: number;
  /** Rest view */
  home: View;
  minZ: number;
  maxZ: number;
};
type Options = {
  width: number;
  height: number;
  fit: Fit;
  /** Extra world margin the camera may reveal past the art edges, in CSS px. */
  slack?: number;
  /** Restore a saved view instead of the rest view on first layout. */
  initial?: () => View | null;
};
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export function useWorldCamera({ width, height, fit, slack = 0, initial }: Options) {
  const initialRef = useRef(initial);
  const frame = useRef<HTMLDivElement | null>(null);
  const [frameEl, setFrameEl] = useState<HTMLDivElement | null>(null);
  const layer = useRef<HTMLElement | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [snap, setSnap] = useState<View & { moving: boolean }>({
    x: width / 2,
    y: height / 2,
    z: 1,
    moving: false,
  });
  const [following, setFollowing] = useState(false);
  const metrics = useMemo(
    () => (size.w ? fit(size.w, size.h) : null),
    [size.w, size.h, fit],
  );
  const m = useRef(metrics);
  useLayoutEffect(() => {
    m.current = metrics;
  }, [metrics]);
  const view = useRef<View>({ x: width / 2, y: height / 2, z: 1 });
  const target = useRef<View>({ x: width / 2, y: height / 2, z: 1 });
  const velocity = useRef({ x: 0, y: 0 });
  const followGet = useRef<null | (() => { x: number; y: number } | null)>(
    null,
  );
  const followOn = useRef(false);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const dragged = useRef(false);
  const lastMove = useRef({ t: 0, x: 0, y: 0 });
  const raf = useRef(0);
  const settledAt = useRef(0);
  const reduce = useRef(false);
  const homed = useRef(false);

  /** Keep a view inside the art plus slack. */
  const bound = useCallback(
    (v: View, soft = 0): View => {
      const k = m.current;
      if (!k) return v;
      const z = clamp(v.z, k.minZ, k.maxZ);
      const sz = k.s * z;
      const halfW = size.w / 2 / sz,
        halfH = size.h / 2 / sz;
      const pad = (slack + soft) / sz;
      const loX = halfW - pad,
        hiX = width - halfW + pad;
      const loY = halfH - pad,
        hiY = height - halfH + pad;
      return {
        x: loX > hiX ? width / 2 : clamp(v.x, loX, hiX),
        y: loY > hiY ? height / 2 : clamp(v.y, loY, hiY),
        z,
      };
    },
    [size.w, size.h, width, height, slack],
  );

  const apply = useCallback(() => {
    const el = layer.current,
      k = m.current;
    if (!el || !k) return;
    const { x, y, z } = view.current;
    const sz = k.s * z;
    el.style.transform =
      "translate3d(" +
      (size.w / 2 - x * sz).toFixed(2) +
      "px," +
      (size.h / 2 - y * sz).toFixed(2) +
      "px,0) scale(" +
      z.toFixed(4) +
      ")";
    el.style.setProperty("--z", z.toFixed(4));
  }, [size.w, size.h]);

  const tickRef = useRef<() => void>(() => {});
  const tick = useCallback(() => {
    raf.current = 0;
    const v = view.current,
      t = target.current,
      k = m.current;
    if (!k) return;
    // Follow mode: keep the guide inside the central 40 % dead zone.
    if (followOn.current && followGet.current && !pointers.current.size) {
      const p = followGet.current();
      if (p) {
        const sz = k.s * t.z;
        const dzx = (size.w * 0.2) / sz,
          dzy = (size.h * 0.2) / sz;
        const nx = clamp(t.x, p.x - dzx, p.x + dzx);
        const ny = clamp(t.y, p.y - dzy, p.y + dzy);
        target.current = bound({ x: nx, y: ny, z: t.z });
      }
    }
    // Inertia after a drag release.
    const vel = velocity.current;
    if (Math.abs(vel.x) + Math.abs(vel.y) > 0.01) {
      target.current = bound({
        ...target.current,
        x: target.current.x + vel.x * 16,
        y: target.current.y + vel.y * 16,
      });
      const decay = Math.exp(-16 / 280);
      vel.x *= decay;
      vel.y *= decay;
    } else {
      vel.x = vel.y = 0;
    }
    const tt = target.current;
    const a = reduce.current ? 1 : 0.16;
    const dx = tt.x - v.x,
      dy = tt.y - v.y,
      dz = tt.z - v.z;
    const done =
      Math.abs(dx) < 0.05 && Math.abs(dy) < 0.05 && Math.abs(dz) < 0.0005;
    view.current = done
      ? { ...tt }
      : { x: v.x + dx * a, y: v.y + dy * a, z: v.z + dz * a };
    apply();
    const busy =
      !done ||
      followOn.current ||
      pointers.current.size > 0 ||
      Math.abs(vel.x) + Math.abs(vel.y) > 0.01;
    const now = performance.now();
    if (now - settledAt.current > 120 || !busy) {
      settledAt.current = now;
      setSnap({ ...view.current, moving: busy });
    }
    if (busy) raf.current = requestAnimationFrame(() => tickRef.current());
  }, [apply, bound, size.w, size.h]);
  useLayoutEffect(() => {
    tickRef.current = tick;
  }, [tick]);

  const wake = useCallback(() => {
    if (!raf.current) raf.current = requestAnimationFrame(() => tickRef.current());
  }, []);

  const manual = useCallback(() => {
    if (followOn.current) {
      followOn.current = false;
      setFollowing(false);
    }
  }, []);

  /** Smoothly move to a world point. */
  const focus = useCallback(
    (x: number, y: number, z?: number) => {
      velocity.current = { x: 0, y: 0 };
      target.current = bound({ x, y, z: z ?? target.current.z });
      wake();
    },
    [bound, wake],
  );
  const reset = useCallback(() => {
    const k = m.current;
    if (!k) return;
    manual();
    velocity.current = { x: 0, y: 0 };
    target.current = bound(k.home);
    wake();
  }, [bound, manual, wake]);
  const zoomAt = useCallback(
    (factor: number, sx?: number, sy?: number) => {
      const k = m.current;
      if (!k) return;
      const t = target.current;
      const z = clamp(t.z * factor, k.minZ, k.maxZ);
      // Keep the world point under the pointer fixed.
      const px = sx ?? size.w / 2,
        py = sy ?? size.h / 2;
      const wx = t.x + (px - size.w / 2) / (k.s * t.z);
      const wy = t.y + (py - size.h / 2) / (k.s * t.z);
      target.current = bound({
        x: wx - (px - size.w / 2) / (k.s * z),
        y: wy - (py - size.h / 2) / (k.s * z),
        z,
      });
      wake();
    },
    [bound, size.w, size.h, wake],
  );
  const panBy = useCallback(
    (dxPx: number, dyPx: number) => {
      const k = m.current;
      if (!k) return;
      const t = target.current;
      target.current = bound({
        ...t,
        x: t.x + dxPx / (k.s * t.z),
        y: t.y + dyPx / (k.s * t.z),
      });
      wake();
    },
    [bound, wake],
  );
  const follow = useCallback(
    (get: null | (() => { x: number; y: number } | null)) => {
      followGet.current = get;
      followOn.current = !!get;
      setFollowing(!!get);
      wake();
    },
    [wake],
  );
  const resumeFollow = useCallback(() => {
    if (!followGet.current) return;
    followOn.current = true;
    setFollowing(true);
    const p = followGet.current();
    if (p) focus(p.x, p.y);
    wake();
  }, [focus, wake]);

  /** Convert a client point to world coordinates (for canvas hit-testing). */
  const toWorld = useCallback(
    (cx: number, cy: number) => {
      const el = frame.current,
        k = m.current;
      if (!el || !k) return null;
      const r = el.getBoundingClientRect();
      const v = view.current;
      return {
        x: v.x + (cx - r.left - size.w / 2) / (k.s * v.z),
        y: v.y + (cy - r.top - size.h / 2) / (k.s * v.z),
      };
    },
    [size.w, size.h],
  );

  useEffect(() => {
    const el = frameEl;
    if (!el) return;
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    reduce.current = mq.matches;
    const onMq = () => (reduce.current = mq.matches);
    mq.addEventListener("change", onMq);
    const ro = new ResizeObserver(([e]) => {
      const { width: w, height: h } = e.contentRect;
      setSize((o) => (o.w === w && o.h === h ? o : { w, h }));
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
      mq.removeEventListener("change", onMq);
    };
  }, [frameEl]);

  // First layout and resizes: settle on home once, then keep the current
  // view inside the new bounds instead of resetting it.
  useEffect(() => {
    if (!metrics) return;
    if (!homed.current) {
      homed.current = true;
      view.current = bound(initialRef.current?.() ?? metrics.home);
      target.current = { ...view.current };
    } else {
      target.current = bound(target.current);
      view.current = bound(view.current);
    }
    apply();
    setSnap({ ...view.current, moving: false });
  }, [metrics, bound, apply]);

  // Wheel must be non-passive to zoom instead of scrolling the page. Only
  // zoom when the pointer is over the map; with ctrl it is a pinch gesture.
  useEffect(() => {
    const el = frameEl;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      const k = m.current;
      if (!k || el.dataset.wheel === "off") return;
      e.preventDefault();
      manual();
      const r = el.getBoundingClientRect();
      if (e.ctrlKey || Math.abs(e.deltaY) >= Math.abs(e.deltaX)) {
        const f = Math.exp(-e.deltaY * (e.ctrlKey ? 0.012 : 0.0016));
        zoomAt(f, e.clientX - r.left, e.clientY - r.top);
      } else panBy(e.deltaX, 0);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomAt, panBy, manual, frameEl]);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const end = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (!pointers.current.size && dragged.current && !reduce.current) {
      const k = m.current;
      const dt = performance.now() - lastMove.current.t;
      if (k && dt < 80) {
        const z = target.current.z;
        velocity.current = {
          x: -lastMove.current.x / (k.s * z) / 16,
          y: -lastMove.current.y / (k.s * z) / 16,
        };
      }
    }
    wake();
  };
  const handlers = {
    onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      if ((e.target as Element).closest("[data-no-pan]")) return;
      if (!pointers.current.size) dragged.current = false;
      velocity.current = { x: 0, y: 0 };
      pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    },
    onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
      const pts = pointers.current,
        old = pts.get(e.pointerId);
      if (!old) return;
      const dx = e.clientX - old.x,
        dy = e.clientY - old.y;
      if (!dragged.current && Math.hypot(dx, dy) < 5) return;
      if (!dragged.current) {
        dragged.current = true;
        manual();
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {}
      }
      const other = Array.from(pts.entries()).find(
        ([id]) => id !== e.pointerId,
      )?.[1];
      if (other) {
        const d0 = Math.max(10, Math.hypot(other.x - old.x, other.y - old.y));
        const d1 = Math.max(
          10,
          Math.hypot(other.x - e.clientX, other.y - e.clientY),
        );
        const r = e.currentTarget.getBoundingClientRect();
        zoomAt(
          d1 / d0,
          (e.clientX + other.x) / 2 - r.left,
          (e.clientY + other.y) / 2 - r.top,
        );
      } else {
        const k = m.current;
        if (k) {
          const t = target.current;
          const next = bound(
            {
              ...t,
              x: t.x - dx / (k.s * t.z),
              y: t.y - dy / (k.s * t.z),
            },
            48,
          );
          target.current = next;
          view.current = { ...next };
          apply();
        }
        lastMove.current = { t: performance.now(), x: dx, y: dy };
      }
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      wake();
    },
    onPointerUp: end,
    onPointerCancel: end,
    // Links inside the map (landmarks) must not start a native drag-and-drop.
    onDragStart(e: React.DragEvent) {
      e.preventDefault();
    },
    onClickCapture(e: React.MouseEvent) {
      if (dragged.current && e.detail) {
        e.preventDefault();
        e.stopPropagation();
        dragged.current = false;
      }
    },
    onKeyDown(e: React.KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.target as Element).closest("input,textarea,select")) return;
      const step = 90;
      const dirs: Record<string, [number, number]> = {
        ArrowUp: [0, -step],
        ArrowDown: [0, step],
        ArrowLeft: [-step, 0],
        ArrowRight: [step, 0],
        w: [0, -step],
        s: [0, step],
        a: [-step, 0],
        d: [step, 0],
      };
      const d = dirs[e.key];
      if (d) {
        e.preventDefault();
        manual();
        panBy(d[0], d[1]);
      } else if (e.key === "+" || e.key === "=") {
        e.preventDefault();
        manual();
        zoomAt(1.25);
      } else if (e.key === "-" || e.key === "_") {
        e.preventDefault();
        manual();
        zoomAt(0.8);
      } else if (e.key === "0" || e.key === "Home") {
        e.preventDefault();
        reset();
      }
    },
  };

  const getView = useCallback(() => view.current, []);
  const setFrame = useCallback((el: HTMLDivElement | null) => {
    frame.current = el;
    setFrameEl(el);
  }, []);
  return {
    setFrame,
    /** Attach to the element that holds the world layer. */
    bind: useCallback(
      (el: HTMLElement | null) => {
        layer.current = el;
        if (el) apply();
      },
      [apply],
    ),
    handlers,
    size,
    metrics,
    snap,
    following,
    focus,
    reset,
    zoomAt,
    panBy,
    follow,
    resumeFollow,
    manual,
    toWorld,
    getView,
  };
}
export type WorldCamera = ReturnType<typeof useWorldCamera>;
