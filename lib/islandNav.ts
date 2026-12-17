/**
 * Ground contacts on the registered 1200 x 675 paintings. Coordinates mark
 * the boots, not the centre of a building or its clickable region.
 * See docs/design-v4/guide-atlas.png for the survey.
 */
export type P = { x: number; y: number };
type XY = [number, number];
const survey = {
  // Quayside steps, crossing and boulevard
  arrival: [829, 498],
  quayBend: [837, 493],
  quay: [851, 486],
  crane: [866, 480],
  harbourWalk: [892, 474],
  wharfSteps: [904, 467],
  wharfTop: [909, 459],
  eastSplit: [895, 451],
  eastTurn: [877, 440],
  eastCross: [858, 422],
  plazaE: [851, 416],
  marketE: [814, 417],
  plaza: [780, 417],
  mainW: [739, 416],
  mainLamp: [710, 416],
  cross: [683, 414],
  // Promenade to the green cottage door
  jetty: [814, 503],
  luggage: [803, 510],
  quayLamp: [782, 516],
  houseFront: [751, 522],
  cottageLamp: [736, 526],
  cottage: [718, 533],
  contact: [702, 537],
  // Technology centre stair
  labRoad: [927, 456],
  labTurn: [954, 462],
  skillsWalk: [970, 462],
  labSteps: [983, 454],
  skills: [994, 445],
  // East road, below the plaza trees
  avenue: [881, 387],
  eastLamps: [909, 367],
  eastBend: [930, 351],
  junction: [934, 340],
  // Campus gate, south of the statue
  campusRoad: [961, 337],
  campusGate: [990, 338],
  campusLane: [1005, 334],
  campusWalk: [1021, 325],
  statueE: [1054, 318],
  campusPath: [1076, 309],
  collegeSteps: [1091, 302],
  education: [1101, 289],
  // Uphill switchback behind the City Hall return
  fork: [922, 328],
  collegeTurn: [905, 316],
  northBend: [910, 309],
  lane1: [924, 299],
  laneN: [928, 286],
  lane2: [924, 274],
  laneW: [917, 265],
  heights: [905, 259],
  lane3: [906, 246],
  ridgeWall: [910, 232],
  ridge: [903, 211],
  ridgeBend: [903, 205],
  towersSteps: [915, 193],
  terrace: [927, 179],
  annex: [935, 174],
  towersGate: [956, 170],
  bank: [977, 171],
  experience: [992, 164],
  // West side of the basin
  fountainS: [777, 387],
  fountainSW: [744, 381],
  fountainW: [728, 374],
  basinW: [721, 365],
  basinNW: [725, 355],
  fountainNW: [739, 345],
  stepsW: [752, 335],
  stairs: [768, 329],
  about: [776, 299],
  // East side of the basin
  fountainSE: [809, 381],
  fountainE: [824, 374],
  basinE: [832, 364],
  basinNE: [828, 353],
  fountainNE: [812, 343],
  stepsE: [797, 335],
  // West road
  crossW: [660, 391],
  hillRd: [642, 378],
  hillTurn: [625, 363],
  arcadeCross: [623, 352],
  bend: [631, 337],
  // Theatre gateway
  cafe: [605, 335],
  marquee: [590, 328],
  projects: [588, 317],
  // Observatory via the hill terraces
  climb: [643, 321],
  cornerW: [640, 312],
  arcadeBend: [627, 304],
  hill1: [620, 281],
  hill2: [624, 266],
  promenade: [635, 254],
  roadTurn: [641, 242],
  hill3: [628, 222],
  cypress: [617, 210],
  obsTerrace: [586, 196],
  westSteps: [564, 187],
  automation: [545, 176],
  // Hall promenade, outside the balustrade
  hallCross: [641, 389],
  hallFork: [640, 397],
  hallBend: [634, 407],
  hallN: [630, 419],
  hallW: [631, 432],
  hallEntry: [630, 444],
  hallRd: [605, 465],
  hallWalk: [572, 479],
  court: [551, 483],
  honors: [531, 486],
} satisfies Record<string, XY>;
export const islandNodes: Record<string, XY> = survey;
type NodeId = keyof typeof survey;

const paths: NodeId[][] = [
  [
    "arrival", "quayBend", "quay", "crane", "harbourWalk",
    "wharfSteps", "wharfTop", "eastSplit", "eastTurn", "eastCross",
    "plazaE", "marketE", "plaza", "mainW", "mainLamp",
    "cross",
  ],
  [
    "arrival", "jetty", "luggage", "quayLamp", "houseFront",
    "cottageLamp", "cottage", "contact",
  ],
  [
    "wharfTop", "labRoad", "labTurn", "skillsWalk", "labSteps",
    "skills",
  ],
  [
    "plazaE", "avenue", "eastLamps", "eastBend", "junction",
  ],
  [
    "junction", "campusRoad", "campusGate", "campusLane", "campusWalk",
    "statueE", "campusPath", "collegeSteps", "education",
  ],
  [
    "junction", "fork", "collegeTurn", "northBend", "lane1",
    "laneN", "lane2", "laneW", "heights", "lane3",
    "ridgeWall", "ridge", "ridgeBend", "towersSteps", "terrace",
    "annex", "towersGate", "bank", "experience",
  ],
  [
    "plaza", "fountainS", "fountainSW", "fountainW", "basinW",
    "basinNW", "fountainNW", "stepsW", "stairs", "about",
  ],
  [
    "fountainS", "fountainSE", "fountainE", "basinE", "basinNE",
    "fountainNE", "stepsE", "stairs",
  ],
  [
    "cross", "crossW", "hillRd", "hillTurn", "arcadeCross",
    "bend",
  ],
  [
    "bend", "cafe", "marquee", "projects",
  ],
  [
    "bend", "climb", "cornerW", "arcadeBend", "hill1",
    "hill2", "promenade", "roadTurn", "hill3", "cypress",
    "obsTerrace", "westSteps", "automation",
  ],
  [
    "hillRd", "hallCross", "hallFork", "hallBend", "hallN",
    "hallW", "hallEntry", "hallRd", "hallWalk", "court",
    "honors",
  ],
];
export const islandEdges: [NodeId, NodeId][] = paths.flatMap((ids) =>
  ids.slice(1).map((id, i): [NodeId, NodeId] => [ids[i], id]),
);

const links = new Map<string, string[]>();
for (const [a, b] of islandEdges) {
  links.set(a, [...(links.get(a) ?? []), b]);
  links.set(b, [...(links.get(b) ?? []), a]);
}

const at = (id: string): P => {
  const [x, y] = islandNodes[id];
  return { x, y };
};
const distance = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y);
const mix = (a: P, b: P, t: number): P => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
});

// Trim each turn within the surveyed strip. The midpoint of the quadratic
// is at most 1.5 units from the waypoint. Never round a stop or a stair end.
function soften(path: P[]): P[] {
  if (path.length < 3) return path;
  const result = [path[0]];
  for (let i = 1; i + 1 < path.length; i++) {
    const a = path[i - 1], b = path[i], c = path[i + 1];
    const ab = distance(a, b), bc = distance(b, c);
    const dot = (b.x - a.x) * (c.x - b.x) + (b.y - a.y) * (c.y - b.y);
    if (dot > 0.985 * ab * bc) {
      result.push(b);
      continue;
    }
    const radius = Math.min(3, ab / 3, bc / 3);
    const entry = mix(b, a, radius / ab), exit = mix(b, c, radius / bc);
    result.push(entry, mix(b, mix(entry, exit, 0.5), 0.5), exit);
  }
  result.push(path[path.length - 1]);
  return result;
}

/** Dijkstra over measured paths. Invalid destinations never produce a
 * straight-line fallback. All returned points belong to the caller. */
export function islandRoute(from: string, to: string): P[] {
  if (!links.has(from) || !links.has(to)) return [];
  const cost = new Map([[from, 0]]);
  const previous = new Map<string, string>();
  const open = new Set([from]);
  while (open.size) {
    let u = "";
    for (const n of open) if (!u || cost.get(n)! < cost.get(u)!) u = n;
    open.delete(u);
    if (u === to) {
      const path = [at(u)];
      while (u !== from) {
        u = previous.get(u)!;
        path.push(at(u));
      }
      return soften(path.reverse());
    }
    for (const v of links.get(u)!) {
      const sum = cost.get(u)! + distance(at(u), at(v));
      if (sum < (cost.get(v) ?? Infinity)) {
        cost.set(v, sum);
        previous.set(v, u);
        open.add(v);
      }
    }
  }
  return [];
}

/** Resume on the same stretch of pavement. Choosing a globally nearest
 * vertex can cut across a planter when parallel paths are close together. */
export function nearestIslandNode(p: P) {
  let best = "arrival", offset = Infinity;
  for (const [a, b] of islandEdges) {
    const start = at(a), end = at(b);
    const dx = end.x - start.x, dy = end.y - start.y;
    const t = ((p.x - start.x) * dx + (p.y - start.y) * dy) / (dx * dx + dy * dy);
    const d = distance(p, mix(start, end, Math.min(1, Math.max(0, t))));
    if (d < offset) {
      offset = d;
      best = t < 0.5 ? a : b;
    }
  }
  return best;
}

// Footprints are separate from foreground silhouettes. A route may pass
// under a projecting lantern or crane arm, never through its base.
export const islandObstacles: { name: string; poly: XY[] }[] = [
  { name: "Quay garden and retaining wall", poly: [[716, 432], [754, 430], [823, 433], [852, 447], [861, 462], [856, 479], [796, 496], [733, 510]] },
  { name: "Lighthouse and cottage", poly: [[625, 471], [681, 461], [726, 477], [730, 520], [703, 532], [645, 551], [626, 538]] },
  { name: "Quay cargo", poly: [[794, 493], [806, 491], [809, 500], [797, 503]] },
  { name: "Harbour bench", poly: [[753, 510], [775, 503], [777, 510], [755, 516]] },
  { name: "Crane plinth", poly: [[848, 493], [868, 487], [883, 491], [884, 500], [866, 505], [848, 500]] },
  { name: "Post and moorings", poly: [[820, 506], [834, 510], [842, 526], [827, 528]] },
  { name: "Outer pier", poly: [[741, 550], [792, 530], [821, 519], [837, 517], [869, 510], [903, 499], [923, 490], [953, 485], [943, 590], [741, 590]] },
  { name: "Pier crates", poly: [[916, 480], [927, 472], [953, 475], [954, 497], [916, 494]] },
  { name: "Technology centre", poly: [[917, 384], [948, 365], [1002, 367], [1063, 407], [1066, 462], [1002, 442], [982, 438], [953, 450], [919, 440]] },
  { name: "East terrace", poly: [[893, 433], [902, 419], [916, 418], [916, 441], [893, 441]] },
  { name: "City Hall", poly: [[646, 210], [748, 134], [884, 199], [900, 225], [900, 302], [836, 326], [822, 326], [813, 295], [746, 295], [729, 326], [676, 324], [652, 300]] },
  { name: "Fountain basin", poly: [[729, 356], [748, 345], [772, 341], [805, 345], [824, 355], [825, 364], [815, 372], [796, 378], [773, 379], [745, 375], [730, 367]] },
  { name: "Southwest roses", poly: [[696, 379], [715, 370], [737, 383], [737, 406], [697, 404]] },
  { name: "Southeast roses", poly: [[817, 384], [837, 371], [858, 381], [855, 403], [817, 406]] },
  { name: "Northwest roses", poly: [[665, 337], [720, 333], [725, 343], [709, 359], [692, 373], [670, 363]] },
  { name: "Northeast roses", poly: [[827, 334], [884, 334], [881, 360], [860, 376], [844, 355], [826, 346]] },
  { name: "Hall garden", poly: [[523, 405], [596, 382], [623, 405], [626, 438], [540, 470], [517, 472]] },
  { name: "Hall plinth and balustrade", poly: [[388, 380], [490, 365], [551, 415], [521, 476], [473, 487], [387, 465]] },
  { name: "West promenade benches", poly: [[545, 468], [563, 462], [565, 470], [547, 478]] },
  { name: "Hall bench", poly: [[601, 445], [617, 439], [620, 446], [602, 452]] },
  { name: "Arcade and theatre", poly: [[424, 230], [572, 211], [608, 247], [613, 278], [616, 314], [585, 313], [526, 316], [475, 329], [423, 320]] },
  { name: "Cafe tables", poly: [[490, 314], [537, 310], [546, 330], [511, 338], [493, 332]] },
  { name: "Observatory", poly: [[481, 136], [597, 130], [624, 174], [589, 179], [565, 171], [491, 172]] },
  { name: "University west wing", poly: [[939, 237], [1007, 218], [1110, 214], [1113, 282], [1075, 284], [983, 292], [936, 284]] },
  { name: "Campus wall", poly: [[947, 312], [975, 314], [1004, 320], [1004, 328], [973, 325], [950, 321]] },
  { name: "Campus statue", poly: [[1042, 299], [1059, 299], [1061, 309], [1049, 311], [1038, 308]] },
  { name: "Campus lawn", poly: [[1009, 303], [1039, 290], [1075, 288], [1083, 299], [1055, 313], [1020, 320]] },
  { name: "Towers", poly: [[921, 90], [1040, 84], [1057, 156], [989, 159], [957, 165], [936, 166], [916, 155]] },
  { name: "North grove", poly: [[919, 217], [935, 210], [955, 216], [938, 256], [920, 259]] },
];
const posts: [number, number, number][] = [
  [741, 539, 2],
  [779, 526, 2],
  [586, 467, 2],
  [634, 397, 1.7],
  [632, 326, 2.3],
  [742, 398, 2],
  [810, 398, 2],
  [921, 316, 2.5],
  [952, 328, 2.5],
  [1016, 319, 2],
  [1006, 463, 2.5],
  [895, 437, 2],
  [907, 362, 2],
  [719, 338, 2],
  [836, 338, 2],
  [630, 240, 2],
];
for (const [x, y, r] of posts) {
  islandObstacles.push({
    name: `Lamp ${x}, ${y}`,
    poly: [[x - r, y], [x, y - r], [x + r, y], [x, y + r]],
  });
}

// Foreground fragments are copied from the current theme by IslandScene.
export const islandOccluders: { poly: XY[]; base: number }[] = [
  { base: 541, poly: [[735, 521], [737, 514], [743, 513], [746, 522], [742, 525], [743, 541], [739, 541], [739, 525]] },
  { base: 528, poly: [[771, 493], [774, 484], [781, 483], [788, 490], [785, 499], [781, 501], [782, 528], [777, 528], [778, 500]] },
  { base: 503, poly: [[847, 498], [850, 488], [858, 486], [860, 463], [866, 463], [891, 454], [896, 456], [895, 465], [894, 465], [893, 459], [873, 478], [875, 488], [882, 490], [882, 500], [865, 503]] },
  { base: 538, poly: [[646, 403], [652, 389], [657, 403], [670, 415], [666, 418], [667, 429], [674, 432], [671, 443], [667, 447], [675, 530], [635, 530], [639, 447], [633, 443], [632, 431], [638, 428], [638, 417], [634, 415]] },
  { base: 399, poly: [[627, 373], [631, 367], [635, 374], [633, 380], [633, 399], [629, 399], [630, 379]] },
  { base: 398, poly: [[737, 374], [742, 366], [748, 373], [744, 378], [744, 398], [740, 398], [740, 378]] },
  { base: 398, poly: [[805, 374], [810, 366], [816, 373], [812, 378], [812, 398], [808, 398], [808, 378]] },
  { base: 240, poly: [[627, 221], [631, 217], [635, 223], [632, 227], [632, 240], [629, 240], [629, 227]] },
  { base: 328, poly: [[628, 294], [633, 289], [637, 296], [634, 302], [634, 328], [630, 328], [631, 302]] },
  { base: 317, poly: [[916, 294], [920, 288], [925, 294], [922, 301], [922, 317], [919, 317], [919, 300]] },
  { base: 371, poly: [[906, 344], [910, 339], [915, 346], [912, 352], [912, 365], [908, 365], [909, 352]] },
];
