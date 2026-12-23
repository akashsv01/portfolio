import { featured } from "./projects/featured";
import { archive } from "./projects/archive";
export type Project = {
  slug: string;
  name: string;
  repo: string;
  revision: string;
  path: string;
  year: number;
  demo?: string;
  privateRepo?: boolean;
  report?: string;
  change?: [string, string];
  role: string;
  domain: string;
  skills: string[];
  desc: string;
  problem: string;
  decision: string;
  contribution: string;
  outcome: string;
  flow: [string, string][];
};
const screens: Record<string, string> = {
  kickoff: "Tournament home",
  terp: "Planner setup",
  omnipitch: "Match replay landing page",
  tidewell: "Support app home",
  snaptask: "Screenshot workspace",
  "movie-mania": "Booking home",
  poetry: "Team chart of resolution times by issue label",
  "delightful-drips": "Moisture sensor prototype",
};
export const studies = [...featured, ...archive].map((p) => {
  const url = "https://github.com/akashsv01/" + p.repo;
  return {
    ...p,
    title: p.name,
    caption: screens[p.slug],
    screen: screens[p.slug]
      ? "/projects/" + p.slug + "-screen.webp"
      : undefined,
    url,
    source: p.privateRepo ? undefined : url,
    reportURL: p.report
      ? url +
        "/blob/" +
        p.revision +
        "/" +
        p.report.split("/").map(encodeURIComponent).join("/")
      : undefined,
    image: "/projects/" + p.slug + ".webp",
    thumbnail: "/projects/" + p.slug + "-small.webp",
    featured: featured.includes(p),
  };
});
export type Study = (typeof studies)[number];
