import { ridges } from "@/lib/landscape";

// Height profiles from the atmospheric horizon to the foreground, in screen space.
// Each ribbon samples a moving spline twice, at its crest and deep in its face.
const hills = [
  [0.69, 0.735, 0.765, 0.715, 0.61, 0.64, 0.54, 0.48, 0.4, 0.32, 0.135],
  [0.81, 0.8, 0.805, 0.74, 0.67, 0.614, 0.53, 0.51, 0.41, 0.32, 0.355],
  [0.85, 0.79, 0.83, 0.795, 0.728, 0.665, 0.588, 0.566, 0.455, 0.472, 0.502],
  [0.91, 0.895, 0.86, 0.828, 0.835, 0.825, 0.78, 0.727, 0.689, 0.596, 0.63],
  [0.983, 0.958, 0.894, 0.854, 0.876, 0.912, 0.89, 0.82, 0.739, 0.76, 0.843],
];
const phone = [
  [0.62, 0.65, 0.67, 0.64, 0.63, 0.6, 0.62, 0.58, 0.572, 0.536, 0.5],
  [0.715, 0.69, 0.693, 0.65, 0.67, 0.65, 0.605, 0.64, 0.58, 0.605, 0.56],
  [0.76, 0.737, 0.728, 0.735, 0.717, 0.685, 0.69, 0.667, 0.623, 0.629, 0.661],
  [0.863, 0.835, 0.82, 0.845, 0.824, 0.794, 0.82, 0.784, 0.761, 0.738, 0.769],
  [0.955, 0.95, 0.915, 0.911, 0.94, 0.921, 0.914, 0.9, 0.874, 0.882, 0.923],
];
const night = [
  ["#192c51", "#0e2042", "#07142b"],
  ["#163e71", "#0e2851", "#071732"],
  ["#2e83c5", "#0e3266", "#091e43"],
  ["#21518c", "#102e56", "#08142c"],
  ["#12396a", "#081a34", "#020715"],
];
const day = [
  ["#e0eafa", "#e6effb", "#e2ebfb"],
  ["#b1d5f9", "#73a5df", "#a4c6ed"],
  ["#3a87d3", "#0b3c72", "#73a9e0"],
  ["#8ab9ed", "#477fc1", "#295587"],
  ["#31639f", "#10305c", "#04162f"],
];
function sample(row: number[], x: number) {
  const i = Math.floor(x),
    s = x - i;
  const a = row[Math.max(0, i - 1)],
    b = row[i],
    c = row[Math.min(10, i + 1)],
    d = row[Math.min(10, i + 2)];
  return (
    b +
    0.5 *
      s *
      (c - a + s * (2 * a - 5 * b + 4 * c - d + s * (3 * (b - c) + d - a)))
  );
}
const { sin, cos, PI } = Math;

export type State = {
  w: number;
  h: number;
  density: number;
  dark: boolean;
  still: boolean;
  visible: boolean;
};
export type Command = State | { focus: number } | { mx: number; my: number };
export function renderer(
  canvas: HTMLCanvasElement | OffscreenCanvas,
  report: (p: number[]) => void,
) {
  const pen = canvas.getContext("2d", { desynchronized: true }) as
    CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
  const positions: number[] = [];
  let fixed = false,
    dark = false,
    density = 1;
  let w = 0,
    h = 0,
    visible = true,
    frame = 0,
    previous = 0,
    time = 0,
    focus = -1,
    signalTime = -10;
  let targetX = 0,
    targetY = 0,
    px = 0,
    py = 0,
    slow = 0,
    compact = false;
  const paths = hills.map(() => new Float32Array(241));

  const mobile = () => w <= 700;
  function resize() {
    const ratio = Math.min(density, compact ? 0.85 : mobile() ? 1.55 : 1.35);
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    start();
  }
  function draw(now: number) {
    frame = 0;
    if (!visible || !w || !h) return;
    const small = mobile();
    const elapsed = now - previous;
    if (!fixed && elapsed < (compact ? 30 : 14)) {
      frame = requestAnimationFrame(draw);
      return;
    }
    if (!fixed && !compact && elapsed > 35 && elapsed < 200 && ++slow > 5) {
      compact = true;
      resize();
      return;
    }
    const dt = fixed ? 0 : Math.min(0.055, elapsed * 0.001);
    previous = now;
    time += dt;
    px += (targetX - px) * dt * 4;
    py += (targetY - py) * dt * 4;
    const age = time - signalTime;
    const signal = focus >= 0 && age < 2.4 && !fixed;
    const from = focus < 0 ? 0 : small ? ridges[focus].mobile : ridges[focus].x;
    const n = small ? 80 : compact ? 112 : Math.min(200, Math.ceil(w / 8));
    const scale = small ? 0.48 : 1;
    const palette = dark ? night : day;
    pen.clearRect(0, 0, w, h);
    for (let k = 0; k < 5; k++) {
      const profile = (small ? phone : hills)[k];
      const top = paths[k];
      const phase = time * (0.46 + k * 0.073) + k * 2;
      for (let i = 0; i <= n; i++) {
        const u = i / n,
          angle = 17 * u + phase;
        const x = Math.max(
          0,
          Math.min(1, u + 0.011 * sin(u * 8 + phase) + px * 0.002 * k),
        );
        const distance = Math.abs(u - from);
        const ripple = signal
          ? 0.013 *
            sin(43 * distance - 10 * age) *
            Math.exp(-55 * (distance - age * 0.31) ** 2 - age)
          : 0;
        top[i] =
          h *
          (sample(profile, x * 10) +
            scale *
              (0.012 * sin(angle) +
                0.008 * cos(u * 28 - phase * 0.69) +
                0.005 * sin(9 * u + phase * 0.8) +
                py * 0.0028 * k +
                ripple));
      }
      const at = (u: number) => {
        const j = u * n,
          i = Math.min(n - 1, Math.floor(j));
        return top[i] + (top[i + 1] - top[i]) * (j - i);
      };
      // The contour rows fan apart down the slope and shear into the next valley.
      const face = (u: number, z: number) =>
        at(u) +
        h *
          scale *
          (0.48 * z +
            0.115 * z * sin(8 * u + 1.7 * k + phase * 0.44) +
            0.065 * z * cos(16 * u - phase * 0.48 + z * 4));
      function line(z: number) {
        pen.moveTo(0, face(0, z));
        for (let i = 1; i <= n; i++) pen.lineTo((i * w) / n, face(i / n, z));
      }
      const fill = pen.createLinearGradient(
        0,
        h * (k < 2 ? 0.72 : 0.91),
        w,
        h * (k < 2 ? 0.38 : 0.63),
      );
      const [a, b, c] = palette[k];
      fill.addColorStop(0, k === 4 ? (dark ? "#235187" : "#558fd1") : a);
      fill.addColorStop(0.33, k === 4 ? b : a);
      fill.addColorStop(0.47, k === 2 ? b : a);
      fill.addColorStop(0.72, k === 2 ? a : b);
      fill.addColorStop(1, k === 2 ? b : c);
      pen.globalAlpha = k === 0 ? 0.37 : k === 1 ? 0.74 : k === 3 ? 0.76 : 1;
      pen.beginPath();
      line(0);
      pen.lineTo(w, h);
      pen.lineTo(0, h);
      pen.closePath();
      pen.fillStyle = fill;
      pen.fill();
      pen.globalAlpha = 1;
      const count = compact ? 25 : small ? 30 : 39;
      const ink =
        k === 0 && !dark ? "70,123,200" : dark ? "107,198,255" : "225,244,255";
      for (let group = 0; group < 4; group++) {
        pen.beginPath();
        for (let j = 1; j <= count; j++) {
          const f = j / count;
          if (Math.floor(f * 3.99) === group && (k === 2 || f < 0.65))
            line(0.13 * f + 0.86 * f * f);
        }
        pen.lineWidth = small ? 0.65 : 0.82;
        pen.strokeStyle =
          "rgba(" +
          ink +
          "," +
          (k === 0 ? 0.22 : (dark ? 0.54 : 0.62) * (1 - group * 0.21)) +
          ")";
        pen.stroke();
      }
      if (k >= 2) {
        pen.beginPath();
        line(0);
        const glow = pen.createLinearGradient(0, 0, w, 0);
        for (let i = 0; i <= 20; i++) {
          const lit = Math.abs(sin(i * 0.42 - phase * 0.32 + k));
          glow.addColorStop(
            i / 20,
            lit > 0.904
              ? dark
                ? "#8cfaff"
                : "#ffcf9e"
              : lit > 0.63
                ? "#ffffff"
                : dark
                  ? "#539af1"
                  : "#b8e1ff",
          );
        }
        pen.strokeStyle = glow;
        for (const thickness of [16, 7, 3, 1.5]) {
          pen.lineWidth = thickness;
          pen.globalAlpha =
            thickness === 16
              ? 0.07
              : thickness === 7
                ? 0.17
                : thickness === 3
                  ? 0.38
                  : 0.99;
          pen.stroke();
        }
        pen.globalAlpha = 1;
        pen.fillStyle = dark ? "#acdaff" : "#fff";
        for (let j = 1; j <= (small ? 27 : 75); j++) {
          const u = (j * 0.618034 + time * 0.017 * (1 + (j % 3))) % 1;
          const f = ((j % 20) + 1) / count;
          const z = 0.13 * f + 0.86 * f * f;
          pen.globalAlpha = 0.54 + 0.45 * sin(j * 13 + time);
          pen.beginPath();
          pen.arc(u * w, face(u, z), j % 5 === 0 ? 1.45 : 0.82, 0, 2 * PI);
          pen.fill();
        }
        pen.globalAlpha = 1;
        if (signal) {
          const progress = Math.min(age / 0.85, 1);
          const x = (from + (1 - from) * (1 - progress) ** 4) * w;
          const streak = pen.createLinearGradient(
            x - w * 0.17,
            0,
            x + w * 0.17,
            0,
          );
          streak.addColorStop(0, "#ffffff00");
          streak.addColorStop(0.5, "#fff");
          streak.addColorStop(1, "#ffffff00");
          pen.beginPath();
          line(0);
          pen.strokeStyle = streak;
          pen.lineWidth = 4;
          pen.globalAlpha = 1 - age / 2.4;
          pen.stroke();
          pen.globalAlpha = 1;
        }
      }
      ridges.forEach((node, index) => {
        if (node.layer !== k) return;
        const u = small ? node.mobile : node.x;
        positions[index * 2] = u * w;
        positions[index * 2 + 1] = at(u);
      });
    }
    report(positions);
    if (!fixed) frame = requestAnimationFrame(draw);
  }
  function start() {
    cancelAnimationFrame(frame);
    previous = 0;
    frame = requestAnimationFrame(draw);
  }

  return {
    update(c: Command) {
      if ("mx" in c) {
        targetX = c.mx;
        targetY = c.my;
        return;
      }
      if ("focus" in c) {
        focus = c.focus;
        signalTime = time;
        return;
      }
      const changed = w !== c.w || h !== c.h || density !== c.density;
      w = c.w;
      h = c.h;
      density = c.density;
      fixed = c.still;
      visible = c.visible;
      dark = c.dark;
      if (changed) resize();
      else start();
    },
    stop() {
      cancelAnimationFrame(frame);
    },
  };
}
