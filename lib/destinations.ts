/**
 * Painted destinations (design pack v3). Each destination is a hand-directed
 * isometric cutaway painting in the island's medium, plus object hotspots
 * and an ambient layer. Coordinates are in the artwork's own pixels.
 */
export type HotspotKind = "screen" | "desk" | "gallery" | "rack" | "roof" | "lounge";
export type Hotspot = {
  id: HotspotKind;
  /** traced outline of the object in the painting */
  area: [number, number][];
  /** floor node where the guide stands to present it */
  stand: string;
  /** label of the object in the room */
  object: string;
  /** rundown title */
  title: string;
  x: number;
  y: number;
};
export type Ambient =
  | { kind: "tally"; x: number; y: number; period: number; phase: number }
  | { kind: "lamp"; x: number; y: number; w: number; h: number; color: string }
  | { kind: "pitch"; x0: number; y0: number; x1: number; y1: number }
  | { kind: "flicker"; x0: number; y0: number; x1: number; y1: number; seed: number }
  | { kind: "wave"; x0: number; y0: number; x1: number; y1: number };
export type PaintedDestination = {
  slug: string;
  art: { w: number; h: number; day: string; night: string; small: { day: string; night: string } };
  background: { day: string; night: string };
  room: string;
  hotspots: Hotspot[];
  ambient: Ambient[];
  guide: { x: number; y: number; height: number };
  /** walkable floor graph: guide never leaves the ground floor */
  floor: { nodes: Record<string, [number, number]>; edges: [string, string][] };
  /** where the building's facade sits inside the painting (for the entrance match cut) */
  shell: { x: number; y: number; w: number; h: number };
};
export const painted: Record<string, PaintedDestination> = {
  omnipitch: {
    slug: "omnipitch",
    room: "Broadcast Studio",
    art: {
      w: 1536,
      h: 864,
      day: "/world/interiors/omnipitch-day.webp",
      night: "/world/interiors/omnipitch-night.webp",
      small: { day: "/world/interiors/omnipitch-day-small.webp", night: "/world/interiors/omnipitch-night-small.webp" },
    },
    background: { day: "#caebfe", night: "#081128" },
    hotspots: [
      { id: "desk", object: "Presenter desk", title: "The product", x: 690, y: 600, stand: "front", area: [[520, 560], [700, 548], [862, 596], [862, 668], [700, 666], [520, 628]] },
      { id: "screen", object: "Tactical video wall", title: "Match replay", x: 770, y: 455, stand: "wall", area: [[620, 386], [920, 388], [920, 542], [620, 522]] },
      { id: "gallery", object: "Control gallery", title: "How it works", x: 760, y: 262, stand: "wall", area: [[462, 122], [1090, 122], [1090, 352], [1050, 360], [520, 300], [462, 258]] },
      { id: "rack", object: "Equipment rack", title: "Stack and approach", x: 1120, y: 312, stand: "stairs", area: [[1088, 246], [1152, 246], [1152, 382], [1088, 382]] },
      { id: "lounge", object: "Green room", title: "My contribution", x: 322, y: 282, stand: "left", area: [[252, 166], [398, 166], [398, 322], [252, 334]] },
      { id: "roof", object: "Uplink dish", title: "Source and links", x: 1214, y: 98, stand: "stairs", area: [[1148, 12], [1282, 12], [1282, 176], [1148, 176]] },
    ],
    ambient: [
      { kind: "pitch", x0: 632, y0: 396, x1: 910, y1: 530 },
      { kind: "tally", x: 372, y: 538, period: 2.6, phase: 0 },
      { kind: "tally", x: 652, y: 623, period: 3.1, phase: 0.7 },
      { kind: "tally", x: 957, y: 613, period: 2.9, phase: 1.4 },
      { kind: "lamp", x: 1036, y: 226, w: 40, h: 22, color: "255,70,60" },
      { kind: "flicker", x0: 541, y0: 132, x1: 609, y1: 196, seed: 1 },
      { kind: "flicker", x0: 636, y0: 152, x1: 704, y1: 210, seed: 2 },
      { kind: "flicker", x0: 856, y0: 192, x1: 924, y1: 242, seed: 3 },
      { kind: "flicker", x0: 931, y0: 206, x1: 995, y1: 256, seed: 4 },
      { kind: "flicker", x0: 333, y0: 444, x1: 406, y1: 526, seed: 5 },
      { kind: "wave", x0: 1020, y0: 296, x1: 1080, y1: 328 },
    ],
    guide: { x: 1010, y: 724, height: 96 },
    floor: {
      nodes: { door: [1010, 724], front: [800, 712], wall: [905, 604], stairs: [1112, 650], centre: [600, 712], left: [452, 640] },
      edges: [["door", "front"], ["door", "stairs"], ["door", "wall"], ["front", "centre"], ["centre", "left"], ["front", "wall"]],
    },
    shell: { x: 76, y: 10, w: 1384, h: 790 },
  },
};
