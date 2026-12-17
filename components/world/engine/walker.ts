import { facingFor, type Facing, type Pose } from "./guide";
export type Pt = { x: number; y: number };
export type SceneId = "island" | "city";
/**
 * Shared, framework-free guide state. Scenes draw it, the camera follows it,
 * the tour drives it. Subscribers are notified on arrival and state changes,
 * not on every frame.
 */
export type GuideState = {
  scene: SceneId;
  x: number;
  y: number;
  facing: Facing;
  pose: Pose;
  frame: number;
  route: Pt[];
  seg: number;
  /** distance travelled along the current segment */
  along: number;
  speed: number;
  /** 0..1 acceleration envelope */
  pace: number;
  moving: boolean;
  visible: boolean;
  /** opacity for the skip fade */
  alpha: number;
  poseUntil: number;
  clock: number;
  /** tour pause: the guide stands still but keeps breathing */
  hold: boolean;
};
type Listener = (e: "arrive" | "change") => void;
// Scene loops cap ambient simulation at 50 ms. Keep a separate, bounded
// clock for the guide so a lower frame rate doesn't stretch a short walk.
let lastStep = 0;
const listeners = new Set<Listener>();
export const guide: GuideState = {
  scene: "island",
  x: 745,
  y: 505,
  facing: "sw",
  pose: "idle",
  frame: 0,
  route: [],
  seg: 0,
  along: 0,
  speed: 46,
  pace: 0,
  moving: false,
  visible: false,
  alpha: 1,
  poseUntil: 0,
  clock: 0,
  hold: false,
};
export function onGuide(l: Listener) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}
const emit = (e: "arrive" | "change") => listeners.forEach((l) => l(e));

export function placeGuide(scene: SceneId, p: Pt, facing: Facing = "sw") {
  Object.assign(guide, {
    scene,
    x: p.x,
    y: p.y,
    facing,
    route: [],
    seg: 0,
    along: 0,
    moving: false,
    pose: "idle",
    poseUntil: 0,
    pace: 0,
    hold: false,
    visible: true,
    alpha: 1,
  });
  emit("change");
}
export function walk(route: Pt[], speed: number) {
  const first = { x: guide.x, y: guide.y };
  const pts = [first];
  for (const p of route) {
    const prev = pts[pts.length - 1];
    if (Math.hypot(p.x - prev.x, p.y - prev.y) > 0.001) pts.push(p);
  }
  if (pts.length < 2) {
    guide.moving = false;
    guide.route = [];
    guide.pose = "idle";
    emit("arrive");
    return;
  }
  lastStep = performance.now();
  Object.assign(guide, {
    route: pts,
    seg: 0,
    along: 0,
    speed,
    pace: 0,
    moving: true,
    pose: "walk",
    visible: true,
  });
  emit("change");
}
export function stopGuide() {
  guide.moving = false;
  guide.route = [];
  guide.pose = "idle";
  emit("change");
}
export function gesture(pose: Pose, ms: number) {
  guide.pose = pose;
  guide.poseUntil = guide.clock + ms / 1000;
}
/** Remaining route length in world units. */
export function remaining() {
  const r = guide.route;
  if (!guide.moving || r.length < 2) return 0;
  let d = 0;
  for (let i = guide.seg; i < r.length - 1; i++)
    d += Math.hypot(r[i + 1].x - r[i].x, r[i + 1].y - r[i].y);
  return d - guide.along;
}
/** Advance by dt seconds. Returns true when something visible changed. */
export function stepGuide(dt: number, paused: boolean) {
  if (guide.moving) {
    const now = performance.now();
    const elapsed = (now - lastStep) / 1000;
    lastStep = now;
    if (paused || guide.hold) {
      guide.pose = "idle";
      return false;
    }
    if (dt >= 0.05 && elapsed < 0.5) dt = Math.max(dt, Math.min(0.15, elapsed));
  }
  if (dt === 0 && guide.moving) {
    // Reduced motion: no walking. Finish the trip at once.
    const end = guide.route[guide.route.length - 1];
    if (end) {
      guide.x = end.x;
      guide.y = end.y;
    }
    guide.moving = false;
    guide.route = [];
    guide.pose = "idle";
    emit("arrive");
    return true;
  }
  guide.clock += dt;
  const animFps = 9;
  const prevFrame = guide.frame;
  guide.frame = Math.floor(guide.clock * animFps) % 8;
  if (!guide.moving) {
    if (guide.pose !== "idle" && guide.clock > guide.poseUntil)
      guide.pose = "idle";
    return guide.frame !== prevFrame;
  }
  guide.pose = "walk";
  const left = remaining();
  // Ease in over ~250 ms and ease out over the last ~0.3 s of travel.
  guide.pace = Math.min(1, guide.pace + dt * 4);
  const out = Math.min(1, left / (guide.speed * 0.3) + 0.25);
  let move = guide.speed * guide.pace * out * dt;
  const r = guide.route;
  while (move > 0 && guide.seg < r.length - 1) {
    const a = r[guide.seg],
      b = r[guide.seg + 1];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const take = Math.min(move, len - guide.along);
    guide.along += take;
    move -= take;
    const u = len ? guide.along / len : 1;
    guide.x = a.x + (b.x - a.x) * u;
    guide.y = a.y + (b.y - a.y) * u;
    guide.facing = facingFor(b.x - a.x, b.y - a.y, guide.facing);
    if (guide.along >= len - 1e-6) {
      guide.seg++;
      guide.along = 0;
    }
  }
  if (guide.seg >= r.length - 1) {
    guide.moving = false;
    guide.route = [];
    guide.pose = "idle";
    emit("arrive");
  }
  return true;
}
