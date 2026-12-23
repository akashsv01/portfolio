/**
 * The harbour guide. Vector artwork is posed in a 162-unit skeleton and
 * rasterised lazily. Keep all browser access inside guideFrame so the
 * walker, path tests and initial server render can import this module.
 */
export type Facing = "se" | "sw" | "ne" | "nw" | "n" | "s" | "e" | "w";
export type Pose = "idle" | "walk" | "wave" | "point";
type Joint = [number, number];
const height = 162,
  width = 148,
  inset = 8;
const frames = new Map<string, HTMLCanvasElement>();
const palette: Record<string, string> = {
  sea: "73fff0 149996 066075 092c47",
  bag: "40dbc8 108184 0c4660 142d42",
  amber: "fffaaf ffc12c f98516 a02c11",
  gold: "fff9ce facb63 b56a2c 793921",
  brass: "fffaca ffb344 c37025 602330",
  silk: "fffee0 ffd253 fc9118 d45112",
  coat: "ffb064 ff5730 dc261d 812036",
  cuff: "ffba72 ff663d cb2f1d 912033",
  shade: "f44321 d3291f a11817 6e1a25",
  ruby: "ff834a fa4529 b92921 761926",
  navy: "516288 2a4267 142945 10152c",
  jean: "6785a2 344e73 213450 131d33",
  skin: "ffd180 f29a58 c56638 69232a",
  face: "ffd086 f19957 da733c 903325",
  palm: "ffd595 ee9956 bf572f 6b2222",
  leather: "ffcb82 b55e2d 783519 412030",
  shoe: "b87147 84462e 4a2630 2f1b2b",
  hair: "573735 251c2d 140f21 0e1326",
  light: "ffffff fff5d1 d5bda0 925938",
  glass: "99f3ff 128eaa 22416a 0d173e",
  inner: "508fb2 1b5473 0d2d4c 131930",
};
// All poses use the same fixed palette. Reuse the parsed stops across frames.
const ramps = new Map<string, string[]>();
function tint(hex: string, night: boolean) {
  if (!night) return "#" + hex;
  // Retain the warm highlights from windows against cooler harbour shade.
  const rgb = parseInt(hex, 16);
  const red = Math.round((rgb >> 16) * 0.91);
  const green = Math.round(((rgb >> 8) & 255) * 0.88 + 3);
  const blue = Math.round((rgb & 255) * 0.91 + 20);
  return `rgb(${red},${green},${blue})`;
}
/** Pose the figure from the hips out to the wrists and soles. */
function paintFigure(
  ctx: CanvasRenderingContext2D,
  facing: Facing,
  pose: Pose,
  phase: number,
  night: boolean,
) {
  const back = facing.startsWith("n");
  const flip = facing.endsWith("w");
  const straight = facing === "s" || facing === "n";
  const profile = facing === "e" || facing === "w";
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  // The stops are relative to each piece, so shading travels with joints.
  function colour(key: string, x: number, y: number, w: number, h: number) {
    const stops = palette[key];
    if (!stops) return tint(key, night);
    const round =
      key === "face" || key === "hair" || key === "palm" || key === "glass";
    const cx = x + w * 0.36,
      cy = y + h * 0.33;
    const ramp = round
      ? ctx.createRadialGradient(cx, cy, 0, cx, cy, 0.74 * Math.max(w, h))
      : ctx.createLinearGradient(x, y, x + w * 0.92, y + h * 0.63);
    const variant = key + (night ? ":night" : ":day");
    let colors = ramps.get(variant);
    if (!colors) {
      colors = stops.split(" ").map(stop => tint(stop, night));
      ramps.set(variant, colors);
    }
    colors.forEach((color, i) => ramp.addColorStop([0, 0.32, 0.68, 1][i], color));
    return ramp;
  }
  function mark(
    path: Path2D,
    fill: string | CanvasGradient,
    stroke: string,
    weight: number,
    opacity: number,
  ) {
    ctx.globalAlpha = opacity;
    if (fill !== "-") {
      ctx.fillStyle = fill;
      ctx.fill(path);
    }
    if (stroke !== "-") {
      ctx.strokeStyle = tint(stroke, night);
      ctx.lineWidth = weight;
      ctx.stroke(path);
    }
  }
  function shape(
    path: string,
    fill: string | CanvasGradient,
    stroke = "-",
    weight = 0.7,
    opacity = 1,
  ) {
    const ink =
      typeof fill === "string" && fill !== "-" ? tint(fill, night) : fill;
    mark(new Path2D(path), ink, stroke, weight, opacity);
  }
  function line(path: string, stroke: string, weight = 0.7, opacity = 1) {
    shape(path, "-", stroke, weight, opacity);
  }
  function oval(
    x: number,
    y: number,
    rx: number,
    ry: number,
    fill: string,
    stroke = "-",
    weight = 0.7,
    opacity = 1,
  ) {
    const path = new Path2D();
    path.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    mark(
      path,
      colour(fill, x - rx, y - ry, 2 * rx, 2 * ry),
      stroke,
      weight,
      opacity,
    );
  }
  function joint(x: number, y: number, angle = 0, sx = 1, sy = sx) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((angle * Math.PI) / 180);
    ctx.scale(sx, sy);
  }
  const end = () => ctx.restore();
  const walk = pose === "walk",
    wave = pose === "wave",
    point = pose === "point";
  const stride = walk ? Math.sin(phase) : 0;
  const passing = walk ? Math.cos(phase) : 0;
  const breath = Math.sin(phase);
  const bob = walk ? 1.35 * (1 - 2 * passing * passing) : -0.9 * breath;
  const lean = walk && !straight ? 3 : 0;
  // Feet travel in the ground plane. The planted ankle cancels the chest
  // bob while the passing knee flexes and the free heel rises.
  function leg(z: number) {
    const sv = z * stride,
      swing = Math.max(0, -z * passing);
    const knee = straight ? z : sv * 9 + (walk ? 5 : 2),
      ax = straight ? 0 : sv * (profile ? 24 : 20) - swing * 4;
    const ay =
      (z * 0.8 + sv * (straight ? 10 : profile ? 0 : 5)) * (back ? -1 : 1) -
      7 * swing;
    const hx = -z * (straight ? 8 : profile ? 3 : 6.6),
      hy = 92 + bob;
    joint(hx, hy);
    const limb = (
      x: number,
      y: number,
      xx: number,
      yy: number,
      top: boolean,
    ) => {
      const a = (Math.atan2(x - xx, yy - y) * 180) / Math.PI;
      joint(x, y, a, 1, Math.hypot(xx - x, yy - y) / 32);
      if (top) {
        shape(
          "M-9-2 Q-6-9 8-4 Q10 3 7.5 15 L7 24L8 27L6 33Q2 37-7 32L-8 27L-7 24Q-10 9-9-2",
          colour(z > 0 ? "jean" : "navy", -10, -9, 20, 46),
          "121d37",
          0.9,
        );
        shape(
          "M-8 9L-4 12L-4 23L-6 26L-4 30L-7 28L-7 24Z",
          "7391ab",
          "-",
          0,
          0.5,
        );
        shape("M7 12L5 24L-.5 28L7 26L6 23Z", "0d223b");
        line("M-5 6L-6 17M-7 20L-5 23", "9db0bb", 0.6);
      } else {
        shape(
          "M-7-2Q-1-4 6-1L6 6L4 15L5 22L4 26L-5 27L-6 22L-6 17L-8 4Z",
          colour(z > 0 ? "jean" : "navy", -8, -4, 14, 31),
          "141b33",
          0.8,
        );
        shape("M-7 1L4 3L-2 5L-6 4L-3 7L-4 17L-6 11Z", "0e1d32");
        line("M-6 6L-4 19M-5 20L-3 21", "829bb2", 0.8);
        shape(
          "M-6 21L5 20Q7 22 6 26L-6 28Z",
          colour("jean", -6, 20, 13, 8),
          "141b33",
          0.8,
        );
        line("M-5 22L4 21", "9ab6cb", 0.9);
      }
      end();
    };
    const ky = 30 - swing * 6,
      fy = 58 + ay - bob;
    limb(0, 0, knee, ky, true);
    limb(knee, ky, ax, fy, false);
    joint(ax, fy, 14 * swing - 5 * sv, straight ? -0.86 * z : 1, 1);
    shape(
      "M-6-7L5-7L6 0Q7 2 11 3Q15 5 14 8Q12 11 4 11L-6 9Q-9 7-6-4",
      colour("shoe", -9, -7, 24, 18),
      "1b1426",
      1.1,
    );
    shape("M-7 5Q5 8 14 6L14 9Q11 12 3 12L-7 10Z", "101425", "161322", 0.7);
    line("M-6 6Q7 9 13 7", "ffd880", 1.3);
    shape("M-6 -7L5-7L6-2L-6 0Z", colour("leather", -6, -7, 12, 7), "472331");
    line("M-5-5L1-5M3-1L6 0M3 1L6 2M8 4Q10 3 12 5", "ffcc8c", 0.8);
    if (z < 0)
      shape("M-6 -4L4 -5L7 2L12 4L14 9L7 11L-6 9Z", "1c233d", "-", 0, 0.38);
    end();
    end();
  }
  // Canvas rucksack, compass clasp, brass flask and rolled chart.
  function pack() {
    joint(
      back ? (straight ? 0 : -3) : straight ? -10 : -20,
      5,
      back ? 6 : 4,
      back ? 0.95 : 0.67,
      0.88,
    );
    shape(
      "M-17 7Q-15-3-6-3L11-3Q20-3 20 8L19 36Q19 45 8 45L-12 45Q-20 43-20 38L-20 12Z",
      colour("bag", -20, -3, 40, 48),
      "092135",
      1.7,
    );
    shape(
      "M-19 14L-13 10L-12 39Q-16 44-20 37Z",
      colour("sea", -20, 10, 8, 34),
      "102f47",
      1,
    );
    shape(
      "M-20 22Q-24 23-23 34Q-23 39-18 38L-14 37L-14 23Z",
      colour("navy", -24, 22, 10, 17),
      "1c2532",
    );
    shape(
      "M-21 17L-16 17L-16 26L-21 25Z",
      colour("brass", -21, 17, 5, 9),
      "63281f",
    );
    line("M-20 18V23", "ffedb4", 1);
    shape(
      "M-13 26Q2 29 17 25L17 37Q17 42 10 42L-8 42Q-13 41-13 35Z",
      colour("sea", -13, 25, 30, 17),
      "123851",
    );
    line("M-11 30Q3 33 15 29", "9de6ca");
    shape(
      "M-15 3L18 3Q21 7 18 15Q17 19 3 21Q-8 22-14 18Z",
      colour("sea", -15, 3, 36, 19),
      "0e283c",
      1.3,
    );
    line("M-13 16Q1 21 17 15M-11 39Q4 43 16 38", "e5ffde", 0.8);
    shape(
      "M-1 11L5 11L5 27L2 29L-1 27Z",
      colour("leather", -1, 11, 6, 18),
      "502526",
      1,
    );
    oval(2, 20, 4.6, 4.5, "gold", "49272a");
    oval(2, 20, 3.1, 3, "inner");
    shape("M2 17L3 19L5 20L3 21L2 23L1 21L-1 20L1 19Z", "ffe8a0");
    shape(
      "M-20-5L20-5Q23-4 22 4Q22 7 19 7L-20 7Z",
      colour("light", -20, -5, 43, 12),
      "44293b",
      1.1,
    );
    oval(-20, 1, 3.8, 6, "gold", "604033");
    oval(-20, 1, 1.9, 3, "shoe");
    line("M-18-3H19", "fff8cc", 1.5);
    line("M-11-4V6M13-4V6", "6d3923", 4);
    line("M-12-4V6M12-4V6", "be6a36", 1.1);
    end();
  }
  function shirt() {
    shape(
      "M-17 2Q-6-3 12 1L18 9L17 29L19 46Q4 53-18 48L-20 42L-17 32L-20 13Z",
      colour("coat", -20, -3, 39, 56),
      "551c2b",
      1.5,
    );
    shape(
      "M-18 7Q-8 10-9 20L-10 33L-4 36L-11 39L-7 42L16 42L18 46Q5 51-19 48L-18 39Z",
      colour("shade", -19, 7, 37, 44),
    );
    shape("M3 4L12 3L10 21Z", colour("inner", 3, 3, 9, 18), "782617");
    shape(
      "M-7 5L0 1L9 23L-4 13L-2 10Z",
      colour("cuff", -7, 1, 16, 22),
      "92251b",
    );
    line("M-5 6L8 22L9 46M11 18L13 6", "ffd4a7", 1.25);
    line("M10 22V46M-15 45Q7 48 17 43", "6d2435", 1.2);
    shape(
      "M-7 26L3 26L3 36L-3 38L-8 36Z",
      colour("ruby", -8, 26, 11, 12),
      "94222a",
    );
    line("M-7 27H3", "ffe3af", 1);
    oval(-1, 28, 1, 1, "gold");
    shape(
      "M-7 2Q-1 1 0 17L-1 21L-5 30L-11 33L-8 19L-11 7Z",
      colour("navy", -11, 1, 11, 32),
      "192032",
      1.1,
    );
    line("M-8 4Q-1 9-6 24", "b2906d", 1.6);
    shape("M-8 16L0 16L0 21L-8 21Z", colour("brass", -8, 16, 8, 5), "442222");
    line("M-7 18L-2 18", "1c2139", 1.7);
    for (let i = 24; i < 47; i += 9) oval(12, i, 0.8, 0.8, "gold");
  }
  function arm(z: number) {
    const turn = straight ? stride * 0.24 : stride;
    const gesture = z < 0 && (wave || point);
    const elbow: Joint = gesture
      ? point
        ? [15, -3]
        : [17, 7]
      : [-z * turn * 11 - 2 * z, 21 - Math.abs(stride) * 3];
    const wrist: Joint = gesture
      ? point
        ? [34, -8 - 2 * breath]
        : [25 + 5 * breath, -13]
      : [-z * turn * 24 + 4 - 4 * z, 38 - Math.abs(stride) * 11];
    joint(-z * (profile ? 8 : 16), 10);
    const seg = (a: Joint, b: Joint, fore: boolean) => {
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        rot = (Math.atan2(-dx, dy) * 180) / Math.PI;
      joint(...a, rot, 1, Math.hypot(dx, dy) / 20);
      if (!fore) {
        shape(
          "M-8 0Q-6-8 0-8Q8-8 8 1L7 13L8 17Q4 25-7 22L-9 16L-8 11Z",
          colour(z > 0 ? "cuff" : "ruby", -9, -8, 17, 33),
          "6e1721",
          1,
        );
        shape("M-7 11Q-8 0-2-6L-6 2Z", "ffd592");
        shape("M-9 12L5 15L6 21L-8 18Z", colour("light", -9, 12, 15, 9));
        line("M-7 14L5 17", "f8da9b");
        if (z > 0) {
          oval(-2, 5, 4.6, 5.3, "inner", "ffcb78", 1.1);
          shape("M-2 1L-.7 4L2 5L-1 6L-2 9L-3 6L-6 5L-3 4Z", "ffe4a1");
        }
      } else {
        shape(
          "M-8 0Q0-4 7-3L8 4L6 7L7 9L6 17L-5 18L-8 8L-7 7L-9 5Z",
          colour("coat", -9, -4, 17, 22),
          "832126",
        );
        line("M-7 2L1 1M-6 5L0 5", "ffbb79", 1);
        shape(
          "M-6 14L6 14L5 20L-5 20Z",
          colour("navy", -6, 14, 12, 6),
          "341631",
        );
        line("M-5 16L5 16", "f8de99", 1.2);
      }
      end();
    };
    seg([0, 0], elbow, false);
    if (!gesture) {
      joint(...wrist, -z * turn * 13);
      shape(
        "M-4-2Q-7 5-4 9Q-1 12 3 10L4 7Q7 6 4 3L3-1Z",
        colour("palm", -7, -2, 14, 14),
        "632030",
      );
      line("M0 9L3 8M-4 2L-4 6", "ffce88", 1);
      end();
    } else if (wave) {
      joint(...wrist, 13 * breath + 12);
      shape(
        "M-4 2Q-6-5-8-8C-8-11-6-10-4-8L-5-15Q-4-18-2-16L0-10L0-17Q1-20 3-17L3-10L5-15Q7-17 7-14L6-8L9-11Q11-11 10-8L7-1L3 3Z",
        colour("palm", -8, -20, 19, 23),
        "792329",
        0.9,
      );
      line("M-4-7L0-5L0-2M-3-15L-2-11M1-16L1-11", "ffcd8b", 0.8);
      end();
    } else {
      joint(...wrist, -8);
      shape(
        "M-2-4L5-6L17-5Q19-3 16-2L9-2L10 2Q9 5 5 5L-2 4Z",
        colour("palm", -2, -6, 21, 11),
        "63212b",
      );
      line("M4-5L15-4", "ffda97", 1.3);
      end();
    }
    seg(elbow, wrist, true);
    end();
  }
  function scarf() {
    const tail = walk ? 5 * passing : 2 * breath;
    shape(
      "M-10 3Q-18 0-30 " +
        (11 + tail) +
        "L-43 " +
        (7 + tail) +
        "L-38 " +
        (17 + tail) +
        "L-42 " +
        (22 + tail) +
        "Q-25 " +
        (21 + tail) +
        "-10 3",
      colour("amber", -43, 0, 33, 22),
      "872719",
      0.8,
    );
    shape(
      "M-14-7L7-7Q16-4 14 1L7 8Q-2 9-16 3Q-19-3-14-7",
      colour("silk", -19, -7, 35, 16),
      "84251c",
      1.1,
    );
    line("M-15-4Q-6 3 10 1M-9 2L4 6", "ffed95", 1.5);
    if (!back) {
      shape(
        "M0 5Q7 5 6 10L4 23L-.5 19L-4 20Z",
        colour("silk", -4, 5, 11, 18),
        "b52a13",
        0.75,
      );
      oval(3, 5, 4, 3, "amber");
      line("M-2 15L4 17", "fff6cb", 1.5);
    }
  }
  function head() {
    joint(
      profile ? 4 : 1,
      -22,
      walk ? -3 * stride : wave ? -5 + 2 * breath : point ? -6 : 1.5 * breath,
      0.96,
      0.96,
    );
    const hair = () => {
      shape(
        "M-14 17Q-24 14-21 6Q-27-1-22-8Q-24-15-15-19Q-11-26-3-24Q4-28 11-24Q19-24 21-19Q27-13 22-7Q21-2 18 1L12 2L-4 13L-9 20Z",
        colour("hair", -27, -28, 54, 48),
        "171328",
        1.4,
      );
      shape(
        "M-21-11Q-18-21-10-19Q-11-24-3-23Q4-29 12-23Q20-23 21-16Q15-22 10-19L-3-18L-8-15Z",
        "684030",
      );
      line(
        "M-23-6Q-24-13-17-16M-18-17Q-14-20-12-18M-13-20Q-11-24-5-23M-3-23Q2-27 9-24M12-23Q19-23 20-19",
        "fbb45a",
        1.6,
      );
      line("M-18-11Q-11-16-5-13M6-17Q13-20 18-16M-20 6L-17 10", "916147", 1);
    };
    shape(
      "M-9 11L5 10L6 24Q1 28-9 20Z",
      colour("skin", -9, 10, 15, 18),
      "822622",
      1,
    );
    hair();
    if (profile) {
      // In profile the far eye and goggle disappear behind the brow.
      shape(
        "M-5-10Q17-18 20-4L20 5L24 9Q25 11 21 11L20 16Q18 23 9 21L-2 15Z",
        colour("face", -6, -14, 30, 35),
        "6d2225",
        1.4,
      );
      shape(
        "M-14-9Q6-21 21-11L22-4L14-6Q14-3 8-2L5 9L0 7L-7 10Z",
        colour("hair", -14, -21, 36, 31),
      );
      oval(-1, 8, 5, 5.8, "skin", "662332", 1);
      line("M-3 9Q-4 4 0 6L1 8", "8c382d", 1.3);
      line("M10 2Q13-1 17 1", "391d22", 2.2);
      oval(15, 6, 3, 3.7, "fff2cf");
      oval(16, 6, 2, 3.3, "171625");
      oval(15.4, 4.4, 0.8, 0.8, "fff9e4");
      line("M14 13Q17 16 20 14", "77211d", 1.5);
      line("M7 12L10 13", "f78a55", 1.5);
    } else if (!back) {
      shape(
        "M-13 0Q-13-18 6-16Q21-17 20 3Q22 9 18 14Q16 22 9 22Q-3 21-9 13L-13 12Z",
        colour("face", -13, -18, 35, 40),
        "6d2225",
        1.4,
      );
      shape(
        "M-9 8Q-4 19 10 20L17 16Q15 22 9 22Q-4 20-9 13Z",
        "7b3130",
        "-",
        0,
        0.8,
      );
      oval(-11, 7, 5.1, 6, "skin", "662332", 1);
      line("M-13 8Q-15 3-11 4L-9 7", "8c382d", 1.4);
      shape(
        "M-18-9Q-15-22 4-20Q19-20 23-13Q27-6 21-2L17-7Q16-4 11-4L10-7Q5-1-2-2Q-5 1-6 9L-9 7L-11 1L-15 2Z",
        colour("hair", -18, -22, 45, 31),
      );
      line(
        "M-11-7Q-10-11-6-9M-6-4Q2-3 5-9M8-9Q16-6 18-11M12-4Q17-5 17-9",
        "80513c",
        1.2,
      );
      for (const [x, k] of [
        [2, 1],
        [15.2, 0.81],
      ]) {
        joint(x + (straight ? -5 : 0), 4, 0, straight ? 1 : k, 1);
        shape("M-4-3Q-1-7 3-4Q5-1 1-2Q-2-3-4-2Z", "391d22");
        oval(0, 2, 3.3, 3.7, "fff2cf");
        oval(0.7, 2.3, 2.55, 3.65, "402035");
        oval(1, 2, 1.8, 2.9, "171625");
        line("M-3 1Q0-3 3 1", "4a2020", 1);
        oval(0.25, 0.6, 0.95, 0.95, "fff9e4");
        end();
      }
      joint(straight ? -5 : 0, 0);
      shape("M10 4L9 8Q14 8 13 11Q11 13 8 11", "e38b52", "a4442e", 0.7);
      line("M10 8L12 9", "ffd485", 1);
      oval(-2, 10, 3.9, 1.7, "fa6746", "-", 0, 0.4);
      shape("M3 13Q9 16 15 13Q11 21 3 13", "69202a", "77211d", 0.8);
      line("M5 14Q9 16 13 14", "fff7d2", 1.5);
      line("M6 18L10 19", "ffac6a", 0.9);
      end();
    } else {
      shape(
        "M-16 6Q-13 19-4 19Q4 23 13 16L17 12L19 1Z",
        colour("hair", -16, 1, 35, 22),
      );
      oval(straight ? 20 : 16, 7, 4, 5, "skin", "4c1b26");
      if (straight) oval(-20, 7, 4, 5, "skin", "4c1b26");
      line(
        "M-19 4Q-18 12-12 12M-13 9Q-13 17-6 16M-6 11Q-5 18 4 16M3 10Q6 16 12 13",
        "653e37",
        1.45,
      );
    }
    shape(
      "M-22-8L18-14L20-9L-22-2Z",
      colour("leather", -22, -14, 42, 12),
      "181224",
      1.2,
    );
    line("M-21-7L16-12", "ffca69", 1);
    if (!back) {
      const lenses = profile
        ? [[16, -13, 0.87]]
        : [
            [0, -12, 1],
            [16, -14, 0.82],
          ];
      for (const [x, y, k] of lenses) {
        joint(x - (straight ? 6 : 0), y, -8, k, 1);
        oval(0, 0, 8.15, 7.4, "shoe", "281727", 1.1);
        oval(0, 0, 7.3, 6.9, "brass");
        oval(0, 0, 5.9, 5.1, "glass", "0f283d", 0.8);
        shape("M-5 0Q-4-6 4-3L0-1L-3 3Z", "90ebec", "-", 0, 0.63);
        line("M-4-2L-1-4M1 4L4 2", "defef8", 1.5);
        end();
      }
    } else {
      shape(
        "M-10-11L-2-12L-1-5L-9-4Z",
        colour("brass", -10, -12, 9, 8),
        "40231d",
      );
      line("M-8-8L-4-9", "432031", 2);
      if (!straight) oval(19, -13, 3.9, 6.9, "glass", "ffd160", 1.8);
    }
    end();
  }
  // Occlusion order changes when the guide turns away.
  joint(0, 0, 0, flip ? -1 : 1, 1);
  leg(-1);
  leg(1);
  joint(lean, 47 + bob, walk ? 4 + 1.2 * stride : point ? 2 : 0);
  if (!back) pack();
  arm(-1);
  shirt();
  arm(1);
  scarf();
  if (back) pack();
  head();
  end();
  end();
}
/** Frames contain the figure only. A portrait can crop the centred top square. */
export function guideFrame(
  facing: Facing,
  pose: Pose,
  f: number,
  night = false,
) {
  const frame = ((Math.floor(f) % 8) + 8) % 8;
  const key = facing + pose + frame + (night ? "n" : "d");
  const hit = frames.get(key);
  if (hit) return hit;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height + inset * 2 + 4;
  const c = canvas.getContext("2d")!;
  c.translate(width / 2, inset);
  paintFigure(c, facing, pose, (frame * Math.PI) / 4, night);
  // Roughly ten MiB of RGBA at the cap. No unbounded clock or zoom keys.
  if (frames.size >= 96) frames.delete(frames.keys().next().value!);
  frames.set(key, canvas);
  return canvas;
}
/** Foot anchor in local scene coordinates. Preserve the walker's fade. */
export function drawGuide(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  figureHeight: number,
  facing: Facing,
  pose: Pose,
  frame: number,
  night: boolean,
  emphasis = 1,
) {
  const k = figureHeight / height;
  const image = guideFrame(facing, pose, frame, night);
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  const alpha = c.globalAlpha;
  c.fillStyle = night ? "#060e22" : "#142039";
  c.globalAlpha = alpha * 0.19;
  c.beginPath();
  c.ellipse(10, 0, 51, 14, -0.07, 0, Math.PI * 2);
  c.fill();
  c.globalAlpha = alpha * 0.36;
  c.beginPath();
  c.ellipse(0, 0, 32, 7, 0, 0, Math.PI * 2);
  c.fill();
  if (emphasis > 0) {
    c.globalAlpha = alpha * Math.min(1, emphasis);
    c.beginPath();
    c.ellipse(0, 0, 53, 18, 0, 0, Math.PI * 2);
    c.strokeStyle = "rgba(14,27,48,.52)";
    c.lineWidth = 9;
    c.stroke();
    c.strokeStyle = night ? "#ffd47b" : "#fffde9";
    c.lineWidth = 5;
    c.stroke();
  }
  c.globalAlpha = alpha;
  c.imageSmoothingEnabled = true;
  // A soft, local edge light makes the dark hair legible against night trees.
  c.shadowColor = night ? "#ffdc91" : "#fff5d8";
  c.shadowBlur = night ? 3 : 2;
  c.drawImage(image, -image.width / 2, -height - inset);
  c.restore();
}
const directions: Facing[] = ["e", "se", "s", "sw", "w", "nw", "n", "ne"];
/** Recover ground direction from the 2:1 projection. Hysteresis avoids
 * front/back flutter at corners and preserves a stationary character's gaze. */
export function facingFor(dx: number, dy: number, prev: Facing): Facing {
  if (Math.abs(dx) + Math.abs(dy) < 1e-4) return prev;
  const octant = (Math.atan2(2 * dy, dx) * 4) / Math.PI + 8;
  const diff = Math.abs(octant - directions.indexOf(prev));
  if (Math.abs(diff - 8) < 0.56 || diff < 0.56) return prev;
  return directions[Math.round(octant) % 8];
}
