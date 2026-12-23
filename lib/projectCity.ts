import geometry from "@/scripts/art/headland.json";

export const CITY_W = geometry.size[0],
  CITY_H = geometry.size[1];
export type Point = [number, number];
// The original street atlas ends at the southwest quay. Both walking
// directions and the painted boardwalk share these two extra junctions.
const quay = geometry.nodes.length;
export const pierRoute = [30, quay, quay + 1];
export const intersections = [
  ...geometry.nodes,
  [665, 1255],
  [529, 1320],
] as Point[];
export const CITY_GATE = intersections[geometry.gate];
export const { shore, plaza } = geometry;
export const roads = [...geometry.roads, pierRoute];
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
  "terrapin-events",
];

const titles: Record<string, [string, string]> = {
  kickoff: ["KickOff26 Stadium", "Match Day Quarter"],
  omnipitch: ["OmniPitch Broadcast Studio", "Match Day Quarter"],
  terp: ["TerpPlanner Planning Office", "Campus Row"],
  tidewell: ["TideWell Marine Station", "Waterfront"],
  "movie-mania": ["Movie Mania Cinema", "Main Street"],
  biteright: ["BiteRight Kitchen", "Main Street"],
  snaptask: ["SnapTask Capture Studio", "Workshop Lane"],
  "traffic-signs": ["Traffic Sign Lab", "Workshop Lane"],
  "delightful-drips": ["Delightful Drips Greenhouse", "Waterfront"],
  healthcare: ["Polyglot Health Centre", "Research Row"],
  phishing: ["Phishing Defence Lab", "Research Row"],
  poetry: ["Poetry Issue Archive", "Research Row"],
};

export type CityBuilding = {
  slug: string;
  name: string;
  quarter: string;
  cell: number;
  x: number;
  y: number;
  span: number;
  door: Point;
};
const buildings: CityBuilding[] = geometry.sites.map(([key, x, y, span], i) => {
  const slug = String(key);
  const [name, quarter] = titles[slug];
  return {
    slug,
    name,
    quarter,
    cell: spriteOrder.indexOf(slug),
    x: +x,
    y: +y,
    span: +span,
    door: intersections[geometry.doors[i]],
  };
});
buildings.push({
  slug: "terrapin-events",
  name: "Event Pavilion",
  quarter: "South Pier",
  cell: spriteOrder.indexOf("terrapin-events"),
  x: 415,
  y: 1375,
  span: 276,
  door: intersections[quay + 1],
});
const links = intersections.map(() => new Set<number>());
for (const route of roads)
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1],
      b = route[i];
    links[a].add(b);
    links[b].add(a);
  }
const city = { buildings, links };
export const buildCity = () => city;
export type City = typeof city;
export const buildingAnchor = ({ x, y }: CityBuilding) => ({ x, y });
export const cityDoor = ({ buildings }: City, slug: string) =>
  buildings.find((b) => b.slug === slug)?.door;

// Integer positions now identify junctions on the illustrated street network.
// Keep the half-cell interface used by journey planning and saved walkthroughs.
export const tileCenter = (i: number, j: number) => ({
  x: i - 0.5,
  y: j - 0.5,
});
export const toTile = (x: number, y: number) => ({ i: x + 0.5, j: y + 0.5 });
const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const nearest = (p: Point) =>
  intersections.reduce(
    (best, q, i) =>
      distance(q, p) < distance(intersections[best], p) ? i : best,
    0,
  );

/** Dijkstra over the very same polylines used to draw the pavements and bridge. */
export function cityRoute({ links }: City, from: Point, to: Point): Point[] {
  const source = nearest(from),
    end = nearest(to),
    fringe = new Set([source]),
    previous = new Map<number, number>();
  const cost = intersections.map(() => Infinity);
  cost[source] = 0;
  while (fringe.size) {
    const u = [...fringe].reduce((a, b) => (cost[a] < cost[b] ? a : b));
    if (u === end) {
      const route: Point[] = [];
      for (
        let i: number | undefined = end;
        i !== undefined;
        i = previous.get(i)
      )
        route.unshift(intersections[i]);
      return route;
    }
    fringe.delete(u);
    for (const v of links[u]) {
      const next = cost[u] + distance(intersections[u], intersections[v]);
      if (next >= cost[v]) continue;
      previous.set(v, u);
      cost[v] = next;
      fringe.add(v);
    }
  }
  return [];
}
