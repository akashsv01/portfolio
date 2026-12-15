/**
 * Isometric cutaway rooms drawn in SVG (design pack §7). One shared
 * geometry, eight distinct dressings. viewBox 1200 × 600: the back walls
 * meet at x = 600, the floor's far corner sits at y = 230.
 */
export type RoomKind =
  | "about"
  | "experience"
  | "skills"
  | "automation"
  | "education"
  | "honors"
  | "contact"
  | "project";
export type RoomTheme = {
  wallL: string;
  wallR: string;
  floorA: string;
  floorB: string;
  trim: string;
  accent: string;
  light: string;
};
const L = "100,480 600,230 600,20 100,270";
const R = "600,230 1100,480 1100,270 600,20";
const F = "100,480 600,230 1100,480 600,730";
/** Point on the left wall: u along (0 back corner → 1 front), v height 0..1 */
const lw = (u: number, v: number) => [600 - 500 * u, 230 + 250 * u - 210 * v] as const;
const rw = (u: number, v: number) => [600 + 500 * u, 230 + 250 * u - 210 * v] as const;
const quad = (pts: (readonly [number, number])[]) => pts.map((p) => p.join(",")).join(" ");
const leftPanel = (u0: number, u1: number, v0: number, v1: number) =>
  quad([lw(u0, v0), lw(u1, v0), lw(u1, v1), lw(u0, v1)]);
const rightPanel = (u0: number, u1: number, v0: number, v1: number) =>
  quad([rw(u0, v0), rw(u1, v0), rw(u1, v1), rw(u0, v1)]);
/** Floor point: a toward left corner, b toward right corner (0..1). */
const fl = (a: number, b: number) => [600 - 500 * a + 500 * b, 230 + 250 * a + 250 * b] as const;
const box = (a: number, b: number, w: number, d: number, h: number, top: string, side: string, front: string) => {
  const p0 = fl(a, b),
    p1 = fl(a, b + w),
    p2 = fl(a + d, b + w),
    p3 = fl(a + d, b);
  const up = (p: readonly [number, number]) => [p[0], p[1] - h] as const;
  return (
    <g>
      <polygon points={quad([p3, p2, up(p2), up(p3)])} fill={front} />
      <polygon points={quad([p1, p2, up(p2), up(p1)])} fill={side} />
      <polygon points={quad([up(p0), up(p1), up(p2), up(p3)])} fill={top} />
    </g>
  );
};

export function Room({ kind, theme, night }: { kind: RoomKind; theme: RoomTheme; night: boolean }) {
  const id = "room-" + kind;
  return (
    <svg className="roomArt" viewBox="0 0 1200 600" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      <defs>
        <linearGradient id={id + "-l"} x1="0" x2="1">
          <stop offset="0" stopColor={theme.wallL} stopOpacity="0.92" />
          <stop offset="1" stopColor={theme.wallL} />
        </linearGradient>
        <linearGradient id={id + "-r"} x1="1" x2="0">
          <stop offset="0" stopColor={theme.wallR} stopOpacity="0.9" />
          <stop offset="1" stopColor={theme.wallR} />
        </linearGradient>
        {/* Checker in floor space, mapped to isometric diamonds. */}
        <pattern id={id + "-f"} width="100" height="100" patternUnits="userSpaceOnUse" patternTransform="matrix(1 0.5 -1 0.5 600 230)">
          <rect width="100" height="100" fill={theme.floorA} />
          <rect width="50" height="50" fill={theme.floorB} />
          <rect x="50" y="50" width="50" height="50" fill={theme.floorB} />
          <path d="M0 0H100V100" fill="none" stroke="#000" strokeOpacity="0.06" strokeWidth="2" />
        </pattern>
        <linearGradient id={id + "-shadeL"} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.16" />
        </linearGradient>
        <linearGradient id={id + "-shadeF"} x1="0.5" y1="0" x2="0.5" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0.18" />
          <stop offset="0.35" stopColor="#000" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={id + "-glow"} cx="0.5" cy="0.3" r="0.6">
          <stop offset="0" stopColor={theme.light} stopOpacity={night ? 0.55 : 0.35} />
          <stop offset="1" stopColor={theme.light} stopOpacity="0" />
        </radialGradient>
      </defs>
      <polygon points={F} fill={`url(#${id}-f)`} />
      {/* contact shadow along the back walls */}
      <polygon points={F} fill={`url(#${id}-shadeF)`} />
      <polygon points={L} fill={`url(#${id}-l)`} />
      <polygon points={R} fill={`url(#${id}-r)`} />
      <polygon points={L} fill={`url(#${id}-shadeL)`} />
      <polygon points={L} fill="#000" opacity="0.06" />
      {dress(kind, theme, night)}
      {/* skirting and wall edge */}
      <polyline points="100,480 600,230 1100,480" fill="none" stroke={theme.trim} strokeWidth="6" />
      <line x1="600" y1="20" x2="600" y2="230" stroke={theme.trim} strokeWidth="3" opacity="0.6" />
      <polygon points={F} fill={`url(#${id}-glow)`} />
      {night && <rect width="1200" height="600" fill="#061026" opacity="0.18" />}
    </svg>
  );
}

function dress(kind: RoomKind, t: RoomTheme, night: boolean) {
  const sky = night ? "#16264a" : "#bfe6ff";
  switch (kind) {
    case "about":
      // Civic hall: arched windows, pilasters, a carved panel and a desk.
      return (
        <g>
          {[0.18, 0.44, 0.7].map((u) => (
            <g key={u}>
              <polygon points={rightPanel(u, u + 0.16, 0.12, 0.72)} fill={sky} />
              <polygon points={rightPanel(u, u + 0.16, 0.66, 0.78)} fill={t.trim} opacity="0.5" />
              <polygon points={rightPanel(u + 0.075, u + 0.085, 0.12, 0.72)} fill={t.trim} />
            </g>
          ))}
          {[0.08, 0.36, 0.64, 0.92].map((u) => (
            <polygon key={u} points={leftPanel(u, u + 0.04, 0, 1)} fill={t.trim} opacity="0.55" />
          ))}
          <polygon points={leftPanel(0.16, 0.86, 0.36, 0.86)} fill={t.accent} opacity="0.16" />
          {box(0.45, 0.28, 0.34, 0.16, 54, "#7a4b2e", "#5b3620", "#6a3f26")}
          {box(0.47, 0.42, 0.06, 0.06, 16, "#fffaf0", "#e8dcc6", "#f2e8d6")}
          <circle cx={fl(0.5, 0.33)[0]} cy={fl(0.5, 0.33)[1] - 88} r="9" fill={night ? "#ffd27a" : "#f6e7b8"} />
        </g>
      );
    case "experience":
      // Career archive: glass curtain wall over the bay and a steel track.
      return (
        <g>
          <polygon points={rightPanel(0.04, 0.96, 0.06, 0.94)} fill={night ? "#0d2244" : "#9fd3f2"} />
          {Array.from({ length: 9 }, (_, k) => (
            <polygon key={k} points={rightPanel(0.04 + k * 0.1, 0.05 + k * 0.1, 0.06, 0.94)} fill={t.trim} />
          ))}
          {[0.32, 0.62].map((v) => (
            <polygon key={v} points={rightPanel(0.04, 0.96, v, v + 0.012)} fill={t.trim} />
          ))}
          {/* distant skyline seen through the glass */}
          {[0.12, 0.22, 0.31, 0.47, 0.58, 0.7, 0.82].map((u, k) => (
            <polygon key={u} points={rightPanel(u, u + 0.06, 0.06, 0.2 + (k % 3) * 0.08)} fill={night ? "#1f3d6b" : "#6ea9cf"} opacity="0.75" />
          ))}
          <polygon points={leftPanel(0.06, 0.94, 0.66, 0.68)} fill={t.accent} />
          {[0.2, 0.5, 0.8].map((u) => (
            <polygon key={u} points={leftPanel(u - 0.11, u + 0.11, 0.18, 0.62)} fill={t.trim} opacity="0.35" />
          ))}
        </g>
      );
    case "skills":
      // Control centre: console banks, a wall of status panels, cable trays.
      return (
        <g>
          {Array.from({ length: 6 }, (_, k) => (
            <polygon key={k} points={leftPanel(0.08 + k * 0.145, 0.2 + k * 0.145, 0.42, 0.8)} fill={night ? "#0d3a3f" : "#164c52"} stroke={t.accent} strokeWidth="1.5" />
          ))}
          {Array.from({ length: 12 }, (_, k) => (
            <polygon key={k} points={rightPanel(0.06 + (k % 6) * 0.15, 0.17 + (k % 6) * 0.15, k < 6 ? 0.55 : 0.2, k < 6 ? 0.85 : 0.48)} fill={night ? "#082a2e" : "#0e3d42"} stroke={t.accent} strokeWidth="1" opacity="0.9" />
          ))}
          {box(0.15, 0.1, 0.8, 0.12, 40, "#2b6b70", "#1a4a4f", "#225a5f")}
          {box(0.55, 0.1, 0.8, 0.12, 40, "#2b6b70", "#1a4a4f", "#225a5f")}
          {[0.35, 0.75].map((a) => (
            <polyline key={a} points={quad([fl(a, 0), fl(a, 1)])} stroke={t.accent} strokeWidth="3" strokeDasharray="6 10" fill="none" opacity="0.8" />
          ))}
        </g>
      );
    case "automation":
      // Observatory: domed ceiling with stars and a telescope.
      return (
        <g>
          <polygon points={L} fill="#1b1036" opacity="0.75" />
          <polygon points={R} fill="#24154a" opacity="0.75" />
          {Array.from({ length: 70 }, (_, k) => {
            const u = ((k * 37) % 100) / 100,
              v = ((k * 61) % 100) / 100;
            const p = k % 2 ? lw(u, 0.25 + v * 0.7) : rw(u, 0.25 + v * 0.7);
            return <circle key={k} cx={p[0]} cy={p[1]} r={k % 7 ? 1.4 : 2.6} fill="#fff" opacity={0.5 + (k % 5) * 0.1} />;
          })}
          <polygon points={rightPanel(0.38, 0.5, 0.2, 1)} fill={night ? "#3a2b6a" : "#cfe8ff"} opacity="0.6" />
          {box(0.42, 0.42, 0.14, 0.14, 70, "#6a5aa8", "#4a3d80", "#584a96")}
          <polygon points={`${fl(0.48, 0.48)[0] - 10},${fl(0.48, 0.48)[1] - 70} ${fl(0.48, 0.48)[0] + 120},${fl(0.48, 0.48)[1] - 190} ${fl(0.48, 0.48)[0] + 138},${fl(0.48, 0.48)[1] - 172} ${fl(0.48, 0.48)[0] + 8},${fl(0.48, 0.48)[1] - 52}`} fill="#d6d2f2" />
        </g>
      );
    case "education":
      // Campus library: red brick, tall shelves, green lamps, reading tables.
      return (
        <g>
          {Array.from({ length: 8 }, (_, r) => (
            <polygon key={r} points={leftPanel(0, 1, r / 8, r / 8 + 0.006)} fill="#000" opacity="0.12" />
          ))}
          {[0.1, 0.4, 0.7].map((u) => (
            <g key={u}>
              <polygon points={rightPanel(u, u + 0.22, 0.04, 0.9)} fill="#5a3a24" />
              {[0.2, 0.4, 0.6, 0.8].map((v) => (
                <polygon key={v} points={rightPanel(u + 0.01, u + 0.21, v - 0.13, v - 0.01)} fill={["#2f6b4f", "#a8503c", "#d9b45a", "#3f5f9a"][Math.round(v * 5) % 4]} opacity="0.9" />
              ))}
            </g>
          ))}
          {box(0.3, 0.2, 0.26, 0.14, 34, "#8b5a36", "#6a4228", "#7a4e2f")}
          {box(0.62, 0.48, 0.26, 0.14, 34, "#8b5a36", "#6a4228", "#7a4e2f")}
          {[fl(0.36, 0.3), fl(0.68, 0.58)].map((p, k) => (
            <g key={k}>
              <rect x={p[0] - 2} y={p[1] - 70} width="4" height="34" fill="#3a3a2a" />
              <ellipse cx={p[0]} cy={p[1] - 72} rx="16" ry="7" fill="#2f7d4f" />
              <ellipse cx={p[0]} cy={p[1] - 62} rx="26" ry="10" fill="#ffe7a0" opacity={night ? 0.55 : 0.25} />
            </g>
          ))}
        </g>
      );
    case "honors":
      // Gallery: white walls, picture rails, spotlights, plinths.
      return (
        <g>
          {[0.22, 0.52, 0.82].map((u) => (
            <g key={u}>
              <polygon points={leftPanel(u - 0.1, u + 0.1, 0.35, 0.78)} fill={t.trim} opacity="0.25" />
              <polygon points={leftPanel(u - 0.02, u + 0.02, 0.92, 1)} fill="#333" />
              <polygon points={quad([lw(u, 0.92), lw(u - 0.14, 0.2), lw(u + 0.14, 0.2)])} fill="#fff6d8" opacity={night ? 0.32 : 0.18} />
            </g>
          ))}
          {[0.3, 0.7].map((u) => (
            <polygon key={u} points={rightPanel(u - 0.12, u + 0.12, 0.35, 0.78)} fill={t.trim} opacity="0.25" />
          ))}
          {box(0.55, 0.22, 0.09, 0.09, 64, "#fbfaf6", "#d9d5ca", "#ebe7dd")}
          {box(0.4, 0.55, 0.09, 0.09, 64, "#fbfaf6", "#d9d5ca", "#ebe7dd")}
          {box(0.7, 0.62, 0.09, 0.09, 64, "#fbfaf6", "#d9d5ca", "#ebe7dd")}
        </g>
      );
    case "contact":
      // Harbour at dusk: open sky, water, pier boards and lanterns.
      return (
        <g>
          <rect x="0" y="0" width="1200" height="600" fill={night ? "#0b1a3a" : "#ffcf9e"} />
          <rect x="0" y="0" width="1200" height="300" fill={night ? "#0f2148" : "#f7a978"} opacity="0.7" />
          <circle cx="880" cy="170" r="54" fill={night ? "#f2f0d8" : "#ffe9b0"} opacity="0.9" />
          <rect x="0" y="300" width="1200" height="300" fill={night ? "#0b2a52" : "#3b7fb6"} />
          {Array.from({ length: 14 }, (_, k) => (
            <rect key={k} x={60 + ((k * 173) % 1080)} y={330 + ((k * 47) % 240)} width={40 + (k % 4) * 20} height="2" fill="#fff" opacity="0.35" />
          ))}
          <polygon points="220,600 520,380 700,380 980,600" fill={t.floorA} />
          {Array.from({ length: 9 }, (_, k) => (
            <line key={k} x1={520 - k * 34} y1={380 + k * 25} x2={700 + k * 31} y2={380 + k * 25} stroke={t.floorB} strokeWidth="3" />
          ))}
          {[[520, 380], [700, 380], [380, 485], [840, 485]].map(([x, y], k) => (
            <g key={k}>
              <rect x={x - 3} y={y - 80} width="6" height="80" fill="#3a2a22" />
              <rect x={x - 9} y={y - 96} width="18" height="18" fill={night ? "#ffd27a" : "#f4e6c0"} />
              {night && <circle cx={x} cy={y - 87} r="34" fill="#ffd27a" opacity="0.18" />}
            </g>
          ))}
          <polygon points="760,330 900,330 880,360 780,360" fill="#e8574a" />
          <rect x="826" y="270" width="4" height="60" fill="#f4f1e8" />
          <polygon points="830,272 870,320 830,320" fill="#f4f1e8" />
        </g>
      );
    case "project":
      return (
        <g>
          <polygon points={rightPanel(0.1, 0.9, 0.18, 0.86)} fill="#0b1328" />
          <polygon points={rightPanel(0.12, 0.88, 0.22, 0.82)} fill={night ? "#16243f" : "#1e2c48"} />
          {[0.22, 0.46, 0.7].map((u) => (
            <polygon key={u} points={leftPanel(u - 0.1, u + 0.1, 0.3, 0.74)} fill={t.accent} opacity="0.22" />
          ))}
          {box(0.6, 0.3, 0.4, 0.12, 30, t.trim, t.wallR, t.wallL)}
        </g>
      );
  }
}
