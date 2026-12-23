import { intersections, roads, plaza, buildCity, pierRoute } from "@/lib/projectCity";
import { drawGuide, facingFor } from "../engine/guide";
type Ctx = CanvasRenderingContext2D;
const { sin, cos, PI } = Math;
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
  quad(
    [up(r1, Hh + 4), up(r2, Hh + 4), up(r3, Hh + 4), up(r4, Hh + 4)],
    shadeHex(color, 0.15),
  );
  quad(
    [up(r2, Hh), up(r3, Hh), up(r3, Hh + 4), up(r2, Hh + 4)],
    night ? "#ffe9a8" : "#2b3d55",
  );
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
    Math.round(
      Math.min(255, Math.max(0, k < 0 ? v * (1 + k) : v + (255 - v) * k)),
    );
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
  moving = true,
) {
  // A split wake follows the hull. A moored boat only casts a reflection.
  const bx = -cos(angle),
    by = -sin(angle) * 0.5;
  c.save();
  c.strokeStyle = night ? "rgba(170,210,255,0.5)" : "rgba(255,255,255,0.85)";
  c.translate(x,y);
  c.rotate(Math.atan2(sin(angle)*0.5,cos(angle)));
  c.fillStyle=night?"#051126":"#063457";
  c.globalAlpha=.29;
  c.beginPath();
  c.ellipse(0,5*size,21*size,6*size,0,0,Math.PI*2);
  c.fill();
  if (moving) {
    for (const side of [-1,1]){
      c.beginPath();
      c.globalAlpha=.32;
      c.lineWidth=1.6*size;
      c.moveTo(-4*size,side*4*size);
      c.quadraticCurveTo(-24*size,side*(8+sin(t*1.8))*size,-54*size,side*(12+.8*cos(t))*size);
      c.stroke();
    }
  }
  c.restore();
  c.save();
  c.strokeStyle = night ? "#b0dfff" : "#fff";
  for (let k = 1; k <= 6 && moving; k++) {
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

/** Every moving actor follows a measured polyline, in world units per second. */
function circuit(indices: number[]) {
  const path = indices.map((i) => intersections[i]);
  const segments = path.map(([x, y], i) => {
    const [x2, y2] = path[(i + 1) % path.length];
    return { x, y, dx: x2 - x, dy: y2 - y, len: Math.hypot(x2 - x, y2 - y) };
  });
  const sum = segments.reduce((n, s) => n + s.len, 0);
  return (distance: number) => {
    let left = distance % sum;
    for (const s of segments) {
      if (left < s.len)
        return {
          ...s,
          x: s.x + (s.dx * left) / s.len,
          y: s.y + (s.dy * left) / s.len,
        };
      left -= s.len;
    }
    return segments[0];
  };
}
const outer = circuit(roads[0].slice(1, -1).concat([2]));
const center = circuit([3, 25, 43, 26, 19, 40, 48, 49, 20, 21, 22, 23, 24, 2]);
const boardwalk = circuit([20, 17, 18, 19, 40, 48, 49]);
const loops = [outer, center, boardwalk];
const cars = ["#ae3834", "#2661a1", "#e6b53e", "#fbf5df"];
function drawEventPier(c:Ctx,night:boolean){
  c.save();
  c.lineJoin="round";c.lineCap="round";
  c.beginPath();
  for (const i of pierRoute) c.lineTo(...intersections[i]);
  const bands: [number,string][]=[[48,"#001d3f65"],[43,night?"#101d34":"#724b33"],[38,night?"#576581":"#f5cf87"],[32,night?"#283754":"#b9865d"],[30,night?"#394862":"#e0b47f"]];
  for(const [w,color] of bands){c.lineWidth=w;c.strokeStyle=color;c.stroke()}
  c.lineWidth=1.3;
  c.setLineDash([2,8]);c.lineWidth=30;c.strokeStyle=night?"#1a26485c":"#7c492552";c.stroke();c.setLineDash([]);
  for(let k=1;k<pierRoute.length;k++){
   const [x,y]=intersections[pierRoute[k-1]], [a,b]=intersections[pierRoute[k]];
   const d=Math.hypot(a-x,b-y);
   for(let t=18;t<d;t+=42)for(const side of [-18,18]){
    const px=x+(t*(a-x)-side*(b-y))/d,py=y+(t*(b-y)+side*(a-x))/d;
    c.fillStyle=night?"#091225":"#6d4332";
    c.fillRect(px-2.5,py-10,5,13);
    c.fillStyle=night?"#ffda96":"#fff1be";
    c.fillRect(px-3.5,py-12,7,4);
   }
  }
  c.restore();
}
export function activity(c: Ctx, t: number, night: boolean, low: boolean) {
  drawEventPier(c, night);
  const [x, y] = plaza;
  c.save();
  c.translate(x, y);
  c.strokeStyle = night ? "#8eeaffaa" : "#f1fffdbe";
  c.lineWidth = 2.3;
  for (let j = -4; j <= 4; j++) {
    c.beginPath();
    c.moveTo(0, -71);
    c.quadraticCurveTo(
      j * 8,
      -93 + 3 * sin(t * 2 + j),
      j * 11,
      3 + 10 * cos(j),
    );
    c.stroke();
  }
  c.restore();
  for (let j = 0; j < 4; j++) {
    const car = outer(t * 72 + 565 + j * 1390);
    c.save();
    c.translate(car.x, car.y);
    c.scale(1, 0.6);
    c.rotate(Math.atan2(car.dy / 0.6, car.dx) - 0.78);
    c.scale(1.15, 2);
    drawCar(c, 0, 0, 0, cars[j], night);
    c.restore();
  }
  for (let j = 0; j < (low ? 5 : 10); j++) {
    const a = loops[j % 3](t * (22 + (j % 4)) + 232 * j);
    const l = Math.max(1, a.len);
    c.save();
    c.filter = j % 3 === 0 ? "none" : "hue-rotate(" + ((j * 78) % 240) + "deg)";
    drawGuide(
      c,
      a.x - (a.dy / l) * 24,
      a.y + (a.dx / l) * 24,
      23,
      facingFor(a.dx, a.dy, "e"),
      "walk",
      Math.floor(t * 7 + j * 3) % 8,
      night,
      0,
    );
    c.restore();
  }
}
export function architecturalLights(c: Ctx, t: number, night: boolean) {
  const { buildings } = buildCity();
  for (const [i, b] of buildings.entries()) {
    if (i === 0 || i === 1 || i === 5 || i === 6) {
      c.save();
      const h = b.span * (i === 0 ? 0.66 : i === 1 ? 0.89 : 0.9);
      c.translate(b.x, b.y - h);
      c.globalAlpha = 0.25 + 0.22 * sin(t * 2 + i);
      const glow = c.createRadialGradient(0, 0, 0, 0, 0, 17);
      glow.addColorStop(0, night ? "#ffdb8b" : "#fff");
      glow.addColorStop(1, "#fff0");
      c.fillStyle = glow;
      c.fillRect(-18, -18, 36, 36);
      c.restore();
    }
  }
}
