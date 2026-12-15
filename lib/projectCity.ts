/**
 * Project City: an independent isometric island (design pack §4).
 * Pure data and geometry so it can be unit-tested without a browser.
 */
export const COLS = 26,
  ROWS = 22,
  TW = 110,
  TH = 55,
  TOP = 250,
  SLAB = 46;
export const CITY_W = ((COLS + ROWS) * TW) / 2;
export const CITY_H = ((COLS + ROWS) * TH) / 2 + TOP + SLAB + 120;
const OX = (ROWS * TW) / 2;

export const T = {
  Sea: 0,
  Grass: 1,
  Road: 2,
  Plaza: 3,
  Canal: 4,
  Bridge: 5,
  Path: 6,
  Promenade: 7,
  Building: 8,
  Pier: 9,
  Harbour: 10,
} as const;
export type T = (typeof T)[keyof typeof T];
export type CityBuilding = {
  slug: string;
  /** index in the sprite strip */
  cell: number;
  i: number;
  j: number;
  name: string;
  quarter: string;
  door: [number, number];
};
/** Order of the transparent cutouts in public/world/city/{day,night}.webp */
export const spriteOrder = [
  "kickoff",
  "tidewell",
  "omnipitch",
  "snaptask",
  "terp",
  "movie-mania",
  "biteright",
  "healthcare",
  "phishing",
  "traffic-signs",
  "delightful-drips",
  "poetry",
];
const placements: [string, number, number, string, string][] = [
  ["kickoff", 2, 2, "KickOff26 Stadium", "Match Day Quarter"],
  ["omnipitch", 8, 2, "OmniPitch Broadcast Studio", "Match Day Quarter"],
  ["terp", 13, 2, "TerpPlanner Planning Office", "Campus Row"],
  ["tidewell", 19, 2, "TideWell Marine Station", "Waterfront"],
  ["movie-mania", 2, 7, "Movie Mania Cinema", "Main Street"],
  ["biteright", 2, 11, "BiteRight Kitchen", "Main Street"],
  ["snaptask", 13, 7, "SnapTask Capture Studio", "Workshop Lane"],
  ["traffic-signs", 13, 11, "Traffic Sign Lab", "Workshop Lane"],
  ["delightful-drips", 19, 8, "Delightful Drips Greenhouse", "Waterfront"],
  ["healthcare", 2, 16, "Polyglot Health Centre", "Research Row"],
  ["phishing", 8, 16, "Phishing Defence Lab", "Research Row"],
  ["poetry", 13, 16, "Poetry Issue Archive", "Research Row"],
];
/** Roof height above the footprint's front vertex (city px), measured once on the day art; shared by both themes. */
export const roofHeight: Record<string, number> = {
  kickoff: 285,
  tidewell: 348,
  omnipitch: 334,
  snaptask: 287,
  terp: 308,
  "movie-mania": 287,
  biteright: 267,
  healthcare: 321,
  phishing: 340,
  "traffic-signs": 342,
  "delightful-drips": 334,
  poetry: 328,
};
export const quarters: { name: string; i: number; j: number }[] = [
  { name: "Match Day Quarter", i: 6, j: 1.2 },
  { name: "Campus Row", i: 14.5, j: 1.2 },
  { name: "Waterfront", i: 21, j: 6.6 },
  { name: "Main Street", i: 1.2, j: 10 },
  { name: "Commit Square", i: 9, j: 10 },
  { name: "Workshop Lane", i: 15.6, j: 10 },
  { name: "Research Row", i: 9, j: 19.6 },
  { name: "Ferry Pier", i: 21.5, j: 18 },
];
const land = (i: number, j: number) =>
  i >= 1 &&
  i <= 24 &&
  j >= 1 &&
  j <= 20 &&
  !((i <= 1 || i >= 24) && (j <= 1 || j >= 20)) &&
  !(i === 1 && j >= 18) &&
  !(i >= 23 && j <= 2);

export function buildCity() {
  const g: T[][] = Array.from({ length: COLS }, (_, i) =>
    Array.from({ length: ROWS }, (_, j) => (land(i, j) ? T.Grass : T.Sea)),
  );
  const set = (i: number, j: number, t: T) => {
    if (i >= 0 && j >= 0 && i < COLS && j < ROWS) g[i][j] = t;
  };
  // Harbour basin and promenade (south-east)
  for (let i = 20; i <= 24; i++)
    for (let j = 17; j <= 20; j++) set(i, j, T.Harbour);
  for (let i = 18; i <= 24; i++)
    for (let j = 15; j <= 16; j++) if (land(i, j)) set(i, j, T.Promenade);
  for (let j = 17; j <= 20; j++) for (const i of [18, 19]) set(i, j, T.Promenade);
  for (let j = 17; j <= 19; j++) set(22, j, T.Pier);
  // Canal
  for (let j = 1; j <= 20; j++) set(17, j, T.Canal);
  // Avenues and streets
  for (let i = 1; i <= 24; i++)
    for (const j of [6, 14])
      if (land(i, j)) set(i, j, g[i][j] === T.Canal ? T.Bridge : T.Road);
  for (let j = 1; j <= 20; j++)
    for (const i of [6, 12]) if (land(i, j)) set(i, j, T.Road);
  // East shore promenade
  for (let j = 3; j <= 14; j++) if (land(24, j)) set(24, j, T.Promenade);
  // Commit Square
  for (let i = 8; i <= 10; i++) for (let j = 8; j <= 12; j++) set(i, j, T.Plaza);
  for (let j = 7; j <= 13; j++) {
    set(7, j, T.Path);
    set(11, j, T.Path);
  }
  for (let i = 7; i <= 11; i++) {
    set(i, 7, T.Path);
    set(i, 13, T.Path);
  }
  // Buildings
  const buildings: CityBuilding[] = placements.map(
    ([slug, i, j, name, quarter]) => ({
      slug,
      i,
      j,
      name,
      quarter,
      cell: spriteOrder.indexOf(slug),
      door: [i + 1, j + 3],
    }),
  );
  for (const b of buildings)
    for (let a = 0; a < 3; a++)
      for (let c = 0; c < 3; c++) set(b.i + a, b.j + c, T.Building);
  // Carve a footpath from each door to the street grid.
  const street = (t: T) =>
    t === T.Road || t === T.Plaza || t === T.Path || t === T.Bridge || t === T.Promenade;
  for (const b of buildings) {
    const [di, dj] = b.door;
    if (street(g[di][dj])) continue;
    for (const [si, sj] of [
      [0, 1],
      [1, 0],
      [-1, 0],
      [0, -1],
    ]) {
      const trail: [number, number][] = [];
      let i = di,
        j = dj,
        ok = false;
      for (let k = 0; k < 8; k++) {
        const t = g[i]?.[j];
        if (t === undefined || t === T.Sea || t === T.Canal || t === T.Harbour || t === T.Building)
          break;
        if (street(t)) {
          ok = true;
          break;
        }
        trail.push([i, j]);
        i += si;
        j += sj;
      }
      if (ok) {
        for (const [a, c] of trail) set(a, c, T.Path);
        break;
      }
    }
  }
  // Deterministic trees and lamps
  const rand = (i: number, j: number, s: number) => {
    const x = Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453;
    return x - Math.floor(x);
  };
  const nearStreet = (i: number, j: number) =>
    [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ].some(([a, c]) => {
      const t = g[i + a]?.[j + c];
      return t === T.Road || t === T.Bridge;
    });
  const trees: { i: number; j: number; kind: number; s: number }[] = [];
  const lamps: { i: number; j: number }[] = [];
  for (let i = 0; i < COLS; i++)
    for (let j = 0; j < ROWS; j++) {
      if (g[i][j] !== T.Grass) continue;
      if (nearStreet(i, j)) {
        if ((i + j) % 3 === 0) lamps.push({ i, j });
        else if (rand(i, j, 2) < 0.35)
          trees.push({ i, j, kind: Math.floor(rand(i, j, 3) * 3), s: 0.75 + rand(i, j, 4) * 0.3 });
      } else if (rand(i, j, 1) < 0.62)
        trees.push({ i, j, kind: Math.floor(rand(i, j, 3) * 3), s: 0.8 + rand(i, j, 4) * 0.35 });
    }
  for (let j = 8; j <= 12; j += 2) lamps.push({ i: 7, j }, { i: 11, j });
  return { g, buildings, trees, lamps };
}
export type City = ReturnType<typeof buildCity>;

/** Top vertex of tile (i, j) in city pixels. */
export const tileTop = (i: number, j: number) => ({
  x: ((i - j) * TW) / 2 + OX,
  y: ((i + j) * TH) / 2 + TOP,
});
/** Centre of a tile (or any fractional tile coordinate). */
export const tileCenter = (i: number, j: number) => ({
  x: ((i - j) * TW) / 2 + OX,
  y: ((i + j + 1) * TH) / 2 + TOP,
});
export const toTile = (x: number, y: number) => {
  const a = (x - OX) / (TW / 2),
    b = (y - TOP) / (TH / 2) - 1;
  return { i: (a + b) / 2, j: (b - a) / 2 };
};
export const walkable = (t: T) =>
  t === T.Road ||
  t === T.Plaza ||
  t === T.Path ||
  t === T.Bridge ||
  t === T.Promenade ||
  t === T.Pier;

/** A* over walkable tiles with 4-neighbour moves; returns tile centres. */
export function cityRoute(
  city: City,
  from: [number, number],
  to: [number, number],
) {
  const { g } = city;
  const key = (i: number, j: number) => i * 100 + j;
  const h = (i: number, j: number) => Math.abs(i - to[0]) + Math.abs(j - to[1]);
  const open = new Map<number, [number, number]>([[key(...from), from]]);
  const gs = new Map<number, number>([[key(...from), 0]]);
  const fs = new Map<number, number>([[key(...from), h(...from)]]);
  const prev = new Map<number, number>();
  const ok = (i: number, j: number) =>
    (i === to[0] && j === to[1]) || (g[i]?.[j] !== undefined && walkable(g[i][j]));
  while (open.size) {
    let bk = -1,
      bf = Infinity;
    for (const [k] of open) {
      const f = fs.get(k)!;
      if (f < bf) {
        bf = f;
        bk = k;
      }
    }
    const [ci, cj] = open.get(bk)!;
    open.delete(bk);
    if (ci === to[0] && cj === to[1]) {
      const out: [number, number][] = [];
      for (let k: number | undefined = bk; k !== undefined; k = prev.get(k))
        out.unshift([Math.floor(k / 100), k % 100]);
      return simplify(out);
    }
    for (const [a, c] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const ni = ci + a,
        nj = cj + c;
      if (!ok(ni, nj)) continue;
      const nk = key(ni, nj);
      // Prefer pavements and plazas over the carriageway.
      const cost = g[ni][nj] === T.Road ? 1.25 : 1;
      const tg = gs.get(bk)! + cost;
      if (tg < (gs.get(nk) ?? Infinity)) {
        prev.set(nk, bk);
        gs.set(nk, tg);
        fs.set(nk, tg + h(ni, nj));
        open.set(nk, [ni, nj]);
      }
    }
  }
  return [];
}
/** Drop collinear tiles so the walker moves in straight runs. */
function simplify(p: [number, number][]) {
  if (p.length < 3) return p;
  const out = [p[0]];
  for (let k = 1; k < p.length - 1; k++) {
    const [a, b, c] = [out[out.length - 1], p[k], p[k + 1]];
    if ((b[0] - a[0]) * (c[1] - b[1]) !== (b[1] - a[1]) * (c[0] - b[0]))
      out.push(b);
  }
  out.push(p[p.length - 1]);
  return out;
}
/** The tile the guide stands on in front of a building. */
export const cityDoor = (city: City, slug: string) =>
  city.buildings.find((b) => b.slug === slug)?.door;
export const CITY_GATE: [number, number] = [9, 12];
/** Bottom vertex of a building's footprint, where its sprite is anchored. */
export const buildingAnchor = (b: { i: number; j: number }) => {
  const v = tileCenter(b.i + 2.5, b.j + 2.5);
  return { x: v.x, y: v.y + TH / 2 };
};
