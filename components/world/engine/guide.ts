/**
 * The guide: a small explorer drawn as pixel art on a 14 × 22 grid.
 * Design pack §5. Frames are generated once and cached as outlined canvases,
 * then drawn with nearest-neighbour scaling so they match the building art.
 */
export type Facing = "se" | "sw" | "ne" | "nw";
export type Pose = "idle" | "walk" | "wave" | "point";
const W = 18,
  H = 30,
  PAD = 1;
const C = {
  cap: "#17346b",
  capLit: "#2f5aa6",
  capShade: "#0e2149",
  badge: "#ffd27a",
  hair: "#2a1d17",
  hairLit: "#4a3426",
  skin: "#d39a70",
  skinLit: "#e8b48a",
  skinShade: "#a96f4c",
  eye: "#1b1420",
  mouth: "#8a4a3a",
  scarf: "#2fc6d6",
  scarfLit: "#7fe6ee",
  scarfShade: "#178ea3",
  jacket: "#1c3d74",
  jacketLit: "#33609f",
  jacketShade: "#102650",
  collar: "#e9dfc6",
  pocket: "#15305c",
  zip: "#9db7dd",
  pack: "#c8553d",
  packLit: "#e07a5c",
  packShade: "#8f3726",
  roll: "#6f8a4a",
  strap: "#5a2a20",
  belt: "#3a2a24",
  buckle: "#e9c46a",
  trousers: "#e6d6b0",
  trousersLit: "#f4e8cc",
  trousersShade: "#bfae86",
  boot: "#3b2a24",
  bootLit: "#5b4236",
  sole: "#1d1512",
  outline: "#0b1328",
};
type Px = (x: number, y: number, w: number, h: number, c: string) => void;

/**
 * 18 × 30 explorer. Front facing is south-east (left side lit, right in shade);
 * the back view shows the pack and bedroll. Legs swing on an 8-frame cycle,
 * arms counter-swing, the torso bobs at the passing position.
 */
function body(px: Px, back: boolean, pose: Pose, f: number) {
  const phase = (f / 8) * Math.PI * 2;
  const walk = pose === "walk";
  const s = walk ? Math.sin(phase) : 0;
  const c = walk ? Math.cos(phase) : 0;
  const bob = walk ? (Math.abs(c) > 0.7 ? -1 : 0) : 0;
  const idleBreath = pose === "idle" && f % 8 >= 4 ? -1 : 0;
  const look = pose === "idle" && f % 16 >= 12 ? 1 : 0;
  const up = bob + idleBreath;
  // Leg A (near, left) and leg B (far, right): forward leg is longer and lower.
  const strideA = walk ? Math.round(s * 2) : 0;
  const strideB = -strideA;
  const leg = (x: number, stride: number, near: boolean) => {
    const lift = stride < 0 ? Math.min(2, -stride) : 0;
    const top = 19;
    const len = 7 - lift;
    px(x, top, 3, len, near ? C.trousersLit : C.trousers);
    px(x + 2, top, 1, len, C.trousersShade);
    px(x, top + 3 - lift, 3, 1, C.trousersShade); // knee crease
    const by = top + len;
    px(x - (back ? 0 : 0) + (stride > 0 ? 0 : 0), by, 3, 2, C.boot);
    px(x, by, 1, 1, C.bootLit);
    px(x - 1 + (near ? 0 : 1), by + 2, 4, 1, C.sole);
  };
  leg(5, strideA, true);
  leg(10, strideB, false);
  // Belt
  px(4, 18 + up, 10, 1, C.belt);
  if (!back) px(8, 18 + up, 2, 1, C.buckle);
  // Pack behind the shoulders in front view
  if (!back) {
    px(2, 10 + up, 2, 7, C.packShade);
    px(14, 10 + up, 2, 6, C.pack);
    px(14, 10 + up, 1, 6, C.packLit);
  }
  // Torso: field jacket with collar, pockets and zip
  px(4, 10 + up, 10, 8, C.jacket);
  px(4, 10 + up, 2, 8, C.jacketLit);
  px(12, 10 + up, 2, 8, C.jacketShade);
  px(4, 17 + up, 10, 1, C.jacketShade);
  if (!back) {
    px(9, 11 + up, 1, 7, C.zip);
    px(5, 14 + up, 3, 2, C.pocket);
    px(10, 14 + up, 3, 2, C.pocket);
    px(6, 10 + up, 1, 6, C.strap);
    px(12, 10 + up, 1, 5, C.strap);
  } else {
    // Pack, flap and rolled mat
    px(4, 9 + up, 10, 8, C.pack);
    px(4, 9 + up, 2, 8, C.packLit);
    px(12, 9 + up, 2, 8, C.packShade);
    px(5, 11 + up, 8, 1, C.packShade);
    px(7, 13 + up, 4, 2, C.packShade);
    px(8, 13 + up, 2, 1, C.buckle);
    px(4, 7 + up, 10, 2, C.roll);
    px(4, 7 + up, 10, 1, "#8faa63");
  }
  // Arms with hands
  const swing = walk ? Math.round(s * 2) : 0;
  const armNear = () => {
    px(2, 11 + up - swing, 2, 6, C.jacketLit);
    px(2, 11 + up - swing, 1, 6, C.jacketLit);
    px(2, 17 + up - swing, 2, 2, C.skin);
  };
  const armFar = () => {
    if (pose === "wave") {
      const wob = f % 4 < 2 ? 0 : 1;
      px(14, 9 + up, 2, 3, C.jacketShade);
      px(15, 5 + up + wob, 2, 4, C.jacketShade);
      px(15, 3 + up + wob, 2, 2, C.skin);
      px(17, 3 + up + wob, 1, 1, C.skinShade);
    } else if (pose === "point") {
      px(14, 11 + up, 2, 2, C.jacketShade);
      px(15, 12 + up, 2, 2, C.jacketShade);
      px(17, 12 + up, 1, 2, C.skin);
    } else {
      px(14, 11 + up + swing, 2, 6, C.jacketShade);
      px(14, 17 + up + swing, 2, 2, C.skinShade);
    }
  };
  armNear();
  armFar();
  // Scarf with tails that trail when walking
  px(5, 9 + up, 8, 2, C.scarf);
  px(5, 9 + up, 2, 2, C.scarfLit);
  px(11, 9 + up, 2, 2, C.scarfShade);
  if (!back) {
    px(10, 11 + up, 2, 3, C.scarf);
    px(11, 11 + up, 1, 3, C.scarfShade);
  } else {
    const tail = walk ? (f % 4 < 2 ? 0 : 1) : 0;
    px(12 + tail, 10 + up, 2, 3, C.scarfShade);
  }
  // Collar
  if (!back) {
    px(6, 10 + up, 2, 1, C.collar);
    px(11, 10 + up, 2, 1, C.collar);
  }
  // Head
  const hx = 5 + (back ? 0 : look);
  if (!back) {
    px(hx + 1, 3 + up, 7, 6, C.skin);
    px(hx + 1, 3 + up, 2, 6, C.skinLit);
    px(hx + 6, 3 + up, 2, 6, C.skinShade);
    px(hx + 2, 8 + up, 5, 1, C.skinShade); // jaw
    px(hx + 3, 5 + up, 1, 1, C.eye);
    px(hx + 6, 5 + up, 1, 1, C.eye);
    px(hx + 3, 4 + up, 1, 1, C.hair); // brows
    px(hx + 6, 4 + up, 1, 1, C.hair);
    px(hx + 4, 7 + up, 2, 1, C.mouth);
    px(hx, 4 + up, 1, 3, C.hair); // sideburn
    px(hx + 8, 4 + up, 1, 2, C.hair);
    px(hx + 1, 3 + up, 7, 1, C.hair);
  } else {
    px(hx + 1, 3 + up, 7, 6, C.hair);
    px(hx + 1, 3 + up, 2, 5, C.hairLit);
    px(hx + 2, 8 + up, 5, 1, C.skinShade); // nape
  }
  // Cap with peak toward the facing side
  px(hx, 1 + up, 9, 2, C.cap);
  px(hx + 1, 0 + up, 7, 1, C.capLit);
  px(hx, 1 + up, 2, 2, C.capLit);
  px(hx + 7, 1 + up, 2, 2, C.capShade);
  if (!back) {
    px(hx + 4, 1 + up, 1, 1, C.badge);
    px(hx + 6, 3 + up, 5, 1, C.capShade); // peak
  } else {
    px(hx - 1, 3 + up, 3, 1, C.capShade);
  }
}

const cache = new Map<string, HTMLCanvasElement>();
export function guideFrame(facing: Facing, pose: Pose, f: number) {
  const key = facing + pose + (f % 8);
  const hit = cache.get(key);
  if (hit) return hit;
  const back = facing === "ne" || facing === "nw";
  const flip = facing === "sw" || facing === "nw";
  const base = document.createElement("canvas");
  base.width = W + PAD * 2;
  base.height = H + PAD * 2;
  const b = base.getContext("2d")!;
  const px: Px = (x, y, w, h, c) => {
    b.fillStyle = c;
    const xx = flip ? W - x - w : x;
    b.fillRect(xx + PAD, y + PAD, w, h);
  };
  body(px, back, pose, f);
  // Outline: stamp the silhouette in 4 directions under the sprite.
  const out = document.createElement("canvas");
  out.width = base.width;
  out.height = base.height;
  const o = out.getContext("2d")!;
  const sil = document.createElement("canvas");
  sil.width = base.width;
  sil.height = base.height;
  const s = sil.getContext("2d")!;
  s.drawImage(base, 0, 0);
  s.globalCompositeOperation = "source-in";
  s.fillStyle = C.outline;
  s.fillRect(0, 0, sil.width, sil.height);
  for (const [dx, dy] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ])
    o.drawImage(sil, dx, dy);
  o.drawImage(base, 0, 0);
  cache.set(key, out);
  return out;
}

/**
 * Draw the guide with its feet at (x, y) in the current canvas space.
 * `height` is the figure height in canvas units.
 */
export function drawGuide(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  height: number,
  facing: Facing,
  pose: Pose,
  frame: number,
  night: boolean,
  emphasis = 1,
) {
  const k = height / H;
  // Contact shadow and readability ring
  c.save();
  c.globalAlpha = 0.32;
  c.fillStyle = "#0b1328";
  c.beginPath();
  c.ellipse(x, y, 7 * k, 2.6 * k, 0, 0, Math.PI * 2);
  c.fill();
  c.restore();
  if (emphasis > 0) {
    c.save();
    c.globalAlpha = 0.85 * emphasis;
    c.strokeStyle = night ? "#ffd27a" : "#ffffff";
    c.lineWidth = Math.max(0.8, 0.9 * k);
    c.beginPath();
    c.ellipse(x, y, 9.5 * k, 3.6 * k, 0, 0, Math.PI * 2);
    c.stroke();
    c.restore();
  }
  if (night) {
    c.save();
    const g = c.createRadialGradient(x, y - 14 * k, 0, x, y - 14 * k, 22 * k);
    g.addColorStop(0, "rgba(255,214,140,0.42)");
    g.addColorStop(1, "rgba(255,214,140,0)");
    c.fillStyle = g;
    c.fillRect(x - 22 * k, y - 36 * k, 44 * k, 44 * k);
    c.restore();
  }
  const img = guideFrame(facing, pose, frame);
  const prev = c.imageSmoothingEnabled;
  c.imageSmoothingEnabled = false;
  c.drawImage(
    img,
    x - (img.width * k) / 2,
    y - (img.height - PAD) * k,
    img.width * k,
    img.height * k,
  );
  c.imageSmoothingEnabled = prev;
}

/** Isometric facing from a screen-space movement vector. */
export function facingFor(dx: number, dy: number, prev: Facing): Facing {
  if (Math.abs(dx) + Math.abs(dy) < 1e-4) return prev;
  if (dy >= 0) return dx >= 0 ? "se" : "sw";
  return dx >= 0 ? "ne" : "nw";
}
