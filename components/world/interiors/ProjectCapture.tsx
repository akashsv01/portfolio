import { Enlarge } from "@/components/ui/Enlarge";

type Capture = {
  alt: string;
  kind?: string;
  width?: number;
  height?: number;
};

const captures: Record<string, Capture> = {
  kickoff: {
    alt: "Tournament home with links to live matches, bracket predictions and fan rooms.",
  },
  tidewell: {
    alt: "TideWell’s welcome screen with check-in information and an option to try the demo.",
  },
  omnipitch: {
    alt: "Fan and analyst views alongside a simulated sequence ending in a shot on target.",
  },
  terp: {
    alt: "Planner setup with fields for a degree program, start date and transcript.",
  },
  snaptask: {
    alt: "Screenshot upload area with examples of reminders for a flight, a message and a bill.",
  },
  "movie-mania": {
    alt: "Cinema home page with movie search and account sign-in.",
    width: 1263,
    height: 555,
  },
  poetry: {
    kind: "Project chart",
    alt: "Box plots of resolution times by label. Feature requests show a higher median than bug reports or documentation issues.",
    width: 1440,
    height: 834,
  },
  "delightful-drips": {
    kind: "Prototype photo",
    alt: "A potted plant with labeled soil moisture probes and ESP8266 boards around the rim.",
    width: 1165,
    height: 671,
  },
};

export function ProjectCapture({
  slug,
  src,
  caption,
  eager = false,
}: {
  slug: string;
  src: string;
  caption: string;
  eager?: boolean;
}) {
  const {
    kind = "Product screen",
    alt,
    width = 1440,
    height = 900,
  } = captures[slug] ?? { alt: caption };
  return (
    <Enlarge
      src={src}
      alt={alt}
      width={width}
      height={height}
      title={caption}
      label={kind + " · " + caption}
      eager={eager}
    />
  );
}
