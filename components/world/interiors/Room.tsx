import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";

// Windows and landmarks share the 1672 × 941 daylight coordinate system.
// The night painting is one pixel narrower and maps to the same plane.
type View = [left: number, top: number, width: number, height: number];
type Target = [
  label: string,
  x: number,
  y: number,
  width: number,
  height: number,
];
type Scene = {
  view: View;
  phone: View;
  alt: string;
  targets: Target[];
  reverse?: boolean;
};

const scenes: Record<District, Scene> = {
  about: {
    view: [250, 86, 1135, 359],
    phone: [814, 105, 538, 314],
    alt: "The gold dome and two wings of City Hall overlooking Central Plaza.",
    targets: [
      ["What I work on", 1083, 223, 102, 62],
      ["My engineering approach", 969, 353, 81, 54],
      ["Where I’m headed", 1195, 353, 81, 54],
    ],
  },
  experience: {
    view: [698, 0, 973, 282],
    phone: [1161, 0, 480, 267],
    alt: "Twin glass towers joined by an entrance beneath the radio mast.",
    targets: [
      ["S&P Global", 1327, 153, 61, 87],
      ["Cisco internship", 1381, 217, 35, 31],
      ["Cisco", 1440, 153, 61, 87],
    ],
  },
  skills: {
    view: [780, 412, 892, 277],
    phone: [1230, 414, 442, 259],
    alt: "Satellite dishes, glass offices and server racks at the technology campus.",
    targets: [
      ["Server racks · Databases", 1550, 502, 71, 37],
      ["Satellite dish · Networking", 1420, 484, 43, 37],
      ["Offices · Web and APIs", 1341, 570, 73, 55],
    ],
  },
  automation: {
    view: [493, 20, 957, 272],
    phone: [532, 56, 482, 248],
    reverse: true,
    alt: "A telescope, a luminous research lab and a small dome on the headland.",
    targets: [
      ["Telescope · Agentic systems", 802, 132, 52, 27],
      ["Laboratory · Multimodal systems", 728, 221, 53, 36],
      ["East dome · Conversational AI", 856, 199, 36, 35],
    ],
  },
  education: {
    view: [748, 182, 924, 258],
    phone: [1264, 209, 408, 235],
    alt: "A clock tower and red brick teaching halls framing the campus lawn.",
    targets: [
      ["Graduate studies", 1536, 315, 34, 86],
      ["Undergraduate studies", 1373, 344, 69, 66],
    ],
  },
  honors: {
    view: [365, 438, 1000, 260],
    phone: [407, 442, 449, 249],
    reverse: true,
    alt: "A golden statue and a colonnade above the sea.",
    targets: [
      ["Certifications", 708, 562, 43, 71],
      ["Academic awards", 628, 596, 30, 70],
    ],
  },
  contact: {
    view: [239, 395, 1011, 545],
    phone: [729, 487, 682, 410],
    alt: "A striped lighthouse and fishing boats moored at the harbour.",
    targets: [
      ["Lighthouse · Email", 910, 656, 45, 116],
      ["Fishing boat · Professional profiles", 1134, 806, 85, 49],
    ],
  },
};

export type District =
  | "about"
  | "experience"
  | "skills"
  | "automation"
  | "education"
  | "honors"
  | "contact";
export const isDistrict = (id: string): id is District =>
  Object.hasOwn(scenes, id);

function frame([x, y, w, h]: View, prefix: string) {
  return {
    [prefix + "ratio"]: w / h,
    [prefix + "width"]: (1672 / w) * 100 + "%",
    [prefix + "x"]: (-x / w) * 100 + "%",
    [prefix + "y"]: (-y / h) * 100 + "%",
  };
}

type RoomProps = {
  district: District;
  night: boolean;
  active: number;
  onSelect: (target: number) => void;
  children: ReactNode;
};

export function Room({
  district,
  night,
  active,
  onSelect,
  children,
}: RoomProps) {
  const { alt, targets, view, phone, reverse } = scenes[district];
  const target = targets[active];
  const style = {
    ...frame(view, "--view-"),
    ...frame(phone, "--phone-"),
    "--aim": reverse ? "28%" : "74%",
    "--focus-x": ((target[1] - view[0]) / view[2]) * 100 + "%",
    "--focus-y": ((target[2] - view[1]) / view[3]) * 100 + "%",
  } as CSSProperties;

  return (
    <section
      className={"dest-scene" + (reverse ? " dest-reverse" : "")}
      style={style}
    >
      <div className="dest-lead">{children}</div>
      <div className="dest-viewport">
        <div className="dest-window">
          <div className="dest-painting">
            <Image
              src={night ? "/world/night.webp" : "/world/day.webp"}
              alt={alt}
              width={1672}
              height={941}
              loading="eager"
              unoptimized
              draggable={false}
            />
            {targets.map(([label, x, y, w, h], i) => (
              <button
                key={label}
                className="dest-object"
                type="button"
                aria-label={label}
                aria-pressed={active === i}
                onClick={() => onSelect(i)}
                style={{
                  left: (x / 1672) * 100 + "%",
                  top: (y / 941) * 100 + "%",
                  width: (w / 1672) * 100 + "%",
                  height: (h / 941) * 100 + "%",
                }}
              >
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
