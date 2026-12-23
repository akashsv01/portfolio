/* Original waterfront venue. Run node scripts/art/pavilion.cjs to rebuild the
   day/night map sprites and the case-study illustration from one model. */
const sharp = require("sharp");
function pavilion(night, poster = false) {
  const tags = [];
  const add = (s) => tags.push(s);
  const palette = night
    ? [
        "#162046",
        "#0b112b",
        "#183062",
        "#2e4375",
        "#e6bc81",
        "#728dbb",
        "#522944",
        "#321531",
        "#e96654",
        "#7a3249",
        "#ffc270",
      ]
    : [
        "#7386a6",
        "#3f5273",
        "#b9814d",
        "#ffd8a0",
        "#fff8db",
        "#cda580",
        "#d0433f",
        "#962837",
        "#ff7854",
        "#c1323c",
        "#fff3b6",
      ];
  const [
    edge,
    dark,
    wall,
    tile,
    white,
    shade,
    brick,
    brick2,
    roof,
    roof2,
    light,
  ] = palette;
  const xy = (a, b, z) => [320 + (a - b) * 1.83, 382 + (a + b) * 0.9 - z];
  const path = (a, fill, stroke = "none", width = 1) =>
    add(
      '<polygon points="' +
        a.map((p) => p.join(",")).join(" ") +
        '" fill="' +
        fill +
        '" stroke="' +
        stroke +
        '" stroke-width="' +
        width +
        '"/>',
    );
  const line = (a, b, col, w = 2) =>
    add(
      '<line x1="' +
        a[0] +
        '" y1="' +
        a[1] +
        '" x2="' +
        b[0] +
        '" y2="' +
        b[1] +
        '" stroke="' +
        col +
        '" stroke-width="' +
        w +
        '"/>',
    );
  const oval = ([x, y], rx, ry, color) =>
    add(
      '<ellipse cx="' +
        x +
        '" cy="' +
        y +
        '" rx="' +
        rx +
        '" ry="' +
        ry +
        '" fill="' +
        color +
        '"/>',
    );
  function box(a, b, z, u, v, h, cols) {
    const p = (x, y, l = 0) => xy(a + x, b + y, z + l);
    path([p(0, v), p(u, v), p(u, v, h), p(0, v, h)], cols[1]);
    path([p(u, v), p(u, 0), p(u, 0, h), p(u, v, h)], cols[2]);
    path([p(0, 0, h), p(u, 0, h), p(u, v, h), p(0, v, h)], cols[0]);
  }
  const stone = [white, shade, edge],
    wood = [tile, wall, dark],
    red = [roof, brick, brick2];
  function lamp(a, b, z) {
    line(xy(a, b, 1), xy(a, b, z), dark, 4);
    const q = xy(a, b, z);
    if (night) oval(q, 24, 24, "url(#halo)");
    oval(q, 6, 7, light);
    line([q[0] - 6, q[1] - 7], [q[0] + 6, q[1] - 7], dark, 3);
  }
  function tree(a, b) {
    oval(xy(a, b, 2), 21, 9, "#05294b66");
    box(a - 2, b - 2, 0, 4, 4, 26, wood);
    oval(xy(a, b, 34), 16, 27, night ? "#075760" : "#228464");
    oval(xy(a - 3, b, 41), 14, 22, night ? "#098173" : "#56ad53");
    oval(xy(a - 6, b + 1, 47), 9, 13, night ? "#27a887" : "#a4d964");
  }
  const defs =
    '<defs><radialGradient id="halo"><stop stop-color="#ffe79b" stop-opacity=".9"/><stop offset="1" stop-color="#ff9445" stop-opacity="0"/></radialGradient><linearGradient id="glass" x2="0" y2="1"><stop stop-color="' +
    (night ? "#8a5a68" : "#173965") +
    '"/><stop offset=".52" stop-color="' +
    (night ? "#ffc478" : "#30a6c7") +
    '"/><stop offset="1" stop-color="' +
    (night ? "#db613b" : "#73d0dc") +
    '"/></linearGradient><radialGradient id="sea"><stop stop-color="#175285"/><stop offset="1" stop-color="#071a3b"/></radialGradient></defs>';
  if (poster) {
    add('<rect width="900" height="600" fill="url(#sea)"/>');
    for (let i = 0; i < 290; i++) {
      const x = (i * 779) % 900,
        y = (i * 431) % 600;
      line(
        [x, y],
        [x + 6 + (i % 21), y - 1],
        i % 3 ? "#6cdcff35" : "#6399ca26",
        1 + (i % 2),
      );
    }
    for (let i = 0; i < 4; i++)
      oval([447, 397], 385 - i * 49, 149 - i * 18, "#0a3c6340");
    add('<g transform="translate(101,-34) scale(1.09)">');
  }
  // Piles and the two-level landing
  for (let i = -73; i < 78; i += 15)
    for (const [x, y] of [
      [i, 75],
      [75, i],
    ])
      box(x, y, -30, 3, 3, 20, [dark, wall, dark]);
  box(-78, -78, -18, 156, 156, 17, [tile, wall, dark]);
  for (let i = -77; i < 78; i += 4)
    line(xy(-78, i, 0), xy(78, i, 0), night ? "#6278a1" : "#bf926e", 1);
  box(-78, -78, 0, 156, 4, 6, stone);
  box(-78, -78, 0, 4, 156, 6, stone);
  for (let i = -60; i <= 55; i += 22) {
    tree(-66, i);
    tree(i, -66);
  }
  box(-58, -58, 0, 112, 112, 9, stone);
  for (let i = 0; i < 6; i++)
    box(52 + i * 4, -20, 0, 4, 40, 11 - i * 1.7, stone);
  box(-55, -55, 9, 105, 105, 85, [white, brick, brick2]);
  for (let i = -51; i < 48; i += 11) {
    box(i, 50, 16, 9, 1, 65, [light, "url(#glass)", dark]);
    box(50, i, 16, 1, 9, 65, [white, dark, "url(#glass)"]);
    box(i, 50, 8, 1.8, 3, 85, stone);
    box(50, i, 8, 3, 1.8, 85, stone);
  }
  // Leave the glass exposed between the projecting lintels.
  for (let i = 0; i < 3; i++) {
    const z = 40 + i * 23;
    box(-55, 50, z, 108, 3, 3, stone);
    box(50, -55, z, 3, 108, 3, stone);
  }
  // Small, uneven bands of light break up the glazing at map scale.
  for (let j = 0; j < 9; j++) {
    const t = -50 + 11 * j;
    for (let floor = 0; floor < 3; floor++) {
      const z = 21 + 23 * floor;
      line(
        xy(t + 1, 51, z),
        xy(t + 7, 51, z),
        night ? ((j + floor) % 3 ? light : "#ff9d64") : "#afe8fc",
        2,
      );
      line(
        xy(51, t + 1, z),
        xy(51, t + 7, z),
        night ? ((j + floor) % 2 ? "#fff7c9" : "#ffa853") : "#79c4e2",
        2,
      );
    }
  }
  // Beacon window, front canopy and entrance
  box(-58, -58, 91, 115, 115, 9, [tile, white, shade]);
  box(-58, -58, 102, 115, 115, 5, red);
  box(49, -24, 9, 7, 48, 41, [shade, brick, dark]);
  for (let i = -21; i < 21; i += 7)
    box(56, i, 10, 2, 6, 36, [white, edge, "url(#glass)"]);
  box(49, -26, 50, 22, 52, 5, [roof, roof2, brick]);
  for (let i = -22; i < 25; i += 6)
    box(67, i, 46, 3, 3, 4, [white, light, light]);
  for (const j of [-25, 24]) box(64, j, 5, 3, 3, 47, stone);
  // Repeated folded auditorium roofs with bright ridges
  for (let j = 0; j < 3; j++) {
    const a = -56 + j * 37;
    const a1 = xy(a, -56, 108),
      b1 = xy(a, 55, 108),
      a2 = xy(a + 37, -56, 108),
      b2 = xy(a + 37, 55, 108);
    const u = xy(a + 18, -56, 155),
      v = xy(a + 18, 55, 155);
    path([b1, b2, v], dark);
    for (let f = 0; f < 7; f++) {
      const pos = a + 4 + f * 5;
      line(
        xy(pos, 55, 111),
        xy(pos, 55, 147 - Math.abs(pos - a - 18) * 2.4),
        light,
        3,
      );
    }
    path([a1, b1, v, u], roof);
    path([u, v, b2, a2], roof2);
    for (let k = -54; k < 55; k += 8)
      line(xy(a + 18, k, 155), xy(a + 37, k, 108), brick, 1.5);
    line(u, v, white, 3);
    line(b1, v, white, 3);
    line(v, b2, white, 3);
  }
  for (const [a, b] of [
    [-48, 60],
    [61, 43],
    [-10, 61],
    [60, -47],
  ])
    tree(a, b);
  for (const [a, b] of [
    [-68, 70],
    [71, 67],
    [73, -65],
  ])
    lamp(a, b, 77);
  for (let side = 0; side < 2; side++) {
    let prev;
    for (let i = 0; i <= 20; i++) {
      const h = 74 - 18 * Math.sin((i / 20) * Math.PI),
        q = side
          ? xy(-68 + (139 * i) / 20, 69, h)
          : xy(72, -65 + (132 * i) / 20, h);
      if (prev) line(prev, q, dark, 1.8);
      if (night) oval(q, 9, 9, "url(#halo)");
      oval(q, 2.7, 3, light);
      prev = q;
    }
  }
  for (const [x, y] of [
    [-32, -27],
    [17, -34],
    [36, 12],
  ]) {
    const q = xy(x, y, 216);
    line(xy(x, y, 141), q, dark, 3);
    path(
      [
        q,
        [q[0] + 34, q[1] - 4],
        [q[0] + 25, q[1] + 10],
        [q[0] + 33, q[1] + 18],
        [q[0], q[1] + 21],
      ],
      x > 20 ? "#ffcc48" : "#ff4558",
    );
    oval(q, 3, 3, white);
  }
  if (poster) {
    add("</g>");
    for (let i = 0; i < 90; i++) {
      const x = 160 + i * 6.3,
        y = 413 + Math.sin(i * 91) * 34 + 112 * (1 - Math.abs(45 - i) / 45);
      line(
        [x, y],
        [x + 7 + (i % 17), y],
        i % 2 ? "#ffe19066" : "#ff70554f",
        1 + (i % 3),
      );
    }
  }
  return Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
      (poster ? 1350 : 640) +
      '" height="' +
      (poster ? 900 : 580) +
      '" viewBox="0 0 ' +
      (poster ? "900 600" : "640 580") +
      '" stroke-linejoin="round">' +
      defs +
      tags.join("") +
      "</svg>",
  );
}
async function build() {
  for (const dark of [false, true])
    await sharp(pavilion(dark))
      .webp({ quality: 94 })
      .toFile(
        "public/world/city/pavilion-" + (dark ? "night" : "day") + ".webp",
      );
  for (const width of [1200, 390])
    await sharp(pavilion(true, true))
      .resize(width)
      .webp({ quality: 92 })
      .toFile(
        "public/projects/terrapin-events" +
          (width === 390 ? "-small" : "") +
          ".webp",
      );
}
build().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
