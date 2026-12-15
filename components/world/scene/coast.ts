// Coordinates are in the same 1200 x 675 space as the landmark polygons.
export type Point = readonly [number, number];
export const coast: Point[] = [
  [0, 137],
  [401, 137],
  [375, 203],
  [327, 246],
  [316, 259],
  [362, 277],
  [319, 317],
  [273, 367],
  [267, 374],
  [340, 404],
  [269, 452],
  [309, 467],
  [297, 499],
  [337, 524],
  [416, 550],
  [462, 568],
  [492, 566],
  [517, 558],
  [529, 575],
  [581, 597],
  [650, 614],
  [738, 626],
  [789, 609],
  [853, 614],
  [909, 592],
  [978, 589],
  [982, 556],
  [1067, 566],
  [1170, 520],
  [1200, 500],
];
export const foam: Point[][] = [
  [
    [325, 259],
    [346, 266],
    [368, 273],
  ],
  [
    [270, 372],
    [302, 384],
    [337, 398],
  ],
  [
    [270, 453],
    [291, 458],
    [320, 470],
  ],
  [
    [299, 499],
    [337, 517],
    [391, 539],
  ],
  [
    [383, 536],
    [418, 545],
    [458, 564],
    [493, 562],
    [518, 554],
  ],
  [
    [526, 567],
    [565, 585],
    [609, 600],
    [672, 612],
    [733, 623],
  ],
  [
    [1085, 552],
    [1128, 539],
    [1176, 515],
    [1199, 497],
  ],
];
const { sin, cos, PI } = Math;
type Brush = CanvasRenderingContext2D;
function boat(ctx: Brush, t: number, night: boolean, sail: boolean) {
  // Two separate shipping lanes enter and leave the frame over open water.
  const u = (t / (sail ? 72 : 59) + (sail ? 0.42 : 0.326)) % 1;
  const x = sail ? -56 + 286 * sin(u * PI) : u * 1360 - 80;
  const y = sail
    ? 254 + 508 * u
    : 505 + 155 * (0.5 - 0.5 * cos(Math.min(1, u * 1.55) * PI));
  const direction = cos(u * PI);
  const heading = sail && direction < 0 ? -1 : 1;
  ctx.save();
  ctx.translate(x, y + sin(2 * t) * 0.8);
  ctx.scale(
    heading * (sail ? 0.22 + 0.62 * Math.abs(direction) : 0.9),
    sail ? 0.82 : 0.9,
  );
  // Split wake follows the tangent of the route.
  const slope = sail
    ? 1.12
    : Math.max(0, 0.28 * sin(Math.min(1, u * 1.55) * PI));
  ctx.lineWidth = 1;
  for (let i = 0; i < 44; i++) {
    const d = (i * 3.7 + t * 16) % 59;
    const f = 1 - d / 59;
    ctx.globalAlpha = f * 0.79;
    ctx.strokeStyle = night ? "#72cbff" : "#e6ffff";
    ctx.beginPath();
    const xx = -14 - d,
      yy =
        1 -
        d * slope +
        (i % 2 ? 1 : -1) * (d * 0.135 + sin(i + d * 0.35) * 1.8);
    ctx.moveTo(xx, yy);
    ctx.lineTo(xx + 3 + f * 3, yy + slope * 4);
    ctx.stroke();
  }
  for (let i = 0; i < 9; i++) {
    ctx.globalAlpha = 0.45 - i * 0.045;
    ctx.fillStyle = night ? "#ffd67b" : "#d4fcff";
    ctx.fillRect(-9 + 3 * sin(i * 2 + t * 3), 4 + i * 1.7, 16 - i, 1);
  }
  ctx.globalAlpha = 1;
  ctx.rotate(0.04 * sin(t * 1.5) + (sail ? -0.08 : 0.07));
  ctx.fillStyle = "#033459";
  ctx.beginPath();
  ctx.moveTo(-19, -6);
  ctx.lineTo(22, -7);
  ctx.lineTo(13, 2);
  ctx.lineTo(-13, 2);
  ctx.fill();
  ctx.fillStyle = "#ea654a";
  ctx.fillRect(-13, 0, 26, 2);
  ctx.fillStyle = night ? "#bcd6fc" : "#fff8ed";
  ctx.fillRect(-18, -8, 38, 3);
  if (sail) {
    ctx.fillRect(-2, -43, 1.4, 37);
    ctx.beginPath();
    ctx.moveTo(-4, -40);
    ctx.lineTo(-4, -11);
    ctx.lineTo(-18, -11);
    ctx.fill();
    ctx.fillStyle = night ? "#688ed0" : "#c2d7ef";
    ctx.beginPath();
    ctx.moveTo(1, -38);
    ctx.lineTo(1, -11);
    ctx.lineTo(15, -13);
    ctx.fill();
  } else {
    ctx.fillRect(-14, -14, 26, 7);
    ctx.fillRect(-10, -19, 16, 6);
    ctx.fillRect(-6, -26, 1, 9);
    ctx.fillStyle = night ? "#ffcf76" : "#1a5d8c";
    for (let i = 0; i < 6; i++) ctx.fillRect(-12 + i * 4, -12, 3, 3);
    ctx.fillRect(-9, -18, 13, 3);
    ctx.fillStyle = "#f5513c";
    ctx.fillRect(-12, -20, 19, 2);
  }
  ctx.restore();
}
export function ocean(
  ctx: Brush,
  t: number,
  night: boolean,
  compact: boolean,
  mask: Path2D,
) {
  ctx.save();
  ctx.clip(mask);
  currents(ctx, t, night, compact);
  // Directional wave trains. Their two varying phases never shift the underlying painting.
  for (let row = 0; row < 48; row++) {
    const y = 154 + row * 11.1;
    const wavelength = 12 + y * 0.042;
    const phase = t * 0.83 + row * 4;
    for (let i = 0; i < (compact ? 10 : 17); i++) {
      const x = ((i * 101 + row * 45 + t * 5.2) % 1280) - 60;
      if (x > 360 && y < 528) continue;
      const h = sin(x * 0.028 + phase) + sin(row + 0.39 * t);
      const yy = y + 2.7 * h,
        dx = wavelength * (0.9 + 0.35 * sin(t * 0.86 + row + i));
      ctx.strokeStyle = night ? "#54befd" : "#c1faff";
      ctx.globalAlpha = (night ? 0.11 : 0.17) + 0.055 * cos(i + phase);
      ctx.lineWidth = 0.7 + row * 0.015;
      ctx.beginPath();
      ctx.moveTo(x, yy);
      ctx.quadraticCurveTo(
        x + dx * 0.51,
        yy + 2 * sin(t + row),
        x + dx,
        yy - 1.1,
      );
      ctx.stroke();
      if (h > 1.12) {
        ctx.globalAlpha = (h - 1.12) * 0.78;
        ctx.fillStyle = night ? "#94e9ff" : "#fff";
        ctx.fillRect(x + dx * 0.5, yy, 3 + h, 1.1);
      }
    }
  }
  ctx.globalAlpha = 1;
  if (night) {
    for (const [x, y, len] of [
      [653, 610, 65],
      [819, 608, 58],
      [883, 582, 58],
      [1014, 554, 86],
      [1117, 539, 54],
      [101, 136, 350],
    ]) {
      for (let i = 0; i < 32; i++) {
        const u = (i / 32 + t * 0.08) % 1;
        ctx.globalAlpha = (1 - u) * (0.32 + 0.22 * sin(t * 2.3 + i));
        ctx.fillStyle = x === 101 ? "#89c5ff" : "#ffe2a2";
        const size = (x === 101 ? 23 : 5) + u * 13;
        ctx.fillRect(
          x + size * sin(i * 7 + t) - size * 0.6,
          y + len * u,
          size * 1.35,
          1 + u,
        );
      }
    }
  }
  ctx.restore();
  ctx.save();
  ctx.lineCap = "round";
  // Hand-traced rock edges are separate from the conservative open-water mask.
  for (const [j, chain] of foam.entries()) {
    for (let i = 1; i < chain.length; i++) {
      const [a, b] = chain[i - 1],
        [x, y] = chain[i];
      const phase = t * 1.26 + j * 3 + i;
      for (let n = 0; n < 7; n++) {
        const k = n / 7,
          crest = cos(phase + k * 2.7);
        ctx.strokeStyle = night ? "#75e7ff" : "#e0ffff";
        ctx.globalAlpha = 0.12 + 0.46 * (1 + crest) * 0.5;
        ctx.lineWidth = 1.3 + 0.7 * crest;
        ctx.beginPath();
        ctx.moveTo(a + (x - a) * k, b + (y - b) * k + 4 - 3 * crest);
        ctx.lineTo(
          a + (x - a) * (k + 0.105),
          b + (y - b) * (k + 0.105) + 3 - 3 * crest,
        );
        ctx.stroke();
      }
    }
  }
  ctx.restore();
  boat(ctx, t, night, false);
  boat(ctx, t, night, true);
}
function currents(c: Brush, t: number, night: boolean, compact: boolean) {
  c.save();
  c.lineCap = "round";
  const step = compact ? 23 : 14;
  // Broad, translucent swells carry the small crests. The near field moves faster.
  for (let y = 205; y < 702; y += step) {
    const near = (y - 160) / 540;
    const phase = t * (0.44 + near * 0.29) + y * 0.037;
    const end = y < 534 ? 361 : 1210;
    c.beginPath();
    for (let x = 0; x <= end; x += 20) {
      const offset =
        sin(x * 0.016 - phase) * 5 + cos(x * 0.025 + t * 0.65 + y * 0.03) * 3;
      c.lineTo(x, y + near * offset + sin(t * 0.58 + y * 0.07) * 6);
    }
    c.globalAlpha = 0.032 + 0.019 * Math.sin(y * 0.4 + t);
    c.strokeStyle = night ? "#388bde" : "#8efaff";
    c.lineWidth = 4 + near * 6;
    c.stroke();
  }
  c.restore();
}
