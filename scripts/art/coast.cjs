/** Offline scenic painting. node with @napi-rs/canvas and sharp in NODE_PATH.
 * The polygon, boulevards and actual pedestrian coordinates live in one atlas.
 * Run from project root. See docs/design-v4 for regeneration and inspection.
 */
const { createCanvas, loadImage, Path2D } = require("@napi-rs/canvas"),
  fs = require("node:fs"),
  sharp = require("sharp");
const atlas = require("./headland.json");
const {
  nodes,
  roads,
  shore,
  sites,
  plaza: [px, py],
  size: [W, H],
} = atlas;
const proof = process.argv.includes("--proof");
const dest = proof ? "docs/design-v4/" : "public/world/city/";
const pad = 240;
const PI = Math.PI;
function rng(seed) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}
const rad = (a, b) => Math.hypot(a, b);
async function render(night) {
  const rand = rng(8281),
    mix = (a, b) => a + (b - a) * rand(),
    pick = (a) => a[Math.floor(rand() * a.length)],
    tint = (a, b) => (night ? b : a);
  const cv = createCanvas(W + pad * 2, H + pad * 2),
    c = cv.getContext("2d");
  c.translate(pad, pad);
  const ellipse = (x, y, w, h, col) => {
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, PI * 2);
    c.fillStyle = col;
    c.fill();
  };
  function line(pts, col, width, close = false, fill = false) {
    c.beginPath();
    for (const [x, y] of pts) c.lineTo(x, y);
    if (close) c.closePath();
    if (fill) {
      c.fillStyle = col;
      c.fill();
    } else {
      c.lineJoin = "round";
      c.lineCap = "round";
      c.strokeStyle = col;
      c.lineWidth = width;
      c.stroke();
    }
  }
  const poly = (pts, col) => line(pts, col, 0, true, true);
  function halo(x, y, r, rgba) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba);
    g.addColorStop(1, rgba.slice(0, 7) + "00");
    ellipse(x, y, r, r, g);
  }
  function along(pts, gap, fn, end = true) {
    let d = 0;
    for (let k = 0; k < pts.length - (end ? 0 : 1); k++) {
      const [x, y] = pts[k],
        [a, b] = pts[(k + 1) % pts.length],
        len = rad(x - a, y - b);
      for (; d < len; d += gap)
        fn(
          x + ((a - x) * d) / len,
          y + ((b - y) * d) / len,
          (a - x) / len,
          (b - y) / len,
        );
      d -= len;
    }
  }
  const coast = shore.map(([x, y]) => [x, y + 34]);
  // Distance gradients and long, wind-oriented capillaries over a deep sound.
  const deep = tint("#066696", "#071934"),
    sea = c.createLinearGradient(0, -pad, 0, H + pad);
  for (const [z, d, n] of [
    [0, "#b2e5f5", "#192e57"],
    [0.17, "#70cce6", "#173762"],
    [0.4, "#23a5c7", "#0a2c56"],
    [0.8, "#0979ac", "#071d3b"],
    [1, deep, deep],
  ])
    sea.addColorStop(z, tint(d, n));
  c.fillStyle = sea;
  c.fillRect(-pad, -pad, W + pad * 2, H + pad * 2);
  for (let i = 0; i < 240; i++) {
    let x = mix(0, W),
      y = mix(0, H);
    halo(
      x,
      y,
      mix(90, 400),
      pick([tint("#0870bc23", "#13245820"), tint("#009e9a28", "#00627820")]),
    );
  }
  for (let i = 28; i >= 1; i--) {
    line(coast, tint("#15e6ce0c", "#178dae0d"), 6 + i * i * 0.56, true);
  }
  for (let i = 0; i < 39500; i++) {
    const x = mix(-pad, W + pad),
      y = mix(-pad, H + pad),
      len = mix(1, 29),
      streak =
        (Math.sin(x * 0.018 + y * 0.09) +
          Math.sin(y * 0.137 - x * 0.004) +
          Math.sin(x * 0.013 - y * 0.27)) *
        0.32;
    const col =
      rand() < 0.49
        ? tint("#074c9021", "#03133136")
        : streak > 0.45
          ? tint("#e8ffff64", "#51c9ff3a")
          : tint("#90e3fd30", "#67d3ff15");
    line(
      [
        [x, y],
        [x + len * 0.42, y + streak * 2],
        [x + len, y + streak * 2 - 0.6],
      ],
      col,
      mix(0.42, 2.1),
    );
  }
  for (let i = 0; i < 16500; i++) {
    const x = mix(-pad, W + pad),
      y = mix(-pad, H + pad);
    if (Math.cos(0.03 * x + 0.024 * y) * 0.35 + 0.55 * rand() > 0.45)
      ellipse(x, y, mix(0.5, 5), rand(), tint("#fffee999", "#93e8ff52"));
  }
  // Narrow light columns broken into near and far ripples.
  if (night)
    for (const [a, b] of shore) {
      const color = pick(["#ffc25c", "#ff8f4c", "#4fccff", "#77c6fc"]);
      if (b < 570) continue;
      for (let j = 0; j < 200; j++) {
        const f = rand() ** 2;
        ellipse(
          a + (rand() - 0.5) * (22 + f * 46) + 6 * Math.sin(f * 45),
          b + 36 + f * 210,
          mix(1, 8),
          mix(0.2, 1.6),
          color + (f < 0.34 ? "68" : "35"),
        );
      }
    }
  // Whitecaps, broken rock shelf and shaded basalt escarpment.
  for (let n = 0; n < 10; n++)
    along(coast, 4, (x, y) => {
      ellipse(
        x + mix(-49, 49),
        y + mix(-24, 24),
        mix(0.6, 8),
        rand() * 1.5,
        tint("#d9ffffff", "#89ddff68"),
      );
    });
  poly(coast, tint("#60576b", "#0b1833"));
  function rock(x, y, w, h) {
    const dark = tint("#464057", "#0b1533"),
      shade = pick(
        night
          ? ["#233257", "#2f4063", "#182849"]
          : ["#7d7178", "#877b79", "#7a7072", "#766877"],
      ),
      light = pick(
        night
          ? ["#435979", "#37557c", "#41547c"]
          : ["#c9b29a", "#ba9f89", "#aba299", "#e7c5a2"],
      );
    const a = mix(0.3, 0.75) * w;
    poly(
      [
        [x - w * 0.7, y],
        [x - w * 0.5, y - h * 0.75],
        [x - w * 0.28, y - h],
        [x + w * 0.4, y - h * 0.92],
        [x + w * 0.59, y - h * 0.2],
        [x + w * 0.4, y],
      ],
      dark,
    );
    poly(
      [
        [x - w * 0.5, y - 2],
        [x - w * 0.25, y - h],
        [x + w * 0.27, y - h * 0.93],
        [x + w * 0.36, y - h * 0.62],
        [x + a * 0.59, y - h * 0.56],
        [x + a * 0.32, y - 6],
      ],
      shade,
    );
    poly(
      [
        [x - w * 0.65, y],
        [x - w * 0.25, y - h],
        [x + w * 0.13, y - h * 0.95],
        [x - w * 0.16, y - h * 0.7],
        [x - w * 0.13, y - h * 0.38],
      ],
      light,
    );
    line(
      [
        [x - w * 0.65, y],
        [x - w * 0.41, y - h * 0.65],
        [x - w * 0.24, y - h],
      ],
      tint("#ffe3bd", "#7997b7"),
      1.7,
    );
    line(
      [
        [x - w * 0.18, y - 3],
        [x + a * 0.11, y - h * 0.53],
      ],
      dark,
      1.5,
    );
  }
  along(coast, 10, (x, y) => {
    rock(x, y + mix(-1, 8), mix(12, 36), mix(34, 70));
    rock(x + mix(-24, 24), y + mix(0, 12), mix(8, 22), mix(6, 28));
  });
  along(coast, 2, (x, y) =>
    ellipse(
      x + mix(-14, 14),
      y + mix(8, 20),
      mix(1, 6),
      mix(0.3, 1.7),
      tint("#e5ffffbe", "#85edffa1"),
    ),
  );
  // Coast wall, grass and courtyards.
  const greens = night
    ? ["#132e3b", "#184644", "#0d333b", "#214447"]
    : ["#78a847", "#5d933d", "#819f49", "#78a752"];
  poly(shore, greens[1]);
  c.save();
  c.clip();
  for (let i = 0; i < 19000; i++) {
    ellipse(rand() * W, rand() * H, mix(1, 20), mix(1, 9), pick(greens) + "a3");
  }
  c.restore();
  line(shore, tint("#574950", "#101933"), 6, true);
  line(shore, tint("#ead2ac", "#6c7491"), 3, true);
  // Furniture and buildings never occupy a sidewalk.
  const corridors = roads.slice(0, -1).map((arr) => arr.map((i) => nodes[i]));
  const pavement = tint("#d8c2a4", "#555372"),
    edge = tint("#fff1cd", "#9991a4"),
    curb = tint("#837976", "#25243f");
  for (const [w, col] of [
    [78, "#07193752"],
    [68, curb],
    [64, edge],
    [59, pavement],
    [44, curb],
    [41, edge],
    [37, tint("#8d8985", "#36384e")],
    [30, tint("#7d7a7b", "#2b3046")],
  ])
    for (const pts of corridors) line(pts, col, w);
  for (const pts of corridors) {
    along(
      pts,
      21,
      (x, y, u, v) => {
        line(
          [
            [x + u * 2, y + v * 2],
            [x + u * 11, y + v * 11],
          ],
          tint("#fff5d89a", "#a99fa578"),
          1.8,
        );
        for (const k of [-1, 1])
          line(
            [
              [x - v * k * 23, y + u * k * 23],
              [x - v * k * 31, y + u * k * 31],
            ],
            curb,
            1,
          );
      },
      false,
    );
  }
  for (const id of new Set(atlas.doors)) {
    const [x, y] = nodes[id];
    for (let k = -3; k <= 3; k++)
      line(
        [
          [x + k * 5 - 12, y + 2],
          [x + k * 5 - 11, y + 19],
        ],
        tint("#f7ebd4", "#9593a2"),
        2.5,
      );
  }
  // Pedestrian terrace and tiered fountain.
  for (const [w, h, col] of [
    [133, 78, curb],
    [130, 74, edge],
    [123, 71, pavement],
    [98, 56, curb],
    [95, 53, edge],
    [88, 49, pavement],
    [68, 37, curb],
    [63, 33, edge],
    [57, 30, tint("#2ba5b1", "#1684ba")],
  ])
    ellipse(px, py, w, h, col);
  line(
    [
      [px, py],
      [px, py - 67],
    ],
    edge,
    13,
  );
  for (const h of [15, 44, 66]) {
    ellipse(px, py - h, 41 - h * 0.46, 11 - h * 0.12, curb);
    ellipse(px, py - h - 5, 41 - h * 0.46, 11 - h * 0.12, "#88ecff");
  }
  // Landscaping is deterministically planted in the same places on both maps.
  const arbor = rng(72826);
  function canopy(x, y, r, flower = 0) {
    const colors =
      flower === 1
        ? night
          ? ["#4c264b", "#683c62", "#97568a", "#dc9cbc"]
          : ["#983961", "#d85b85", "#f794ad", "#f8dbc6"]
        : night
          ? ["#0d2933", "#14504b", "#2c6860", "#529881"]
          : ["#265437", "#488635", "#78aa38", "#b9cf49"];
    ellipse(x + 5, y + 3, r * 1.26, r * 0.48, "#111a3266");
    const h = r * 1.5;
    line(
      [
        [x, y],
        [x, y - h],
      ],
      "#53382d",
      r * 0.28,
    );
    for (let k = 0; k < 22; k++) {
      const a = k * 2.38,
        u = arbor() ** 0.55,
        r1 = mix(0.29, 0.52) * r,
        dx = x + Math.cos(a) * u * r * 0.84,
        dy = y - h + Math.sin(a) * u * r * 0.72;
      ellipse(dx + 3, dy + 4, r1, r1 * 0.85, colors[0]);
      ellipse(dx, dy, r1, r1 * 0.8, colors[1]);
      ellipse(dx - r1 * 0.17, dy - r1 * 0.23, r1 * 0.79, r1 * 0.64, colors[2]);
      for (let j = 0; j < 9; j++)
        ellipse(
          dx + mix(-0.82, 0.26) * r1,
          dy + mix(-0.8, 0.25) * r1,
          r1 * 0.17,
          r1 * 0.12,
          pick(colors.slice(1)),
        );
    }
  }
  // Screen-space separation from the streets keeps tree crowns off the walking line.
  const inside = (x, y) => {
    let yes = false;
    shore.forEach(([a, b], i) => {
      const [u, v] = shore[(i + 1) % shore.length];
      if (y > b != y > v && x < a + ((y - b) * (u - a)) / (v - b)) yes = !yes;
    });
    return yes;
  };
  const occupied = (x, y, ex) =>
    sites.some(
      ([, a, b, w]) =>
        Math.abs(x - a) / (w * 0.54 + ex) +
          Math.abs(y - b + w * 0.25) / (w * 0.28 + ex) <
        1,
    );
  function bridgePath() {
    return [nodes[20], nodes[17]];
  }
  const street = [];
  for (const pts of [...corridors, bridgePath()])
    along(pts, 10, (x, y) => street.push([x, y]), false);
  const decor = [];
  for (let i = 0; i < 3950; i++) {
    const x = arbor() * W,
      y = arbor() * H,
      s = arbor() ** 2 * 23 + 5;
    if (
      !inside(x, y) ||
      occupied(x, y, 6) ||
      Math.hypot((x - px) * 0.6, y - py) < 78 ||
      street.some(([a, b]) => (x - a) ** 2 + (y - s - b) ** 2 < (39 + s) ** 2)
    )
      continue;
    decor.push([x, y, s, arbor() < 0.15 ? 1 : 0]);
  }
  decor.sort((a, b) => a[1] - b[1]);
  for (const tree of decor) canopy(...tree);
  for (const pts of corridors)
    along(
      pts,
      134,
      (x, y, u, v) => {
        let a = x + v * 28,
          b = y - u * 28;
        if (!inside(a, b) || occupied(a, b, 0)) return;
        ellipse(a + 5, b, 8, 3, "#0a1d3555");
        line(
          [
            [a, b],
            [a, b - 30],
          ],
          "#182437",
          3,
        );
        line(
          [
            [a - 1, b - 3],
            [a - 1, b - 27],
          ],
          "#c89e5c",
          1,
        );
        ellipse(a, b - 29, 4, 7, "#382e3f");
        ellipse(a, b - 28, 3, 4, "#fff6bb");
        if (night) {
          halo(a, b - 28, 26, "#ffab41d6");
          halo(a, b, 47, "#feba433e");
          ellipse(a, b - 28, 2, 4, "#fffee9");
        }
      },
      false,
    );
  // Pier planks and mooring posts live below the moving vessels.
  function jetty(a, b, n) {
    for (let i = 0; i < n; i++) {
      const x = a + i * 7,
        y = b + i * 3;
      if (i % 5 === 0)
        for (const s of [-1, 1]) {
          const u = x + s * 25,
            v = y - s * 13;
          line(
            [
              [u, v - 10],
              [u, v + 34],
            ],
            "#433949",
            6,
          );
          ellipse(u, v - 10, 4, 2, edge);
        }
      line(
        [
          [x - 25, y + 13],
          [x + 25, y - 13],
        ],
        tint("#50372c", "#211e31"),
        9,
      );
      line(
        [
          [x - 25, y + 11],
          [x + 25, y - 15],
        ],
        tint("#c89260", "#866456"),
        6,
      );
      if (i % 5 === 0 && night) halo(x + 25, y - 15, 26, "#ffab47b6");
    }
  }
  jetty(1248, 1158, 27);
  jetty(1954, 1039, 23);
  // A raised pedestrian bridge spanning the tidal notch.
  const bridge = [nodes[20], nodes[17]];
  const deck = (k) => bridge.map(([x, y]) => [x, y + k]);
  line(deck(18), "#10224088", 45);
  line(deck(11), curb, 44);
  line(deck(0), edge, 42);
  line(deck(0), pavement, 34);
  for (let j = 0; j <= 1; j++) {
    line(deck(j * 35 - 18), curb, 3);
    along(
      bridge,
      23,
      (x, y) =>
        line(
          [
            [x, y + j * 35 - 18],
            [x, y + j * 35 - 29],
          ],
          curb,
          3,
        ),
      false,
    );
    line(deck(j * 35 - 29), edge, 3);
  }
  for (const [i, [, x, y, w]] of sites.entries()) {
    const [u, v] = nodes[atlas.doors[i]];
    line(
      [
        [x, y - 50],
        [x, y + 6],
        [u, v - 14],
      ],
      curb,
      38,
    );
    line(
      [
        [x, y - 50],
        [x, y + 6],
        [u, v - 14],
      ],
      edge,
      34,
    );
    line(
      [
        [x, y - 50],
        [x, y + 6],
        [u, v - 14],
      ],
      pavement,
      29,
    );
    for (const d of [-1, 1])
      for (let k = 0; k < 5; k++) {
        const r = x + d * (34 + k * 14),
          s = y - 4 - k * 7;
        ellipse(r, s, 12, 8, greens[1]);
        for (let j = 0; j < 12; j++)
          ellipse(
            mix(r - 9, r + 9),
            mix(s - 6, s + 3),
            2,
            1.6,
            pick([
              tint("#d64c7c", "#982d6a"),
              tint("#ffc59f", "#e0738b"),
              greens[0],
            ]),
          );
      }
    for (let j = 1; j < 6; j++)
      line(
        [
          [x - 14, y + j * 3],
          [x + 14, y + j * 3],
        ],
        curb,
        1,
      );

    const ctx = c;
    ctx.save();
    ctx.shadowColor = "#0b1535b3";
    ctx.shadowBlur = 12;
    ctx.shadowOffsetX = 13;
    ctx.shadowOffsetY = 6;
    poly(
      [
        [x - w * 0.49, y - w * 0.23],
        [x, y - w * 0.49],
        [x + w * 0.49, y - w * 0.23],
        [x, y + 1],
      ],
      pavement,
    );
    ctx.restore();
    if (night) {
      halo(x, y + 6, 45, "#fbc15e60");
      halo(x - 42, y - 12, 54, "#fcb56043");
    }
  }
  const name = night ? "night" : "day";
  if (!proof) {
    await sharp(cv.toBuffer("image/png"))
      .webp({ quality: 88 })
      .toFile(dest + "bay-" + name + ".webp");
    return;
  }
  const sheet = await loadImage("public/world/city/" + name + ".webp");
  const idx = [0, 2, 4, 5, 3, 9, 1, 6, 7, 8, 10, 11],
    cw = sheet.width / 12,
    ch = sheet.height / 2;
  sites.forEach(([, x, y, w], k) => {
    let tile = createCanvas(Math.round(cw), ch),
      t = tile.getContext("2d");
    t.drawImage(sheet, cw * idx[k], 0, cw, ch, 0, 0, tile.width, ch);
    let d = t.getImageData(0, 0, tile.width, ch).data,
      j = d.length - 1;
    while (d[j] < 128 && j > 0) j -= 4;
    c.drawImage(
      tile,
      x - w / 2,
      y - (Math.floor(j / 4 / tile.width) * w) / cw,
      w,
      (w * ch) / cw,
    );
  });
  await sharp(cv.toBuffer("image/png"))
    .extract({ left: pad, top: pad, width: W, height: H })
    .resize(1600)
    .jpeg({ quality: 90 })
    .toFile(dest + "concept-bay-" + name + ".jpg");
}
render(false)
  .then(() => render(true))
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
