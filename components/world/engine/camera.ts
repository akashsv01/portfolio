"use client";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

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
 *   the unobstructed part of the visible map.
 * Rendering is applied straight to the DOM through `bind` so a moving camera
 * does not re-render React every frame.
 */
export type View = { x: number; y: number; z: number };
export type Fit = (
  w: number,
  h: number,
) => {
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
  /** Extend the sky above a short landscape instead of exposing water below. */
  alignCoast?: boolean;
  /** Restore a saved view instead of the rest view on first layout. */
  initial?: () => View | null;
  /** Share this ref across scene cameras so manual input survives a gateway. */
  followLock?: React.RefObject<boolean>;
};
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

type Rect = Pick<DOMRect, "left" | "right" | "top" | "bottom">;
type Point = { x: number; y: number };
type FollowPoint = Point & { height?: number };
type FollowSource = () => FollowPoint | null;
function setManualOverride(lock: React.RefObject<boolean>, enabled: boolean) {
  lock.current = enabled;
}

const mid = (a: number, b: number) => (a + b) / 2;

/** Find an unobstructed rectangle, favouring room around the intended shot.
 * Work in client coordinates first. The city frame already excludes the header. */
export function cameraWindow(frame: Rect, viewport: Rect, overlays: Rect[]) {
  const left = Math.max(frame.left, viewport.left);
  const right = Math.min(frame.right, viewport.right);
  const top = Math.max(frame.top, viewport.top);
  const bottom = Math.min(frame.bottom, viewport.bottom);
  if (right <= left || bottom <= top) return null;
  const targetX = viewport.left + (viewport.right - viewport.left) * 0.52;
  const targetY = viewport.top + (viewport.bottom - viewport.top) * 0.4;
  const blocks = overlays
    .filter(
      (r) =>
        r.right > left &&
        r.left < right &&
        r.bottom > top &&
        r.top < bottom &&
        r.right > r.left &&
        r.bottom > r.top,
    )
    .sort((a, b) => a.top - b.top);
  // Every maximal empty rectangle ends at an obstacle or a frame edge.
  const xs = [left, ...blocks.map((r) => r.right)];
  const ends = [right, ...blocks.map((r) => r.left)];
  let best = 0;
  let area: Rect = { left, right, top, bottom };
  function consider(x: number, end: number, y: number, stop: number) {
    if (stop <= y) return;
    const w = end - x,
      h = stop - y;
    const dx = (mid(x, end) - targetX) / (right - left);
    const dy = (mid(y, stop) - targetY) / (bottom - top);
    const score =
      (w * h * Math.min(1, w / 180, h / 140)) / (1 + 2 * (dx * dx + dy * dy));
    if (score > best) {
      best = score;
      area = { left: x, right: end, top: y, bottom: stop };
    }
  }
  for (const x of xs)
    for (const end of ends) {
      if (x >= end) continue;
      let y = top;
      for (const r of blocks) {
        if (r.left >= end || r.right <= x) continue;
        consider(x, end, y, Math.min(bottom, r.top));
        y = Math.max(y, r.bottom);
      }
      consider(x, end, y, bottom);
    }
  if (!best) return null;
  const w = area.right - area.left,
    h = area.bottom - area.top;
  return {
    left: area.left - frame.left,
    right: area.right - frame.left,
    top: area.top - frame.top,
    bottom: area.bottom - frame.top,
    x: clamp(targetX, area.left + 0.31 * w, area.right - 0.31 * w) - frame.left,
    y: clamp(targetY, area.top + 0.32 * h, area.bottom - 0.28 * h) - frame.top,
  };
}

type Safe = NonNullable<ReturnType<typeof cameraWindow>>;

/** Guard the displayed view as well as the spring target. A resize, gateway
 * cut or opening inspector can put the current view outside the safe area. */
export function protectGuide(
  v: View,
  p: FollowPoint,
  safe: Safe,
  size: { w: number; h: number },
  scale: number,
) {
  const s = scale * v.z;
  const w = safe.right - safe.left,
    h = safe.bottom - safe.top;
  const actor = Math.max(32, (p.height ?? 40) * s);
  const side = Math.min(w * 0.45, Math.max(actor * 0.5 + 10, w * 0.18));
  const head = Math.min(h * 0.72, Math.max(actor + 12, h * 0.2));
  const foot = Math.min(h * 0.24, Math.max(actor * 0.34 + 10, h * 0.17));
  return {
    x: clamp(
      v.x,
      p.x + (size.w / 2 - safe.right + side) / s,
      p.x + (size.w / 2 - safe.left - side) / s,
    ),
    y: clamp(
      v.y,
      p.y + (size.h / 2 - safe.bottom + foot) / s,
      p.y + (size.h / 2 - safe.top - head) / s,
    ),
    z: v.z,
  };
}

const obstructions = [
  ".worldHeader",
  ".tourDialogue",
  ".portfolio-chat-panel[open]",
  ".portfolio-chat-fab-btn",
  ".sideSheet",
  ".mapDock",
  ".cityTitle",
  ".popup",
  ".rundown",
  "[data-camera-obstacle]",
].join(",");

function observeWindow(el: HTMLElement, update: (value: Safe | null) => void) {
  let pending = 0;
  const viewport = window.visualViewport;
  let controls: Element[] = [];
  function measure() {
    pending = 0;
    const left = viewport?.offsetLeft ?? 0,
      top = viewport?.offsetTop ?? 0;
    const right = left + (viewport?.width ?? window.innerWidth);
    const bottom = top + (viewport?.height ?? window.innerHeight);
    update(
      cameraWindow(
        el.getBoundingClientRect(),
        { left, right, top, bottom },
        controls.map((node) => node.getBoundingClientRect()),
      ),
    );
  }
  const schedule = () => {
    if (!pending) pending = requestAnimationFrame(measure);
  };
  const resize = new ResizeObserver(schedule);
  function scan() {
    const next = Array.from(document.querySelectorAll(obstructions));
    if (
      next.length !== controls.length ||
      next.some((n, i) => n !== controls[i])
    ) {
      resize.disconnect();
      resize.observe(el);
      controls = next;
      for (const node of controls) resize.observe(node);
    }
    schedule();
  }
  const mutation = new MutationObserver(scan);
  mutation.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["open", "aria-expanded"],
  });
  resize.observe(el);
  scan();
  window.addEventListener("resize", schedule);
  window.addEventListener("scroll", schedule, true);
  viewport?.addEventListener("resize", schedule);
  viewport?.addEventListener("scroll", schedule);
  document.addEventListener("animationend", schedule, true);
  return () => {
    cancelAnimationFrame(pending);
    resize.disconnect();
    mutation.disconnect();
    window.removeEventListener("resize", schedule);
    window.removeEventListener("scroll", schedule, true);
    viewport?.removeEventListener("resize", schedule);
    viewport?.removeEventListener("scroll", schedule);
    document.removeEventListener("animationend", schedule, true);
  };
}

export function useWorldCamera({
  width,
  height,
  fit,
  slack = 0,
  alignCoast = false,
  initial,
  followLock,
}: Options) {
  const localLock = useRef(false);
  const lockRef = followLock ?? localLock;
  const safe = useRef<Safe | null>(null);
  const zoomGoal = useRef(1);
  const previous = useRef<Point | null>(null);
  const lead = useRef({ x: 0, y: 0 });
  const lastTick = useRef(0);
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
  const followGet = useRef<FollowSource | null>(null);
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
        y:
          loY > hiY
            ? alignCoast
              ? height - halfH
              : height / 2
            : clamp(v.y, loY, hiY),
        z,
      };
    },
    [size.w, size.h, width, height, slack, alignCoast],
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
    if (!k || !frame.current) return;
    const now = performance.now();
    const dt = clamp(now - lastTick.current, 1, 80);
    lastTick.current = now;
    const p =
      followOn.current && !pointers.current.size ? followGet.current?.() : null;
    const area = safe.current;
    const vel = velocity.current;
    let cut = false;
    if (p && area) {
      const z = clamp(Math.max(t.z, zoomGoal.current), k.minZ, k.maxZ);
      const sz = k.s * z;
      const last = previous.current;
      const dx = last ? p.x - last.x : 0,
        dy = last ? p.y - last.y : 0;
      const jump = Math.hypot(dx, dy) * sz > Math.min(size.w, size.h) * 0.15;
      const gain = 1 - Math.exp(-dt / 150);
      // Smooth velocity through turns. Look about 300 ms down the road.
      const look = lead.current;
      const maxX = ((area.right - area.left) * 0.065) / sz;
      const maxY = ((area.bottom - area.top) * 0.05) / sz;
      look.x += (clamp((300 * dx) / dt, -maxX, maxX) - look.x) * gain;
      look.y += (clamp((300 * dy) / dt, -maxY, maxY) - look.y) * gain;
      if (jump || !last || reduce.current) look.x = look.y = 0;
      previous.current = { x: p.x, y: p.y };
      const desired = bound(
        {
          x: p.x + (size.w / 2 - area.x) / sz + look.x,
          y: p.y + (size.h / 2 - area.y) / sz + look.y,
          z,
        },
        0,
      );
      target.current = protectGuide(desired, p, area, size, k.s);
      cut = jump;
      vel.x = vel.y = 0;
    } else if (Math.abs(vel.x) + Math.abs(vel.y) > 0.01) {
      const decay = Math.exp(-dt / 240);
      target.current = bound({
        ...t,
        x: t.x + vel.x * 240 * (1 - decay),
        y: t.y + vel.y * 240 * (1 - decay),
      });
      vel.x *= decay;
      vel.y *= decay;
    } else {
      vel.x = vel.y = 0;
    }
    const tt = target.current;
    const a = reduce.current || cut ? 1 : 1 - Math.exp(-dt / (p ? 115 : 95));
    const dx = tt.x - v.x,
      dy = tt.y - v.y,
      dz = tt.z - v.z;
    const done =
      Math.abs(dx) < 0.05 && Math.abs(dy) < 0.05 && Math.abs(dz) < 0.0005;
    const next = done
      ? { ...tt }
      : { x: v.x + dx * a, y: v.y + dy * a, z: v.z + dz * a };
    view.current = p && area ? protectGuide(next, p, area, size, k.s) : next;
    const changed =
      v.x !== view.current.x ||
      v.y !== view.current.y ||
      v.z !== view.current.z;
    if (changed || !done) apply();
    const moving =
      !done ||
      pointers.current.size > 0 ||
      Math.abs(vel.x) + Math.abs(vel.y) > 0.01;
    if (now - settledAt.current > 100 || !moving) {
      settledAt.current = now;
      const current = view.current;
      setSnap((old) =>
        old.moving === moving &&
        old.x === current.x &&
        old.y === current.y &&
        old.z === current.z
          ? old
          : { ...current, moving },
      );
    }
    if (moving || followOn.current)
      raf.current = requestAnimationFrame(() => tickRef.current());
  }, [apply, bound, size]);
  useLayoutEffect(() => {
    tickRef.current = tick;
  }, [tick]);

  const wake = useCallback(() => {
    if (!raf.current)
      raf.current = requestAnimationFrame(() => tickRef.current());
  }, []);

  const manual = useCallback(() => {
    if (followOn.current) {
      setManualOverride(lockRef, true);
      followOn.current = false;
      target.current = { ...view.current };
      previous.current = null;
      setFollowing(false);
    }
  }, [lockRef]);

  /** Smoothly move to a world point. */
  const focus = useCallback(
    (x: number, y: number, z?: number) => {
      const subject = followGet.current?.();
      // Legacy callers may follow and then request the same focal point.
      if (subject && x === subject.x && y === subject.y) {
        if (lockRef.current) return;
        zoomGoal.current = z ?? zoomGoal.current;
      } else manual();
      velocity.current = { x: 0, y: 0 };
      target.current = bound({ x, y, z: z ?? target.current.z });
      wake();
    },
    [bound, wake, manual, lockRef],
  );
  /** Pull back after entering a district unless the visitor took the controls. */
  const establish = useCallback(() => {
    const k = m.current;
    if (!k || lockRef.current) return;
    velocity.current = { x: 0, y: 0 };
    target.current = bound(k.home);
    wake();
  }, [bound, lockRef, wake]);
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
      manual();
      velocity.current = { x: 0, y: 0 };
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
    [bound, size.w, size.h, wake, manual],
  );
  const panBy = useCallback(
    (dxPx: number, dyPx: number) => {
      const k = m.current;
      if (!k) return;
      manual();
      velocity.current = { x: 0, y: 0 };
      const t = target.current;
      target.current = bound({
        ...t,
        x: t.x + dxPx / (k.s * t.z),
        y: t.y + dyPx / (k.s * t.z),
      });
      wake();
    },
    [bound, wake, manual],
  );
  const follow = useCallback(
    (get: FollowSource | null, want?: number) => {
      followGet.current = get;
      if (want !== undefined) zoomGoal.current = want;
      const active = !!get && !lockRef.current;
      if (active !== followOn.current) {
        previous.current = null;
        velocity.current = { x: 0, y: 0 };
        if (!active) target.current = { ...view.current };
      }
      followOn.current = active;
      setFollowing(active);
      wake();
    },
    [lockRef, wake],
  );
  const resumeFollow = useCallback(() => {
    if (!followGet.current) return;
    setManualOverride(lockRef, false);
    follow(followGet.current);
  }, [follow, lockRef]);

  useLayoutEffect(() => {
    safe.current = null;
    if (!frameEl || !following) return;
    return observeWindow(frameEl, (area) => {
      safe.current = area;
      wake();
    });
  }, [frameEl, following, wake]);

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

  const lastHome = useRef<View | null>(null);
  // First layout and resizes: settle on home once, then keep the current
  // view inside the new bounds instead of resetting it.
  useEffect(() => {
    if (!metrics || !frameEl || !size.h) return;
    const old = lastHome.current;
    lastHome.current = metrics.home;
    if (!homed.current) {
      homed.current = true;
      const saved = initialRef.current?.();
      view.current = bound(
        saved && [saved.x, saved.y, saved.z].every(Number.isFinite)
          ? saved
          : metrics.home,
      );
      target.current = { ...view.current };
    } else if (
      old &&
      !followOn.current &&
      Math.abs(view.current.z - old.z) < 0.01 &&
      Math.hypot(view.current.x - old.x, view.current.y - old.y) < 4
    ) {
      view.current = bound(metrics.home);
      target.current = { ...view.current };
    } else {
      target.current = bound(target.current);
      view.current = bound(view.current);
    }
    apply();
    setSnap({ ...view.current, moving: false });
    if (followOn.current) wake();
  }, [metrics, bound, apply, frameEl, size.h, wake]);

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

  useEffect(
    () => () => {
      cancelAnimationFrame(raf.current);
      raf.current = 0;
    },
    [],
  );

  const end = (e: React.PointerEvent) => {
    if (!pointers.current.delete(e.pointerId)) return;
    if (!pointers.current.size && dragged.current)
      target.current = bound(target.current);
    if (!pointers.current.size && dragged.current && !reduce.current) {
      const k = m.current;
      const dt = performance.now() - lastMove.current.t;
      if (k && dt < 80 && e.type !== "pointercancel") {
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
        lastMove.current.t = 0;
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
    onLostPointerCapture: end,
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
    if (!el) {
      pointers.current.clear();
      previous.current = null;
      cancelAnimationFrame(raf.current);
      raf.current = 0;
    }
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
    establish,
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
