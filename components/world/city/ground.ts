/**
 * Project City ground, painted as continuous pixel-art surfaces rather than
 * per-tile diamonds: grass, pavers, asphalt and cliffs flow across tile
 * boundaries, so the city reads as one place. Textures are generated once at
 * half resolution and scaled with nearest-neighbour to match the building
 * sprites' pixel density.
 */
import { COLS, ROWS, TW, TH, SLAB, T, tileTop, tileCenter, type City } from "@/lib/projectCity";

type Ctx = CanvasRenderingContext2D;
const rnd = (x: number, y: number, s: number) => {
  const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
  return v - Math.floor(v);
};
/** Tileable value noise in [0,1]. */
function noise(x: number, y: number, period: number, seed: number) {
  const xi = Math.floor(x),
    yi = Math.floor(y);
  const xf = x - xi,
    yf = y - yi;
  const h = (a: number, b: number) => rnd(((a % period) + period) % period, ((b % period) + period) % period, seed);
  const s = (t: number) => t * t * (3 - 2 * t);
  const top = h(xi, yi) + (h(xi + 1, yi) - h(xi, yi)) * s(xf);
  const bot = h(xi, yi + 1) + (h(xi + 1, yi + 1) - h(xi, yi + 1)) * s(xf);
  return top + (bot - top) * s(yf);
}
function texture(size: number, paint: (x: number, y: number) => string) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = size;
  const c = cv.getContext("2d")!;
  const img = c.createImageData(size, size);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const hex = paint(x, y);
      const n = parseInt(hex.slice(1), 16);
      const i = (y * size + x) * 4;
      img.data[i] = (n >> 16) & 255;
      img.data[i + 1] = (n >> 8) & 255;
      img.data[i + 2] = n & 255;
      img.data[i + 3] = 255;
    }
  c.putImageData(img, 0, 0);
  return cv;
}
function pattern(c: Ctx, tex: HTMLCanvasElement, scale = 2) {
  const p = c.createPattern(tex, "repeat")!;
  p.setTransform(new DOMMatrix().scale(scale));
  return p;
}
const pick = (pal: string[], v: number) => pal[Math.min(pal.length - 1, Math.max(0, Math.floor(v * pal.length)))];

export type GroundPalette = ReturnType<typeof groundPalette>;
export function groundPalette(night: boolean) {
  return night
    ? {
        grass: ["#173a2c", "#1c4433", "#215039", "#285b42"],
        flower: ["#5d4a7a", "#7a5a60", "#4c6a8a"],
        paver: ["#4c4f5c", "#555867", "#5e6272"],
        paverLine: "#363944",
        asphalt: ["#1f2430", "#232836", "#272d3b"],
        lane: "#c9b36e",
        kerb: "#6b7284",
        rock: ["#2c2b3a", "#34333f", "#3d3c4a", "#46455a"],
        lip: "#1f4a37",
        sand: ["#5d5447", "#665c4e"],
        wood: ["#4b3a2c", "#3e2f24", "#57442f"],
        canal: "#123a66",
        quay: "#4f5260",
      }
    : {
        grass: ["#5aa845", "#67b84f", "#74c457", "#83d061"],
        flower: ["#ffd23f", "#ff8fb1", "#ffffff"],
        paver: ["#d9cdb6", "#e3d8c3", "#ece3d1"],
        paverLine: "#c2b498",
        asphalt: ["#4e5461", "#555b68", "#5d6370"],
        lane: "#f5ecc3",
        kerb: "#e2ddd0",
        rock: ["#8c7a66", "#a08c76", "#b39f88", "#c4b19a"],
        lip: "#4e9a3d",
        sand: ["#e2c896", "#ebd3a5"],
        wood: ["#a8754a", "#8e6240", "#b98656"],
        canal: "#3aa7dc",
        quay: "#c9c1b1",
      };
}
const texCache = new Map<string, HTMLCanvasElement>();
function tex(key: string, size: number, paint: (x: number, y: number) => string) {
  let t = texCache.get(key);
  if (!t) texCache.set(key, (t = texture(size, paint)));
  return t;
}

function diamondPath(path: Path2D, i: number, j: number, inset = 0) {
  const { x, y } = tileTop(i, j);
  path.moveTo(x, y + inset);
  path.lineTo(x + TW / 2 - inset * 2, y + TH / 2);
  path.lineTo(x, y + TH - inset);
  path.lineTo(x - TW / 2 + inset * 2, y + TH / 2);
  path.closePath();
}
const isWater = (t: T) => t === T.Sea || t === T.Canal || t === T.Harbour;
const isPaved = (t: T | undefined) => t === T.Plaza || t === T.Path || t === T.Promenade;

export function paintGround(c: Ctx, city: City, night: boolean) {
  const pal = groundPalette(night);
  const k = night ? "n" : "d";
  const { g } = city;
  const at = (i: number, j: number) => g[i]?.[j] ?? T.Sea;
  const grass = tex("grass" + k, 96, (x, y) => {
    const n = noise(x / 12, y / 12, 8, 1) * 0.65 + noise(x / 4, y / 4, 24, 2) * 0.35;
    const r = rnd(x, y, 3);
    if (r > 0.992) return pick(pal.flower, rnd(x, y, 4));
    return pick(pal.grass, n * 0.9 + (r > 0.85 ? 0.15 : 0));
  });
  const pavers = tex("pav" + k, 32, (x, y) => {
    // Running-bond stones, 8 × 4 texels, with a darker joint.
    const row = Math.floor(y / 4),
      off = (row % 2) * 4;
    if (y % 4 === 0 || (x + off) % 8 === 0) return pal.paverLine;
    return pick(pal.paver, rnd(Math.floor((x + off) / 8), row, 5) * 0.9 + rnd(x, y, 6) * 0.1);
  });
  const asphalt = tex("asp" + k, 48, (x, y) => pick(pal.asphalt, noise(x / 3, y / 3, 16, 7) * 0.7 + rnd(x, y, 8) * 0.3));
  const rock = tex("rock" + k, 48, (x, y) => {
    const n = noise(x / 6, y / 3, 8, 9) * 0.7 + rnd(x, y, 10) * 0.3;
    return (y % 9 === 0 && rnd(x, y, 11) > 0.3) ? pal.rock[0] : pick(pal.rock, n);
  });
  const sand = tex("sand" + k, 32, (x, y) => pick(pal.sand, rnd(x, y, 12)));

  // 1. Cliff faces under the island edge (south-facing sides only are visible).
  c.save();
  c.fillStyle = pattern(c, rock);
  for (let i = 0; i < COLS; i++)
    for (let j = 0; j < ROWS; j++) {
      const t = at(i, j);
      if (isWater(t)) continue;
      const { x, y } = tileTop(i, j);
      const dep = (n: T) => (n === T.Sea ? SLAB : n === T.Harbour || n === T.Canal ? 18 : 0);
      const dR = dep(at(i + 1, j)),
        dL = dep(at(i, j + 1));
      if (dR) {
        c.beginPath();
        c.moveTo(x + TW / 2, y + TH / 2);
        c.lineTo(x, y + TH);
        c.lineTo(x, y + TH + dR);
        c.lineTo(x + TW / 2, y + TH / 2 + dR);
        c.closePath();
        c.fill();
        c.fillStyle = "rgba(0,0,0,0.22)";
        c.fill();
        c.fillStyle = pattern(c, rock);
      }
      if (dL) {
        c.beginPath();
        c.moveTo(x - TW / 2, y + TH / 2);
        c.lineTo(x, y + TH);
        c.lineTo(x, y + TH + dL);
        c.lineTo(x - TW / 2, y + TH / 2 + dL);
        c.closePath();
        c.fill();
      }
    }
  c.restore();

  // 2. One continuous grass surface for all land.
  const land = new Path2D();
  for (let i = 0; i < COLS; i++) for (let j = 0; j < ROWS; j++) if (!isWater(at(i, j))) diamondPath(land, i, j);
  c.fillStyle = pattern(c, grass);
  c.fill(land);
  // Grass lip hanging over the cliff edge
  c.strokeStyle = pal.lip;
  c.lineWidth = 3;
  for (let i = 0; i < COLS; i++)
    for (let j = 0; j < ROWS; j++) {
      if (isWater(at(i, j))) continue;
      const { x, y } = tileTop(i, j);
      if (isWater(at(i + 1, j))) {
        c.beginPath();
        for (let s = 0; s <= 8; s++) {
          const px = x + TW / 2 - (s * TW) / 16,
            py = y + TH / 2 + (s * TH) / 16 + 1 + (rnd(i * 9 + s, j, 13) > 0.6 ? 2 : 0);
          if (s) c.lineTo(px, py);
          else c.moveTo(px, py);
        }
        c.stroke();
      }
      if (isWater(at(i, j + 1))) {
        c.beginPath();
        for (let s = 0; s <= 8; s++) {
          const px = x - TW / 2 + (s * TW) / 16,
            py = y + TH / 2 + (s * TH) / 16 + 1 + (rnd(i, j * 9 + s, 14) > 0.6 ? 2 : 0);
          if (s) c.lineTo(px, py);
          else c.moveTo(px, py);
        }
        c.stroke();
      }
    }

  // 3. Canal and harbour quays: stone edges dropping to the water.
  const water = new Path2D();
  for (let i = 0; i < COLS; i++) for (let j = 0; j < ROWS; j++) if (at(i, j) === T.Canal) diamondPath(water, i, j);
  c.save();
  c.fillStyle = pal.canal;
  c.translate(0, 14);
  c.fill(water);
  c.restore();

  // 4. Pavements, paths, plazas and promenade as continuous paved areas.
  const paved = new Path2D();
  const promenade = new Path2D();
  for (let i = 0; i < COLS; i++)
    for (let j = 0; j < ROWS; j++) {
      const t = at(i, j);
      if (t === T.Promenade) diamondPath(promenade, i, j);
      else if (isPaved(t)) diamondPath(paved, i, j);
    }
  c.fillStyle = pattern(c, sand);
  c.fill(promenade);
  c.fillStyle = pattern(c, pavers);
  c.fill(paved);
  c.save();
  c.globalAlpha = 0.5;
  c.strokeStyle = pal.paverLine;
  c.lineWidth = 2;
  c.stroke(paved);
  c.restore();

  // 5. Roads: asphalt with kerbed pavements and continuous lane markings.
  const roads = new Path2D();
  for (let i = 0; i < COLS; i++) for (let j = 0; j < ROWS; j++) if (at(i, j) === T.Road) diamondPath(roads, i, j);
  c.fillStyle = pal.kerb;
  c.save();
  c.lineWidth = 10;
  c.strokeStyle = pal.kerb;
  c.stroke(roads);
  c.restore();
  c.fillStyle = pattern(c, asphalt);
  c.fill(roads);
  c.save();
  c.strokeStyle = pal.lane;
  c.lineWidth = 2.5;
  c.setLineDash([12, 12]);
  c.lineCap = "butt";
  for (const j of [6, 14]) {
    const a = tileCenter(1, j + 0.5),
      b = tileCenter(24.5, j + 0.5);
    c.beginPath();
    c.moveTo(a.x, a.y);
    c.lineTo(b.x, b.y);
    c.stroke();
  }
  for (const i of [6, 12]) {
    const a = tileCenter(i + 0.5, 1),
      b = tileCenter(i + 0.5, 20.5);
    c.beginPath();
    c.moveTo(a.x, a.y);
    c.lineTo(b.x, b.y);
    c.stroke();
  }
  c.setLineDash([]);
  // Zebra crossings at every junction approach
  c.fillStyle = pal.kerb;
  for (const i of [6, 12])
    for (const j of [6, 14]) {
      for (const [di, dj] of [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ]) {
        const ci = i + 0.5 + di * 0.62,
          cj = j + 0.5 + dj * 0.62;
        for (let s = -2; s <= 2; s++) {
          const p0 = tileCenter(ci + (dj ? s * 0.16 : 0), cj + (di ? s * 0.16 : 0));
          c.save();
          c.translate(p0.x, p0.y);
          c.transform(1, 0.5, di ? -1 : 1, di ? 0.5 : -0.5, 0, 0);
          c.globalAlpha = 0.85;
          c.fillRect(-1.5, -6, 3, 12);
          c.restore();
        }
      }
    }
  c.restore();

  // 6. Bridges: timber decks with stone parapets over the canal.
  for (let i = 0; i < COLS; i++)
    for (let j = 0; j < ROWS; j++) {
      if (at(i, j) !== T.Bridge) continue;
      const { x, y } = tileTop(i, j);
      c.fillStyle = pal.wood[1];
      c.beginPath();
      c.moveTo(x, y - 2);
      c.lineTo(x + TW / 2, y + TH / 2 - 2);
      c.lineTo(x, y + TH - 2);
      c.lineTo(x - TW / 2, y + TH / 2 - 2);
      c.closePath();
      c.fill();
      c.strokeStyle = pal.wood[2];
      c.lineWidth = 2;
      for (let s = 1; s < 8; s++) {
        c.beginPath();
        c.moveTo(x - TW / 2 + (s * TW) / 16, y - 2 + TH / 2 + (s * TH) / 16);
        c.lineTo(x + (s * TW) / 16, y - 2 + (s * TH) / 16);
        c.stroke();
      }
      c.fillStyle = pal.quay;
      c.fillRect(x - 2, y - 10, 4, 10);
      c.fillRect(x - 2, y + TH - 12, 4, 10);
    }

  // 7. Pier: planks on posts reaching into the harbour.
  for (let i = 0; i < COLS; i++)
    for (let j = 0; j < ROWS; j++) {
      if (at(i, j) !== T.Pier) continue;
      const cc = tileCenter(i + 0.5, j + 0.5);
      c.fillStyle = pal.wood[1];
      for (const [dx, dy] of [
        [-20, 4],
        [20, 14],
      ])
        c.fillRect(cc.x + dx - 2, cc.y + dy, 4, 18);
      c.save();
      c.translate(cc.x, cc.y);
      c.transform(1, 0.5, -0.32, 0.16, 0, 0);
      c.fillStyle = pal.wood[0];
      c.fillRect(-TW / 2, -16, TW, 32);
      c.fillStyle = pal.wood[2];
      for (let s = -TW / 2; s < TW / 2; s += 9) c.fillRect(s, -16, 2, 32);
      c.restore();
    }
}

/** Soft contact shadow under a building footprint, cast toward the bottom-right. */
export function buildingShadow(c: Ctx, cx: number, cy: number, night: boolean) {
  c.save();
  c.globalAlpha = night ? 0.45 : 0.28;
  const g = c.createRadialGradient(cx + 18, cy - 60, 20, cx + 18, cy - 60, 190);
  g.addColorStop(0, "#0b1328");
  g.addColorStop(1, "rgba(11,19,40,0)");
  c.fillStyle = g;
  c.beginPath();
  c.ellipse(cx + 18, cy - 70, 190, 95, 0, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

// ---------- vegetation as shaded, outlined pixel art ----------
const treeCache = new Map<string, HTMLCanvasElement>();
/** kind 0 round broadleaf, 1 cypress, 2 blossom, 3 pine, 4 flowering shrub */
export function treeSprite(kind: number, night: boolean, seed: number) {
  const key = kind + (night ? "n" : "d") + (seed % 4);
  const hit = treeCache.get(key);
  if (hit) return hit;
  const Wd = 28,
    Ht = 40;
  const pals = night
    ? [
        ["#0d2a1f", "#163a2a", "#1f4a35", "#2b5c42"],
        ["#0c261c", "#143425", "#1c4330", "#26553d"],
        ["#3a2240", "#53304f", "#6b3f62", "#875478"],
        ["#0c2620", "#13352b", "#1a4436", "#245444"],
        ["#20361f", "#2b4a29", "#6a4a6a", "#8a6a8a"],
      ]
    : [
        ["#2f6e2e", "#3e8a3a", "#56a84a", "#7cc65e"],
        ["#22562c", "#2e6d37", "#3d8645", "#58a35a"],
        ["#c35f8d", "#e07aa8", "#f59cc2", "#ffc6dd"],
        ["#1f5a3a", "#2a7049", "#36875a", "#4ea06e"],
        ["#3f7f35", "#55a046", "#ff8fb1", "#ffd23f"],
      ];
  const pal = pals[kind];
  const cv = document.createElement("canvas");
  cv.width = Wd;
  cv.height = Ht;
  const c = cv.getContext("2d")!;
  const img = c.createImageData(Wd, Ht);
  const put = (x: number, y: number, hex: string) => {
    if (x < 0 || y < 0 || x >= Wd || y >= Ht) return;
    const n = parseInt(hex.slice(1), 16),
      i = (y * Wd + x) * 4;
    img.data[i] = (n >> 16) & 255;
    img.data[i + 1] = (n >> 8) & 255;
    img.data[i + 2] = n & 255;
    img.data[i + 3] = 255;
  };
  // Canopy shape as a union of blobs; shade by a light from the upper left.
  const blobs: [number, number, number][] =
    kind === 1
      ? [
          [14, 10, 4],
          [14, 16, 5.5],
          [14, 23, 6],
          [14, 29, 5],
        ]
      : kind === 3
        ? [
            [14, 9, 3],
            [14, 15, 6],
            [14, 22, 8],
            [14, 28, 10],
          ]
        : kind === 4
          ? [
              [10, 30, 6],
              [18, 30, 6],
              [14, 26, 6],
            ]
          : [
              [14, 16, 9],
              [8, 20, 6.5],
              [20, 20, 6.5],
              [11, 11, 6],
              [17, 12, 6],
            ];
  const inside = (x: number, y: number) => blobs.some(([bx, by, r]) => (x - bx) ** 2 + ((y - by) * (kind === 3 ? 1.3 : 1)) ** 2 <= r * r);
  // Trunk
  if (kind !== 4)
    for (let y = 26; y < 38; y++)
      for (let x = 13; x < 16; x++) put(x, y, x === 13 ? (night ? "#4a3326" : "#8a5c3a") : night ? "#3a281e" : "#6b4429");
  for (let y = 0; y < Ht; y++)
    for (let x = 0; x < Wd; x++) {
      if (!inside(x, y)) continue;
      const edge = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
      if (edge) {
        put(x, y, night ? "#06100c" : "#163019");
        continue;
      }
      // light from upper-left, with dithering
      const lit = 1 - ((x - 6) / Wd + (y - 4) / Ht) * 0.9 + (rnd(x, y, seed) - 0.5) * 0.35;
      let tone = lit > 0.95 ? 3 : lit > 0.7 ? 2 : lit > 0.45 ? 1 : 0;
      if (kind === 4 && rnd(x, y, seed + 1) > 0.86) tone = 2 + Math.floor(rnd(x, y, 9) * 2);
      if (kind === 2 && rnd(x, y, seed + 2) > 0.93) {
        put(x, y, "#ffffff");
        continue;
      }
      put(x, y, pal[tone]);
    }
  c.putImageData(img, 0, 0);
  treeCache.set(key, cv);
  return cv;
}
export function drawTree2(c: Ctx, x: number, y: number, kind: number, s: number, night: boolean, t: number, seed: number) {
  const img = treeSprite(kind, night, seed);
  const k = 2.2 * s;
  // ground shadow toward bottom-right
  c.save();
  c.globalAlpha = night ? 0.35 : 0.22;
  c.fillStyle = "#0b1328";
  c.beginPath();
  c.ellipse(x + 6 * k * 0.5, y, 11 * k * 0.6, 4 * k * 0.6, 0, 0, Math.PI * 2);
  c.fill();
  c.restore();
  const sway = Math.sin(t * 0.8 + seed) * 0.02;
  c.save();
  c.translate(x, y);
  c.transform(1, 0, sway, 1, 0, 0);
  c.imageSmoothingEnabled = false;
  c.drawImage(img, -14 * k, -38 * k, 28 * k, 40 * k);
  c.restore();
}

/** Commit Square fountain: tiered stone basin with animated jets. */
export function drawFountain(c: Ctx, x: number, y: number, night: boolean, t: number) {
  const stone = night ? ["#5b5f6e", "#4a4e5c", "#6c7182"] : ["#e7dfd0", "#cfc4b0", "#f4eee3"];
  const water = night ? "#1e5a9a" : "#4cc3f0";
  // outer basin
  c.fillStyle = stone[1];
  c.beginPath();
  c.ellipse(x, y + 6, 62, 31, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = stone[0];
  c.beginPath();
  c.ellipse(x, y, 62, 31, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = water;
  c.beginPath();
  c.ellipse(x, y, 52, 25, 0, 0, Math.PI * 2);
  c.fill();
  // ripples
  c.strokeStyle = night ? "rgba(170,210,255,0.35)" : "rgba(255,255,255,0.6)";
  c.lineWidth = 1.5;
  for (let k = 0; k < 2; k++) {
    const u = (t * 0.5 + k * 0.5) % 1;
    c.globalAlpha = 1 - u;
    c.beginPath();
    c.ellipse(x, y, 12 + 38 * u, 6 + 18 * u, 0, 0, Math.PI * 2);
    c.stroke();
  }
  c.globalAlpha = 1;
  // pedestal and upper bowl
  c.fillStyle = stone[1];
  c.fillRect(x - 6, y - 28, 12, 28);
  c.fillStyle = stone[2];
  c.fillRect(x - 6, y - 28, 4, 28);
  c.fillStyle = stone[0];
  c.beginPath();
  c.ellipse(x, y - 28, 22, 9, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = water;
  c.beginPath();
  c.ellipse(x, y - 29, 17, 6, 0, 0, Math.PI * 2);
  c.fill();
  // jets
  c.strokeStyle = night ? "rgba(190,230,255,0.8)" : "rgba(255,255,255,0.92)";
  c.lineWidth = 1.6;
  for (let i = -3; i <= 3; i++) {
    const h = 26 + Math.sin(t * 3 + i) * 3;
    c.beginPath();
    c.moveTo(x, y - 34);
    c.quadraticCurveTo(x + i * 6, y - 34 - h, x + i * 12, y - 20);
    c.stroke();
  }
  if (night) {
    c.save();
    c.globalCompositeOperation = "lighter";
    const g = c.createRadialGradient(x, y - 10, 0, x, y - 10, 70);
    g.addColorStop(0, "rgba(80,200,255,0.35)");
    g.addColorStop(1, "rgba(80,200,255,0)");
    c.fillStyle = g;
    c.fillRect(x - 70, y - 80, 140, 140);
    c.restore();
  }
}
