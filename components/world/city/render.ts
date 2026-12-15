import {
  COLS,
  ROWS,
  TW,
  TH,
  SLAB,
  CITY_W,
  CITY_H,
  T,
  tileTop,
  tileCenter,
  type City,
} from "@/lib/projectCity";

type Ctx = CanvasRenderingContext2D;
const { sin, cos, PI, floor } = Math;
const hash = (i: number, j: number, s = 0) => {
  const x = sin(i * 127.1 + j * 311.7 + s * 17.3) * 43758.5453;
  return x - floor(x);
};
export type Palette = ReturnType<typeof palette>;
export function palette(night: boolean) {
  return night
    ? {
        sky: ["#071226", "#0c1e3d"],
        sea: ["#0a2347", "#0e3a66"],
        seaLine: "rgba(150,200,255,0.20)",
        foam: "rgba(190,225,255,0.55)",
        grass: ["#1f4a39", "#24533f", "#1b4334"],
        road: "#2a3140",
        roadLine: "#c7b06a",
        kerb: "#5d6678",
        plaza: ["#5d6170", "#535766"],
        path: "#6a6a72",
        prom: ["#6b5d4d", "#5f5244"],
        cliff: ["#3a3a4c", "#2b2b3a"],
        canal: "#0f3460",
        wood: ["#4b3a2c", "#3e2f24"],
        shade: "rgba(4,10,30,0.42)",
      }
    : {
        sky: ["#bfe6ff", "#e9f7ff"],
        sea: ["#2a8fd0", "#56c3ec"],
        seaLine: "rgba(255,255,255,0.32)",
        foam: "rgba(255,255,255,0.85)",
        grass: ["#7ccf5a", "#86d862", "#70c252"],
        road: "#5c6370",
        roadLine: "#f4e9b8",
        kerb: "#d6d2c6",
        plaza: ["#e7dccb", "#dbcfbc"],
        path: "#e3d9c4",
        prom: ["#d9b98a", "#cfae7e"],
        cliff: ["#b9a38a", "#9b8670"],
        canal: "#3aa7dc",
        wood: ["#a8754a", "#8e6240"],
        shade: "rgba(0,0,0,0)",
      };
}
function diamond(c: Ctx, x: number, y: number, w = TW, h = TH) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x + w / 2, y + h / 2);
  c.lineTo(x, y + h);
  c.lineTo(x - w / 2, y + h / 2);
  c.closePath();
}
const water = (t: T) => t === T.Sea || t === T.Canal || t === T.Harbour;
const roadish = (t: T | undefined) => t === T.Road || t === T.Bridge;

/** Static ground: slab sides, tiles, kerbs, markings. Drawn once per theme. */
export function paintGround(c: Ctx, city: City, p: Palette) {
  const { g } = city;
  const at = (i: number, j: number) => g[i]?.[j] ?? T.Sea;
  // Cliff faces where land meets sea on the two visible edges.
  for (let i = 0; i < COLS; i++)
    for (let j = 0; j < ROWS; j++) {
      const t = at(i, j);
      if (water(t)) continue;
      const { x, y } = tileTop(i, j);
      const depth = (n: T) => (n === T.Sea ? SLAB : n === T.Harbour || n === T.Canal ? 16 : 0);
      const dR = depth(at(i + 1, j)),
        dL = depth(at(i, j + 1));
      if (dR) {
        c.fillStyle = p.cliff[1];
        c.beginPath();
        c.moveTo(x + TW / 2, y + TH / 2);
        c.lineTo(x, y + TH);
        c.lineTo(x, y + TH + dR);
        c.lineTo(x + TW / 2, y + TH / 2 + dR);
        c.fill();
        strata(c, x, y + TH, x + TW / 2, y + TH / 2, dR, p, i, j);
      }
      if (dL) {
        c.fillStyle = p.cliff[0];
        c.beginPath();
        c.moveTo(x - TW / 2, y + TH / 2);
        c.lineTo(x, y + TH);
        c.lineTo(x, y + TH + dL);
        c.lineTo(x - TW / 2, y + TH / 2 + dL);
        c.fill();
        strata(c, x - TW / 2, y + TH / 2, x, y + TH, dL, p, i, j + 7);
      }
    }
  for (let i = 0; i < COLS; i++)
    for (let j = 0; j < ROWS; j++) {
      const t = at(i, j);
      const { x, y } = tileTop(i, j);
      if (t === T.Sea || t === T.Harbour) continue;
      if (t === T.Canal) {
        diamond(c, x, y + 14);
        c.fillStyle = p.canal;
        c.fill();
        continue;
      }
      if (t === T.Grass || t === T.Building) grass(c, x, y, p, i, j);
      else if (t === T.Road) road(c, x, y, p, i, j, at);
      else if (t === T.Bridge) bridge(c, x, y, p);
      else if (t === T.Plaza) cobbles(c, x, y, p.plaza, i, j);
      else if (t === T.Path) cobbles(c, x, y, [p.path, p.path], i, j);
      else if (t === T.Promenade) cobbles(c, x, y, p.prom, i, j);
      else if (t === T.Pier) {
        planks(c, x, y, p);
      }
    }
  // Fountain in Commit Square
  const f = tileCenter(9, 10);
  c.fillStyle = "#cfc4b2";
  c.beginPath();
  c.ellipse(f.x, f.y, 64, 32, 0, 0, PI * 2);
  c.fill();
  c.fillStyle = p.canal;
  c.beginPath();
  c.ellipse(f.x, f.y - 2, 54, 26, 0, 0, PI * 2);
  c.fill();
  c.fillStyle = "#e9e1d3";
  c.fillRect(f.x - 6, f.y - 30, 12, 28);
}
function strata(
  c: Ctx,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  d: number,
  p: Palette,
  i: number,
  j: number,
) {
  c.save();
  c.globalAlpha = 0.35;
  c.strokeStyle = p.cliff[0] === p.cliff[1] ? "#000" : "rgba(0,0,0,0.25)";
  for (let k = 1; k < 3; k++) {
    const off = (d * k) / 3 + (hash(i, j, k) - 0.5) * 4;
    c.beginPath();
    c.moveTo(x0, y0 + off);
    c.lineTo(x1, y1 + off);
    c.stroke();
  }
  c.restore();
}
function grass(c: Ctx, x: number, y: number, p: Palette, i: number, j: number) {
  diamond(c, x, y);
  c.fillStyle = p.grass[(i + j) % 2];
  c.fill();
  // Dithered tufts
  c.fillStyle = p.grass[2];
  for (let k = 0; k < 9; k++) {
    const u = hash(i, j, k) - 0.5,
      v = hash(i, j, k + 20) - 0.5;
    const px = x + (u - v) * TW * 0.8,
      py = y + TH / 2 + (u + v) * TH * 0.8;
    c.fillRect(floor(px), floor(py), 3, 2);
  }
}
function cobbles(
  c: Ctx,
  x: number,
  y: number,
  col: string[],
  i: number,
  j: number,
) {
  diamond(c, x, y);
  c.fillStyle = col[0];
  c.fill();
  c.save();
  diamond(c, x, y);
  c.clip();
  c.strokeStyle = col[1];
  c.lineWidth = 1;
  for (let k = 1; k < 5; k++) {
    c.beginPath();
    c.moveTo(x - TW / 2 + (k * TW) / 10, y + TH / 2 - (k * TH) / 10);
    c.lineTo(x + (k * TW) / 10, y + TH - (k * TH) / 10);
    c.stroke();
    c.beginPath();
    c.moveTo(x + TW / 2 - (k * TW) / 10, y + TH / 2 - (k * TH) / 10);
    c.lineTo(x - (k * TW) / 10, y + TH - (k * TH) / 10);
    c.stroke();
  }
  c.restore();
  void i;
  void j;
}
function road(
  c: Ctx,
  x: number,
  y: number,
  p: Palette,
  i: number,
  j: number,
  at: (i: number, j: number) => T,
) {
  diamond(c, x, y);
  c.fillStyle = p.road;
  c.fill();
  const ns = roadish(at(i, j - 1)) || roadish(at(i, j + 1));
  const ew = roadish(at(i - 1, j)) || roadish(at(i + 1, j));
  const cx = x,
    cy = y + TH / 2;
  // Kerbs on sides that border non-road tiles
  c.strokeStyle = p.kerb;
  c.lineWidth = 3;
  const edge = (a: [number, number], b: [number, number]) => {
    c.beginPath();
    c.moveTo(...a);
    c.lineTo(...b);
    c.stroke();
  };
  const N: [number, number] = [x, y],
    E: [number, number] = [x + TW / 2, y + TH / 2],
    S: [number, number] = [x, y + TH],
    W: [number, number] = [x - TW / 2, y + TH / 2];
  if (!roadish(at(i, j - 1))) edge(N, E);
  if (!roadish(at(i + 1, j))) edge(E, S);
  if (!roadish(at(i, j + 1))) edge(S, W);
  if (!roadish(at(i - 1, j))) edge(W, N);
  c.strokeStyle = p.roadLine;
  c.lineWidth = 2;
  c.setLineDash([9, 9]);
  if (ns && !ew) edge([cx + TW / 4, cy - TH / 4], [cx - TW / 4, cy + TH / 4]);
  else if (ew && !ns) edge([cx - TW / 4, cy - TH / 4], [cx + TW / 4, cy + TH / 4]);
  c.setLineDash([]);
  if (ns && ew) {
    // Zebra crossings on intersection approaches
    c.fillStyle = p.kerb;
    for (let k = -2; k <= 2; k++) {
      c.save();
      c.translate(cx + k * 9, cy + k * 4.5);
      c.transform(1, 0.5, -1, 0.5, 0, 0);
      c.globalAlpha = 0.55;
      c.fillRect(-2, -26, 4, 10);
      c.restore();
    }
  }
}
function bridge(c: Ctx, x: number, y: number, p: Palette) {
  diamond(c, x, y + 14);
  c.fillStyle = p.canal;
  c.fill();
  diamond(c, x, y - 4);
  c.fillStyle = p.wood[0];
  c.fill();
  c.strokeStyle = p.wood[1];
  c.lineWidth = 2;
  for (let k = 1; k < 6; k++) {
    c.beginPath();
    c.moveTo(x - TW / 2 + (k * TW) / 12, y - 4 + TH / 2 + (k * TH) / 12);
    c.lineTo(x + (k * TW) / 12, y - 4 + (k * TH) / 12);
    c.stroke();
  }
  c.strokeStyle = "#e9e1d3";
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(x - TW / 2, y - 4 + TH / 2);
  c.lineTo(x, y - 4);
  c.moveTo(x, y - 4 + TH);
  c.lineTo(x + TW / 2, y - 4 + TH / 2);
  c.stroke();
}
function planks(c: Ctx, x: number, y: number, p: Palette) {
  diamond(c, x, y + 6, TW * 0.5, TH * 0.5 + 20);
  c.fillStyle = p.wood[0];
  c.save();
  c.beginPath();
  c.moveTo(x - 14, y + TH / 2 - 8);
  c.lineTo(x + 20, y + TH / 2 + 9);
  c.lineTo(x + 14, y + TH / 2 + 12);
  c.lineTo(x - 20, y + TH / 2 - 5);
  c.closePath();
  c.restore();
  c.fillStyle = p.wood[0];
  c.beginPath();
  c.moveTo(x, y + 6);
  c.lineTo(x + 30, y + TH / 2 + 6);
  c.lineTo(x, y + TH + 6);
  c.lineTo(x - 30, y + TH / 2 + 6);
  c.closePath();
  c.fill();
  c.fillStyle = p.wood[1];
  c.fillRect(x - 2, y + TH + 6, 4, 14);
}

/** Animated sea, harbour water and canal shimmer, plus coastal foam. */
export function paintWater(
  c: Ctx,
  city: City,
  p: Palette,
  t: number,
  view: { x0: number; y0: number; x1: number; y1: number },
  lite: boolean,
) {
  const grd = c.createLinearGradient(0, 0, 0, CITY_H);
  grd.addColorStop(0, p.sea[0]);
  grd.addColorStop(1, p.sea[1]);
  c.fillStyle = grd;
  c.fillRect(view.x0, view.y0, view.x1 - view.x0, view.y1 - view.y0);
  // Two wave systems with different wavelength, speed and direction.
  c.strokeStyle = p.seaLine;
  c.lineWidth = 2;
  const step = lite ? 70 : 46;
  const gx0 = floor(view.x0 / step) - 1,
    gx1 = floor(view.x1 / step) + 1;
  const gy0 = floor(view.y0 / (step * 0.5)) - 1,
    gy1 = floor(view.y1 / (step * 0.5)) + 1;
  for (let gy = gy0; gy <= gy1; gy++)
    for (let gx = gx0; gx <= gx1; gx++) {
      const h = hash(gx, gy, 9);
      if (h < 0.55) continue;
      const ph = t * (0.6 + h * 0.5) + h * 20;
      const x = gx * step + (gy % 2) * step * 0.5 + sin(ph * 0.5) * 6 + t * 7;
      const y = gy * step * 0.5 + cos(ph * 0.4) * 2;
      const a = 0.25 + 0.75 * Math.max(0, sin(ph));
      if (a < 0.3) continue;
      c.globalAlpha = a;
      const len = 10 + h * 14;
      c.beginPath();
      c.moveTo(x - len, y + len * 0.25);
      c.quadraticCurveTo(x, y - 4, x + len, y + len * 0.25);
      c.stroke();
    }
  c.globalAlpha = 1;
  // Foam where the cliffs meet the sea, breathing in and out.
  c.strokeStyle = p.foam;
  for (let i = 0; i < COLS; i++)
    for (let j = 0; j < ROWS; j++) {
      const tt = city.g[i][j];
      if (water(tt) || tt === T.Pier) continue;
      const { x, y } = tileTop(i, j);
      const sR = city.g[i + 1]?.[j],
        sL = city.g[i]?.[j + 1];
      const pulse = 0.5 + 0.5 * sin(t * 1.3 + i * 0.7 + j * 1.1);
      c.lineWidth = 2 + pulse * 2;
      if (sR === undefined || sR === T.Sea) {
        c.globalAlpha = 0.35 + 0.5 * pulse;
        const o = SLAB + 2 + pulse * 4;
        c.beginPath();
        c.moveTo(x + TW / 2 + 3, y + TH / 2 + o);
        c.lineTo(x + 3, y + TH + o);
        c.stroke();
      }
      if (sL === undefined || sL === T.Sea) {
        c.globalAlpha = 0.35 + 0.5 * (1 - pulse);
        const o = SLAB + 2 + (1 - pulse) * 4;
        c.beginPath();
        c.moveTo(x - TW / 2 - 3, y + TH / 2 + o);
        c.lineTo(x - 3, y + TH + o);
        c.stroke();
      }
    }
  c.globalAlpha = 1;
}
/** Shimmer on the canal and the harbour basin, drawn after the ground. */
export function paintCanal(c: Ctx, city: City, p: Palette, t: number) {
  c.save();
  c.strokeStyle = p.seaLine;
  c.lineWidth = 1.5;
  for (let j = 1; j <= 20; j++) {
    const tt = city.g[17][j];
    if (tt !== T.Canal) continue;
    const { x, y } = tileTop(17, j);
    for (let k = 0; k < 2; k++) {
      const u = ((t * 0.18 + k * 0.5 + j * 0.13) % 1) - 0.5;
      c.globalAlpha = 0.6 * (1 - Math.abs(u) * 2);
      c.beginPath();
      c.moveTo(x - 18 + u * 50, y + 14 + TH / 2 + u * 25);
      c.lineTo(x + 8 + u * 50, y + 14 + TH / 2 + u * 25 + 6);
      c.stroke();
    }
  }
  c.restore();
}

// ---------- props ----------
const treeCache = new Map<string, HTMLCanvasElement>();
export function treeSprite(kind: number, night: boolean) {
  const key = kind + (night ? "n" : "d");
  const hit = treeCache.get(key);
  if (hit) return hit;
  const cv = document.createElement("canvas");
  cv.width = 30;
  cv.height = 44;
  const c = cv.getContext("2d")!;
  const trunk = night ? "#3a2a22" : "#7a5236";
  const leaves = [
    night ? ["#1c4a33", "#245c3f", "#163a29"] : ["#3fa34d", "#5cc45e", "#2f7d3c"],
    night ? ["#1d3f30", "#25523c", "#142f24"] : ["#2f8a45", "#46a85a", "#226a35"],
    night ? ["#6a3a5a", "#7d4a6c", "#53304a"] : ["#f19ac2", "#ffc0dc", "#d877a4"],
  ][kind];
  c.fillStyle = "rgba(0,0,0,0.18)";
  c.beginPath();
  c.ellipse(15, 41, 10, 3, 0, 0, PI * 2);
  c.fill();
  c.fillStyle = trunk;
  c.fillRect(13, 28, 4, 13);
  if (kind === 1) {
    // Cypress
    for (let k = 0; k < 7; k++) {
      c.fillStyle = leaves[k % 2 ? 0 : 1];
      c.fillRect(15 - (7 - k) * 0.9, 4 + k * 4, (7 - k) * 1.8 + 3, 6);
    }
    c.fillStyle = leaves[2];
    c.fillRect(18, 10, 3, 22);
  } else {
    const blob = (x: number, y: number, r: number, col: string) => {
      c.fillStyle = col;
      c.beginPath();
      c.arc(x, y, r, 0, PI * 2);
      c.fill();
    };
    blob(15, 20, 11, leaves[2]);
    blob(12, 17, 9, leaves[0]);
    blob(19, 18, 8, leaves[0]);
    blob(14, 13, 7, leaves[1]);
    blob(10, 14, 3, leaves[1]);
  }
  treeCache.set(key, cv);
  return cv;
}
export function drawTree(
  c: Ctx,
  x: number,
  y: number,
  kind: number,
  s: number,
  night: boolean,
  t: number,
  seed: number,
) {
  const img = treeSprite(kind, night);
  const k = 2.1 * s;
  const sway = sin(t * 0.9 + seed) * 0.025;
  c.save();
  c.translate(x, y);
  c.transform(1, 0, sway, 1, 0, 0);
  c.imageSmoothingEnabled = false;
  c.drawImage(img, -15 * k, -42 * k, 30 * k, 44 * k);
  c.restore();
}
export function drawLamp(c: Ctx, x: number, y: number, night: boolean) {
  c.fillStyle = night ? "#30384a" : "#3d4558";
  c.fillRect(x - 1.5, y - 38, 3, 38);
  c.fillRect(x - 5, y - 41, 10, 4);
  c.fillStyle = night ? "#ffe4a0" : "#f4f1e4";
  c.fillRect(x - 4, y - 47, 8, 7);
  if (night) {
    c.save();
    c.globalCompositeOperation = "lighter";
    const g = c.createRadialGradient(x, y - 44, 0, x, y - 44, 46);
    g.addColorStop(0, "rgba(255,210,130,0.55)");
    g.addColorStop(1, "rgba(255,210,130,0)");
    c.fillStyle = g;
    c.fillRect(x - 46, y - 90, 92, 92);
    const pool = c.createRadialGradient(x, y, 0, x, y, 34);
    pool.addColorStop(0, "rgba(255,200,120,0.25)");
    pool.addColorStop(1, "rgba(255,200,120,0)");
    c.fillStyle = pool;
    c.beginPath();
    c.ellipse(x, y, 40, 20, 0, 0, PI * 2);
    c.fill();
    c.restore();
  }
}
/** A small isometric car; dir: 0 +i (down-right), 1 -i, 2 +j (down-left), 3 -j */
export function drawCar(
  c: Ctx,
  x: number,
  y: number,
  dir: number,
  color: string,
  night: boolean,
) {
  const alongI = dir < 2;
  const sx = alongI ? 1 : -1;
  c.save();
  c.translate(x, y);
  c.scale(sx, 1);
  // Body in isometric: length along (1, 0.5)
  const L = 16,
    Wd = 8,
    Hh = 8;
  const fx = (a: number, b: number) => [a - b, (a + b) * 0.5] as const;
  const quad = (pts: (readonly [number, number])[], col: string) => {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(pts[0][0], pts[0][1]);
    for (const q of pts.slice(1)) c.lineTo(q[0], q[1]);
    c.closePath();
    c.fill();
  };
  c.fillStyle = "rgba(0,0,0,0.25)";
  c.beginPath();
  c.ellipse(0, 2, 16, 7, 0, 0, PI * 2);
  c.fill();
  const a = fx(-L / 2, -Wd / 2),
    b = fx(L / 2, -Wd / 2),
    cc = fx(L / 2, Wd / 2),
    d = fx(-L / 2, Wd / 2);
  const up = (p: readonly [number, number], h: number) =>
    [p[0], p[1] - h] as const;
  quad([d, cc, up(cc, Hh), up(d, Hh)], shadeHex(color, -0.25));
  quad([b, cc, up(cc, Hh), up(b, Hh)], shadeHex(color, -0.1));
  quad([up(a, Hh), up(b, Hh), up(cc, Hh), up(d, Hh)], color);
  const r1 = fx(-3, -Wd / 2 + 1),
    r2 = fx(5, -Wd / 2 + 1),
    r3 = fx(5, Wd / 2 - 1),
    r4 = fx(-3, Wd / 2 - 1);
  quad([up(r1, Hh + 4), up(r2, Hh + 4), up(r3, Hh + 4), up(r4, Hh + 4)], shadeHex(color, 0.15));
  quad([up(r2, Hh), up(r3, Hh), up(r3, Hh + 4), up(r2, Hh + 4)], night ? "#ffe9a8" : "#2b3d55");
  if (night) {
    c.save();
    c.globalCompositeOperation = "lighter";
    const hx = fx(L / 2 + 14, 0);
    const g = c.createRadialGradient(hx[0], hx[1], 0, hx[0], hx[1], 22);
    g.addColorStop(0, "rgba(255,240,190,0.45)");
    g.addColorStop(1, "rgba(255,240,190,0)");
    c.fillStyle = g;
    c.fillRect(hx[0] - 22, hx[1] - 22, 44, 44);
    c.restore();
  }
  c.restore();
}
export function shadeHex(hex: string, k: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) =>
    Math.round(Math.min(255, Math.max(0, k < 0 ? v * (1 + k) : v + (255 - v) * k)));
  return (
    "#" +
    [f((n >> 16) & 255), f((n >> 8) & 255), f(n & 255)]
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("")
  );
}
export function drawBoat(
  c: Ctx,
  x: number,
  y: number,
  angle: number,
  size: number,
  color: string,
  night: boolean,
  t: number,
) {
  // Wake: two fading lines trailing behind.
  const bx = -cos(angle),
    by = -sin(angle) * 0.5;
  c.save();
  c.strokeStyle = night ? "rgba(170,210,255,0.5)" : "rgba(255,255,255,0.85)";
  for (let k = 1; k <= 6; k++) {
    c.globalAlpha = 0.6 * (1 - k / 7);
    c.lineWidth = 2;
    const spread = k * 3.2 * size;
    const px = x + bx * k * 9 * size,
      py = y + by * k * 9 * size;
    c.beginPath();
    c.moveTo(px - by * spread * 2, py + bx * spread * 0.5);
    c.lineTo(px - by * (spread + 4) * 2, py + bx * (spread + 4) * 0.5);
    c.moveTo(px + by * spread * 2, py - bx * spread * 0.5);
    c.lineTo(px + by * (spread + 4) * 2, py - bx * (spread + 4) * 0.5);
    c.stroke();
  }
  c.restore();
  const bob = sin(t * 2.2 + x * 0.01) * 1.2;
  c.save();
  c.translate(x, y + bob);
  const dx = cos(angle),
    dy = sin(angle) * 0.5;
  const L = 22 * size,
    Wd = 7 * size;
  const nx = -dy,
    ny = dx;
  c.fillStyle = shadeHex(color, -0.35);
  c.beginPath();
  c.moveTo(dx * L, dy * L);
  c.lineTo(-dx * L * 0.8 + nx * Wd, -dy * L * 0.8 + ny * Wd * 0.5);
  c.lineTo(-dx * L * 0.8 - nx * Wd, -dy * L * 0.8 - ny * Wd * 0.5);
  c.closePath();
  c.fill();
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(dx * L, dy * L - 5 * size);
  c.lineTo(-dx * L * 0.8 + nx * Wd, -dy * L * 0.8 + ny * Wd * 0.5 - 5 * size);
  c.lineTo(-dx * L * 0.8 - nx * Wd, -dy * L * 0.8 - ny * Wd * 0.5 - 5 * size);
  c.closePath();
  c.fill();
  c.fillStyle = night ? "#ffe4a0" : "#ffffff";
  c.fillRect(-6 * size, -13 * size, 10 * size, 7 * size);
  c.restore();
}
/** A resident: tiny 3-colour figure with a walking bob. */
export function drawResident(
  c: Ctx,
  x: number,
  y: number,
  coat: string,
  t: number,
  moving: boolean,
) {
  const step = moving ? sin(t * 9) : 0;
  c.fillStyle = "rgba(0,0,0,0.22)";
  c.beginPath();
  c.ellipse(x, y, 5, 2, 0, 0, PI * 2);
  c.fill();
  c.fillStyle = "#2b2236";
  c.fillRect(x - 3, y - 6 + (step > 0 ? -1 : 0), 2, 6);
  c.fillRect(x + 1, y - 6 + (step < 0 ? -1 : 0), 2, 6);
  c.fillStyle = coat;
  c.fillRect(x - 4, y - 14, 8, 8);
  c.fillStyle = "#c98b62";
  c.fillRect(x - 2.5, y - 19, 5, 5);
  c.fillStyle = "#2a1d17";
  c.fillRect(x - 2.5, y - 20, 5, 2);
}
export { diamond, CITY_W, CITY_H };
