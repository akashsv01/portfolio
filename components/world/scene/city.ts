type Brush = CanvasRenderingContext2D;
const { sin, cos, PI } = Math;
// The tram passes behind two tree canopies and stops at the plaza crossing.
export const street =
  "M593 358 Q607 350 622 358 L681 411 Q688 418 700 418 L851 418 Q861 418 867 411 L944 344 Q952 336 964 338 L982 341";
// One immutable route for every visit. Interpolate between samples instead
// of doing hundreds of synchronous SVG geometry calculations on each mount.
const segments = 96;
let streetPoints: DOMPoint[] | undefined;
export function buildStreet() {
  if (streetPoints) return streetPoints;
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", street);
  const length = path.getTotalLength();
  streetPoints = Array.from({ length: segments + 1 }, (_, i) =>
    path.getPointAtLength((i * length) / segments),
  );
  return streetPoints;
}
function traffic(c: Brush, t: number, samples: DOMPoint[], night: boolean) {
  c.save();
  c.beginPath();
  c.rect(607, 327, 357, 111);
  c.clip();
  // The upper edge of the lighthouse cap is in front of the west road.
  c.beginPath();
  c.rect(550, 300, 460, 160);
  c.ellipse(653, 423, 20, 21, 0, 0, 2 * PI);
  c.clip("evenodd");
  for (let i = 0; i < 2; i++) {
    const phase = (t / (i === 0 ? 38 : 29) + 0.19 + i * 0.53) % 1;
    const forward = phase < 0.5;
    const progress = (forward ? phase : 1 - phase) * 2;
    const u =
      progress < 0.43
        ? (progress * 0.5) / 0.43
        : progress < 0.51
          ? 0.5
          : 0.5 + ((progress - 0.51) * 0.5) / 0.49;
    const offset = segments * u;
    const idx = Math.min(segments - 1, Math.floor(offset));
    const a = samples[idx],
      b = samples[idx + 1];
    const dx = b.x - a.x,
      dy = b.y - a.y;
    c.save();
    c.translate(a.x + dx * (offset - idx), a.y + dy * (offset - idx));
    c.rotate(Math.atan2(dy, dx));
    c.translate(0, forward ? 3.6 : -3.4);
    c.scale(forward ? 1 : -1, 1);
    const r = i ? 6 : 9;
    c.globalAlpha = Math.min(
      1,
      Math.max(0, (a.x - 609) / 10),
      Math.max(0, (964 - a.x) / 10),
    );
    c.fillStyle = "#1e2335";
    c.fillRect(-r, -2, r * 2, 6);
    c.fillStyle = i ? "#c53632" : "#1286a4";
    c.fillRect(-r, -4, r * 2, 6);
    c.fillStyle = night ? "#ffdd8f" : "#193750";
    c.fillRect(-r + 1, -3, 2 * r - 2, 4);
    c.fillStyle = i ? "#ff764f" : "#ffffec";
    c.fillRect(-r + 3, -5, 2 * r - 6, 4);
    c.fillStyle = "#fff6b0";
    c.fillRect(r - 1, 0, 2, 1.7);
    if (night) {
      c.fillStyle = "#ffe6a355";
      c.beginPath();
      c.moveTo(r, 0);
      c.lineTo(r + 10, -2);
      c.lineTo(r + 10, 3);
      c.fill();
    }
    c.restore();
  }
  c.restore();
}
function glow(
  c: Brush,
  x: number,
  y: number,
  r: number,
  color: string,
  alpha: number,
) {
  c.save();
  c.globalAlpha = alpha;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, "transparent");
  c.fillStyle = g;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
  c.restore();
}
function gulls(c: Brush, t: number, night: boolean) {
  const x = ((t * 22 + 620) % 1460) - 120;
  for (let i = 0; i < 4; i++) {
    const y = 68 + i * 7 + 14 * sin(0.35 * t + i * 0.54),
      wing = 2.4 * sin(3.6 * t + i) + 1;
    const bx = x - i * 15;
    c.strokeStyle = night ? "#a5cfff94" : "#ffffffed";
    c.lineWidth = 1.25;
    c.beginPath();
    c.moveTo(bx - 6, y - wing);
    c.quadraticCurveTo(bx - 2, y - 2, bx, y + 1);
    c.quadraticCurveTo(bx + 2, y - 3, bx + 6, y - wing);
    c.stroke();
  }
}
function plaza(c: Brush, t: number, night: boolean) {
  c.save();
  for (let i = 0; i < 3; i++) {
    const x = [764, 787, 798][i],
      y = 313 + 13 * sin(0.46 * t + 2.43 * i);
    c.fillStyle = ["#234063", "#b44031", "#1f6452"][i];
    c.fillRect(x - 1, y, 2.2, 4);
    c.fillStyle = "#633e32";
    c.fillRect(x - 0.8, y - 2, 1.7, 2);
    c.fillStyle = "#283855";
    c.fillRect(x - 1, y + 4, 1, 1.6 + sin(t * 9));
    c.fillRect(x + 0.4, y + 4, 1, 1.6 - sin(t * 9));
  }
  c.lineWidth = 0.95;
  for (let i = -4; i <= 4; i++) {
    const h = 20 - 2 * Math.abs(i) + sin(t * 3 + i) * 2;
    c.strokeStyle = night ? "#94f2ff" : "#f0ffff";
    c.globalAlpha = 0.6 + 0.22 * cos(t * 2.4 + i);
    c.beginPath();
    c.moveTo(777, 335);
    c.quadraticCurveTo(777 + i * 4, 328 - h, 777 + i * 6, 357);
    c.stroke();
    const u = (t * 1.5 + i * 0.13) % 1;
    c.fillStyle = "white";
    c.fillRect(
      777 + i * 6 * u,
      335 + 22 * u * u - h * 1.6 * u * (1 - u),
      1.55,
      1.5,
    );
  }
  c.strokeStyle = "#fff";
  c.globalAlpha = 0.52;
  for (let i = 0; i < 2; i++) {
    const u = (t * 0.73 + i * 0.5) % 1;
    c.beginPath();
    c.ellipse(777, 357, 13 + 23 * u, 2 + 6 * u, 0, 0, PI * 2);
    c.stroke();
  }
  c.restore();
}
export function city(
  c: Brush,
  t: number,
  night: boolean,
  road: DOMPoint[],
  compact: boolean,
) {
  traffic(c, t, road, night);
  plaza(c, t, night);
  if (!compact) gulls(c, t, night);
  const pulse = (sin(t * 2) + 1) * 0.5;
  glow(c, 1002, 11, 7, "#ff4139", pulse);
  glow(c, 526, 156, 20, "#b242ff", 0.24 + pulse * 0.36);
  glow(c, 519, 264, 23, "#35ffff", 0.32 + 0.21 * cos(t * 2.7));
  if (night) {
    for (let i = 0; i < 6; i++) {
      c.fillStyle =
        "rgba(255,207,121," + (0.32 + 0.28 * sin(t * 0.6 + i * 8)) + ")";
      c.fillRect(940 + (i % 3) * 9, 96 + Math.floor(i / 3) * 15, 6, 5);
    }
    const theta = 2.96 + 0.56 * sin(t * 0.38);
    c.save();
    c.translate(653, 422);
    c.rotate(theta);
    const beam = c.createLinearGradient(0, 0, 400, 0);
    beam.addColorStop(0, "#fff0acb0");
    beam.addColorStop(0.4, "#ffedb12b");
    beam.addColorStop(1, "#ffefc000");
    c.fillStyle = beam;
    c.beginPath();
    c.moveTo(0, -2);
    c.lineTo(409, -27);
    c.lineTo(409, 27);
    c.lineTo(0, 2);
    c.fill();
    c.restore();
    glow(c, 777, 352, 32, "#0cffff", 0.27 + 0.1 * sin(3 * t));
  }
  glow(c, 653, 422, night ? 19 : 9, "#fff2ac", 0.66 + 0.3 * sin(t * 1.75));
}
