/**
 * Project City water: two tileable noise layers at different scales drifting
 * in different directions (organic swell instead of repeated line marks),
 * specular glints, breathing foam along the coast and quays, and warm light
 * reflections at night.
 */
import { COLS, ROWS, TW, TH, SLAB, T, tileTop, tileCenter, CITY_H, type City } from "@/lib/projectCity";

type Ctx = CanvasRenderingContext2D;
const rnd = (x: number, y: number, s: number) => {
  const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
  return v - Math.floor(v);
};
function noise(x: number, y: number, period: number, seed: number) {
  const xi = Math.floor(x),
    yi = Math.floor(y),
    xf = x - xi,
    yf = y - yi;
  const h = (a: number, b: number) => rnd(((a % period) + period) % period, ((b % period) + period) % period, seed);
  const s = (t: number) => t * t * (3 - 2 * t);
  const top = h(xi, yi) + (h(xi + 1, yi) - h(xi, yi)) * s(xf);
  const bot = h(xi, yi + 1) + (h(xi + 1, yi + 1) - h(xi, yi + 1)) * s(xf);
  return top + (bot - top) * s(yf);
}
const cache = new Map<string, HTMLCanvasElement>();
/** Ripple crests: contour lines of stretched noise, so waves read as thin organic strokes. */
function swell(night: boolean, layer: number) {
  const key = (night ? "n" : "d") + layer;
  const hit = cache.get(key);
  if (hit) return hit;
  const S = 128;
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const c = cv.getContext("2d")!;
  const img = c.createImageData(S, S);
  const crest = night ? [170, 205, 255] : [255, 255, 255];
  const shade = night ? [0, 6, 24] : [12, 80, 140];
  const sx = layer ? 16 : 32,
    sy = layer ? 4 : 6;
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const n = noise(x / sx, y / sy, S / sx, layer + 1) * 0.75 + noise(x / (sx / 2), y / (sy / 2), (S * 2) / sx, layer + 7) * 0.25;
      const i = (y * S + x) * 4;
      const v = (n * 5) % 1; // repeating contour bands
      if (v < 0.09) img.data.set([...crest, layer ? 110 : 150], i);
      else if (v < 0.16) img.data.set([...crest, 45], i);
      else if (v > 0.9) img.data.set([...shade, 38], i);
    }
  c.putImageData(img, 0, 0);
  cache.set(key, cv);
  return cv;
}
export function paintSea(
  c: Ctx,
  city: City,
  night: boolean,
  t: number,
  view: { x0: number; y0: number; x1: number; y1: number },
  lite: boolean,
) {
  const deep = night ? ["#06132e", "#0b2550"] : ["#1f7fc4", "#47b6e6"];
  const g = c.createLinearGradient(0, 0, 0, CITY_H);
  g.addColorStop(0, deep[0]);
  g.addColorStop(1, deep[1]);
  c.fillStyle = g;
  c.fillRect(view.x0, view.y0, view.x1 - view.x0, view.y1 - view.y0);
  // Shallow water glow around the island
  c.save();
  c.globalAlpha = night ? 0.12 : 0.22;
  c.fillStyle = night ? "#1e5a8a" : "#7fe0f0";
  for (let i = 0; i < COLS; i++)
    for (let j = 0; j < ROWS; j++) {
      const tt = city.g[i][j];
      if (tt === T.Sea || tt === T.Harbour) continue;
      const { x, y } = tileTop(i, j);
      c.beginPath();
      c.ellipse(x, y + TH / 2 + SLAB, TW * 0.9, TH * 0.9, 0, 0, Math.PI * 2);
      c.fill();
    }
  c.restore();
  // Two swell layers drifting in different directions
  const layers = lite ? [0] : [0, 1];
  for (const L of layers) {
    const tex = swell(night, L);
    const p = c.createPattern(tex, "repeat")!;
    const sx = L ? -t * 9 : t * 14,
      sy = L ? t * 3 : t * 5;
    p.setTransform(new DOMMatrix().translate(sx, sy).scale(L ? 2 : 3, L ? 2 : 3));
    c.fillStyle = p;
    c.globalAlpha = night ? (L ? 0.35 : 0.55) : L ? 0.45 : 0.7;
    c.fillRect(view.x0, view.y0, view.x1 - view.x0, view.y1 - view.y0);
  }
  c.globalAlpha = 1;
  // Specular glints toward the light (upper left by day, the moon at night)
  if (!lite) {
    c.fillStyle = night ? "rgba(220,235,255,0.75)" : "rgba(255,255,255,0.95)";
    const step = 60;
    for (let gx = Math.floor(view.x0 / step); gx <= view.x1 / step; gx++)
      for (let gy = Math.floor(view.y0 / step); gy <= view.y1 / step; gy++) {
        const r = rnd(gx, gy, 21);
        const life = Math.sin(t * (0.7 + r) + r * 40);
        if (life < 0.92) continue;
        const x = gx * step + r * step,
          y = gy * step + rnd(gx, gy, 22) * step;
        c.globalAlpha = (life - 0.92) * 12;
        c.fillRect(x, y, 6, 2);
        c.fillRect(x + 2, y - 1, 2, 4);
      }
    c.globalAlpha = 1;
  }
}

/** Foam where water meets cliffs and quays, breathing with the swell. */
export function paintFoam(c: Ctx, city: City, night: boolean, t: number) {
  const foam = night ? "rgba(180,215,255," : "rgba(255,255,255,";
  for (let i = 0; i < COLS; i++)
    for (let j = 0; j < ROWS; j++) {
      const tt = city.g[i][j];
      if (tt === T.Sea || tt === T.Canal || tt === T.Harbour || tt === T.Pier) continue;
      const { x, y } = tileTop(i, j);
      const R = city.g[i + 1]?.[j],
        L = city.g[i]?.[j + 1];
      const edge = (side: number, nb: T | undefined) => {
        if (nb !== undefined && nb !== T.Sea && nb !== T.Harbour) return;
        const depth = nb === T.Harbour ? 18 : SLAB;
        const phase = Math.sin(t * 1.1 + i * 0.9 + j * 1.3 + side);
        const reach = 3 + (phase + 1) * 4;
        for (let s = 0; s < 6; s++) {
          const u = s / 6;
          const px = side ? x + TW / 2 - u * (TW / 2) : x - TW / 2 + u * (TW / 2);
          const py = y + TH / 2 + u * (TH / 2) + depth + reach * 0.6;
          const a = 0.35 + 0.45 * Math.max(0, Math.sin(t * 1.6 + s + i * 2 + j));
          c.fillStyle = foam + a + ")";
          c.fillRect(px - 6 + (side ? 2 : -2) * phase, py, 9 + rnd(i * 7 + s, j, side) * 6, 2);
          if (rnd(i, j * 5 + s, side + 3) > 0.6) c.fillRect(px - 2, py + 4 + phase * 2, 4, 2);
        }
      };
      edge(1, R);
      edge(0, L);
    }
}

/** Canal current and harbour shimmer. */
export function paintCanal2(c: Ctx, city: City, night: boolean, t: number) {
  c.save();
  c.fillStyle = night ? "rgba(150,200,255,0.35)" : "rgba(255,255,255,0.55)";
  for (let i = 0; i < COLS; i++)
    for (let j = 0; j < ROWS; j++) {
      const tt = city.g[i][j];
      if (tt !== T.Canal && tt !== T.Harbour) continue;
      const cc = tileCenter(i + 0.5, j + 0.5);
      for (let k = 0; k < 3; k++) {
        const u = ((t * 0.12 + k / 3 + rnd(i, j, k) * 0.3) % 1) - 0.5;
        const a = 1 - Math.abs(u) * 2;
        c.globalAlpha = a * 0.8;
        c.fillRect(cc.x - 10 + u * 60, cc.y + 12 + u * 30 + (k - 1) * 8, 10, 2);
      }
    }
  c.restore();
}

/** Night: lamps and windows mirrored as broken vertical streaks on the water. */
export function paintReflections(c: Ctx, lights: { x: number; y: number }[], t: number) {
  c.save();
  c.globalCompositeOperation = "lighter";
  for (const l of lights) {
    for (let k = 0; k < 6; k++) {
      const wob = Math.sin(t * 2.4 + k * 1.3 + l.x * 0.01) * 3;
      c.fillStyle = `rgba(255,200,120,${0.28 - k * 0.04})`;
      c.fillRect(l.x - 4 + wob, l.y + k * 6, 8 - k, 3);
    }
  }
  c.restore();
}
