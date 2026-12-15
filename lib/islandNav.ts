/**
 * Pedestrian graph traced on the 1200 × 675 island painting (design pack §3,
 * docs/design-v2/island-nav-graph.png). Nodes sit on roads, crossings,
 * stairs and promenades; edges never cross water or buildings.
 * Destination nodes use the same ids as `places` in lib/world.ts.
 */
export type P = { x: number; y: number };
export const islandNodes: Record<string, [number, number]> = {
  arrival: [745, 505],
  harbourWalk: [745, 470],
  mainW: [740, 413],
  plaza: [777, 408],
  fountainW: [732, 390],
  fountainNW: [732, 338],
  stairs: [765, 318],
  about: [776, 296],
  cross: [684, 411],
  hillRd: [650, 362],
  bend: [628, 322],
  cafe: [560, 330],
  projects: [512, 325],
  hill2: [636, 270],
  hill3: [624, 226],
  obsTerrace: [592, 195],
  automation: [532, 184],
  hallRd: [600, 445],
  hallWalk: [520, 458],
  honors: [460, 452],
  houseFront: [700, 530],
  contact: [655, 520],
  plazaE: [851, 418],
  eastSplit: [905, 440],
  skillsWalk: [960, 452],
  skills: [998, 440],
  junction: [930, 335],
  campusWalk: [1000, 316],
  education: [1046, 290],
  lane1: [925, 290],
  lane2: [916, 250],
  lane3: [925, 200],
  towersGate: [960, 176],
  experience: [993, 165],
};
const edges: [string, string][] = [
  ["arrival", "harbourWalk"],
  ["harbourWalk", "mainW"],
  ["mainW", "plaza"],
  ["mainW", "cross"],
  ["plaza", "plazaE"],
  ["mainW", "fountainW"],
  ["fountainW", "fountainNW"],
  ["fountainNW", "stairs"],
  ["stairs", "about"],
  ["cross", "hillRd"],
  ["hillRd", "bend"],
  ["bend", "cafe"],
  ["cafe", "projects"],
  ["bend", "hill2"],
  ["hill2", "hill3"],
  ["hill3", "obsTerrace"],
  ["obsTerrace", "automation"],
  ["cross", "hallRd"],
  ["hallRd", "hallWalk"],
  ["hallWalk", "honors"],
  ["arrival", "houseFront"],
  ["houseFront", "contact"],
  ["plazaE", "eastSplit"],
  ["eastSplit", "skillsWalk"],
  ["skillsWalk", "skills"],
  ["plazaE", "junction"],
  ["junction", "campusWalk"],
  ["campusWalk", "education"],
  ["junction", "lane1"],
  ["lane1", "lane2"],
  ["lane2", "lane3"],
  ["lane3", "towersGate"],
  ["towersGate", "experience"],
];
const adj = new Map<string, string[]>();
for (const [a, b] of edges) {
  adj.set(a, [...(adj.get(a) || []), b]);
  adj.set(b, [...(adj.get(b) || []), a]);
}
const dist = (a: string, b: string) => {
  const [ax, ay] = islandNodes[a],
    [bx, by] = islandNodes[b];
  return Math.hypot(ax - bx, ay - by);
};
/** Shortest walkable route between two nodes (Dijkstra; the graph is tiny). */
export function islandRoute(from: string, to: string): P[] {
  if (!islandNodes[from] || !islandNodes[to]) return [];
  const d = new Map<string, number>([[from, 0]]);
  const prev = new Map<string, string>();
  const open = new Set([from]);
  while (open.size) {
    let u = "";
    for (const n of open) if (!u || d.get(n)! < d.get(u)!) u = n;
    open.delete(u);
    if (u === to) break;
    for (const v of adj.get(u) || []) {
      const alt = d.get(u)! + dist(u, v);
      if (alt < (d.get(v) ?? Infinity)) {
        d.set(v, alt);
        prev.set(v, u);
        open.add(v);
      }
    }
  }
  const path: string[] = [];
  for (let n: string | undefined = to; n; n = prev.get(n)) {
    path.unshift(n);
    if (n === from) break;
  }
  if (path[0] !== from) return [];
  return path.map((n) => ({ x: islandNodes[n][0], y: islandNodes[n][1] }));
}
/** Nearest graph node to a world point (to resume from wherever the guide is). */
export function nearestIslandNode(p: P) {
  let best = "arrival",
    bd = Infinity;
  for (const [k, [x, y]] of Object.entries(islandNodes)) {
    const dd = Math.hypot(x - p.x, y - p.y);
    if (dd < bd) {
      bd = dd;
      best = k;
    }
  }
  return best;
}
/**
 * Painted objects that stand in front of walkable paths. The actor layer
 * redraws these regions of the painting over the guide when the guide is
 * behind them (its feet are above the occluder's base line).
 */
export const islandOccluders: { poly: [number, number][]; base: number }[] = [
  {
    // Lighthouse tower and lantern, in front of the promenade crossing
    poly: [
      [633, 392],
      [646, 377],
      [661, 378],
      [674, 393],
      [676, 452],
      [680, 525],
      [628, 525],
      [631, 452],
    ],
    base: 525,
  },
];
