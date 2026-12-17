import { shore, CITY_W, CITY_H } from "@/lib/projectCity";
import { drawBoat } from "./render";
type Ctx = CanvasRenderingContext2D;
const { sin, cos } = Math;
function trace(c: Path2D, points: number[][], rise = 0) {
  c.moveTo(points[0][0], points[0][1] + rise);
  for (const [x, y] of points) c.lineTo(x, y + rise);
  c.closePath();
}
export function openWater() {
  const mask = new Path2D();
  mask.rect(-1500, -1500, CITY_W + 3000, CITY_H + 3000);
  trace(mask, shore, 49);
  // Exclude the pier decks & bridge too. The bay is visible under its arch.
  return { mask };
}
export function tide(
  c: Ctx,
  t: number,
  night: boolean,
  lite: boolean,
  { mask }: ReturnType<typeof openWater>,
) {
  c.save();
  c.clip(mask, "evenodd");
  const noDock = (x: number, y: number) =>
    !((x > 1100 && x < 1590 && y < 1290) || (x > 1850 && x < 2270 && y < 1190));
  c.lineCap = "round";
  // Short wind waves and longer swells move at different speeds and angles.
  for (let i = 0; i < (lite ? 380 : 910); i++) {
    const a = i * 37,
      b = i * 1.14,
      h = ((a * 13) % 1890) - 180;
    const x = ((i * 953 + t * (6 + 4 * cos(a))) % 2900) - 240;
    const y = h + 6 * sin(t * 0.66 + x * 0.014 + b) + 2.1 * sin(i + t * 1.1);
    if (!noDock(x, y) || (y < 500 && x > 525 && x < 1650)) continue;
    const width = 16 + 12 * cos(i * 7.3) + 4 * sin(b + t * 0.95);
    c.strokeStyle = night ? "#79caff" : "#c2fbff";
    c.globalAlpha = (night ? 0.16 : 0.2) * (1 + 0.9 * cos(i + t * 0.9));
    c.lineWidth = 0.8 + 0.9 * (1 + cos(i * 23));
    c.beginPath();
    c.moveTo(x, y);
    c.bezierCurveTo(
      x + width * 0.4,
      y - 2.7,
      x + width * 0.7,
      y + 1,
      x + width,
      y + 2 * sin(t + i),
    );
    c.stroke();
  }
  for (let k = 0; k < shore.length; k++) {
    const [x, y] = shore[k],
      [u, v] = shore[(k + 1) % shore.length];
    if (y < 520 || !noDock(x, y)) continue;
    for (let j = 0; j < 11; j++) {
      const f = j / 11,
        phase = k * 7.1 + j * 0.32 + t * 1.3,
        dx = x + (u - x) * f,
        dy = y + (v - y) * f;
      c.globalAlpha = 0.26 + 0.24 * sin(phase);
      c.fillStyle = night ? "#88dcfc" : "#ffffff";
      c.fillRect(
        dx + cos(phase) * 7,
        dy + 53 + sin(phase) * 4,
        6 + 3 * sin(phase * 2),
        2,
      );
      if (night) {
        c.fillStyle = k % 2 ? "#ffd479" : "#87c7ff";
        c.fillRect(dx + 5 * cos(t + j), dy + 72 + sin(t + j) * 26, 9, 1.9);
      }
    }
  }
  c.restore();
  // Moored launch, small passenger ferry in the north channel and a returning skiff.
  drawBoat(c, 1460 + sin(t * 0.61) * 2, 1222, 0.45, 1.8, "#c24524", night, t);
  drawBoat(
    c,
    ((t * 26 + 1000) % 2910) - 230,
    115 + sin(t * 0.2) * 7,
    0.01,
    1.66,
    "#c48b27",
    night,
    t,
  );
  drawBoat(
    c,
    2650 - ((t * 32 + 980) % 2950),
    1360 + 103 * sin(((t * 32 + 980) / 2950) * 3.14),
    Math.PI,
    2.15,
    "#197c9c",
    night,
    t,
  );
}
