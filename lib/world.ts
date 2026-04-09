import { studies } from "./studies";
export const width = 1200,
  height = 675;
type Place = {
  id: string;
  name: string;
  site: string;
  x: number;
  y: number;
  area: string;
  label: [number, number];
};
export const places: Place[] = [
  {
    id: "about",
    name: "About me",
    site: "Central Plaza",
    x: 777,
    y: 239,
    label: [776, 130],
    area: "632,275 642,193 714,186 751,115 792,100 822,178 907,197 912,291 846,320 872,377 779,412 682,383 703,320 641,300",
  },
  {
    id: "projects",
    name: "Projects",
    site: "Project District",
    x: 503,
    y: 268,
    label: [499, 218],
    area: "365,321 374,261 427,249 429,191 563,202 574,230 621,237 631,317 555,348 464,328 389,348",
  },
  {
    id: "experience",
    name: "Experience",
    site: "Career Towers",
    x: 995,
    y: 115,
    label: [995, 120],
    area: "901,154 911,95 924,43 982,29 997,4 1009,40 1063,29 1093,172 978,193",
  },
  {
    id: "skills",
    name: "Skills",
    site: "Technology District",
    x: 1044,
    y: 408,
    label: [1040, 353],
    area: "914,436 919,376 984,348 1033,320 1102,335 1150,336 1178,417 1106,464 1004,466",
  },
  {
    id: "education",
    name: "Education",
    site: "University Campus",
    x: 1068,
    y: 257,
    label: [1089, 219],
    area: "918,293 931,220 983,196 1071,181 1107,156 1135,195 1199,215 1199,300 1060,313 959,325",
  },
  {
    id: "honors",
    name: "Achievements",
    site: "Hall of Distinction",
    x: 463,
    y: 408,
    label: [456, 363],
    area: "377,442 369,376 463,330 545,351 595,369 559,475 455,497",
  },
  {
    id: "contact",
    name: "Contact",
    site: "Collaboration Harbour",
    x: 669,
    y: 492,
    label: [649, 418],
    area: "585,531 611,471 629,470 632,402 671,393 682,457 722,460 777,495 904,447 1093,478 1075,563 941,583 848,623 733,597",
  },
  {
    id: "automation",
    name: "AI & automation",
    site: "AI Observatory",
    x: 550,
    y: 136,
    label: [542, 99],
    area: "446,175 460,119 505,102 518,68 601,65 609,117 639,128 643,183 575,200 457,185",
  },
];
export const project = (id: string) => studies.find((s) => s.slug === id);
export const locate = (key: string) =>
  places.find(
    (p) =>
      p.id ===
      (project(key)
        ? "projects"
        : (
            {
              certifications: "honors",
              testimonials: "experience",
              recruiter: "about",
              tours: "about",
              archive: "projects",
            } as Record<string, string>
          )[key] || key),
  );
export const info = [
  ...places.map((p) => p.id),
  "certifications",
  "testimonials",
  "archive",
  "recruiter",
  "tours",
];
export const buildings = [
  ["kickoff", "Systems", "Stadium"],
  ["tidewell", "AI", "Marine station"],
  ["omnipitch", "AI", "Broadcast studio"],
  ["snaptask", "AI", "Capture studio"],
  ["terp", "AI", "Planning office"],
  ["movie-mania", "Web", "Cinema"],
  ["biteright", "AI", "Restaurant"],
  ["healthcare", "Data", "Medical center"],
  ["phishing", "AI", "Security lab"],
  ["traffic-signs", "AI", "Traffic lab"],
  ["delightful-drips", "Systems", "Greenhouse"],
  ["poetry", "Data", "Archives"],
].map(([slug, group, site], tile) => ({ slug, group, site, tile }));
export const building = (slug: string) =>
  buildings.find((b) => b.slug === slug)!;
export const tours = [
  {
    name: "Island tour",
    steps: [
      "about",
      "experience",
      "projects",
      "skills",
      "education",
      "contact",
    ],
  },
  {
    name: "AI & automation",
    steps: ["automation", "omnipitch", "tidewell", "phishing"],
  },
  {
    name: "Backend systems",
    steps: ["experience", "healthcare", "kickoff", "movie-mania"],
  },
  {
    name: "Recruiter overview",
    steps: ["recruiter", "experience", "education", "contact"],
  },
  {
    name: "Selected engineering",
    steps: studies.filter((p) => p.featured).map((p) => p.slug),
  },
  {
    name: "Full-stack engineering",
    steps: ["terp", "snaptask", "kickoff", "movie-mania"],
  },
];
export function stopAt(tour: number, page: string) {
  const steps = tours[tour]?.steps;
  if (!steps) return -1;
  if (steps.includes(page)) return steps.indexOf(page);
  if (project(page)) return steps.indexOf("projects");
  if (page === "honors" || page === "certifications")
    return steps.indexOf("education");
  if (page === "automation") return steps.indexOf("skills");
  return -1;
}
export const directions: Record<string, string> = {
  about:
    "Start at City Hall with the question that shaped my approach to engineering.",
  experience:
    "Follow my path from data processing at S&P Global to network automation at Cisco.",
  projects:
    "Step inside a building for a case study. You can continue the tour from any project.",
  skills:
    "Choose a tool to trace it to the projects and roles where I used it.",
  automation:
    "From network logs to football replays, explore how I connect AI output to evidence.",
  education:
    "Visit my graduate and undergraduate programs, then see the honors I earned.",
  contact:
    "We’ve reached the harbour. Get in touch about a 2027 role or connect on LinkedIn.",
  recruiter: "Start with a short summary and my three selected projects.",
  kickoff:
    "Look for the boundary between official match data and simulated outcomes.",
  omnipitch:
    "Trace the link between a line of commentary and the match events behind it.",
  tidewell:
    "See how voice input, transcript feedback and consent fit together.",
  terp: "Follow a course recommendation from the dashboard to the service behind it.",
  phishing:
    "Explore the trade-offs of analyzing email text and imagery together.",
  healthcare: "See how one interface works across three database models.",
  snaptask: "Follow a screenshot from capture to a proposed action.",
  "movie-mania": "Follow a booking from film selection to seat reservation.",
};
export const stopTitle = (id: string) =>
  project(id)?.name ??
  (id === "education"
    ? "Education & honors"
    : id === "recruiter"
      ? "Recruiter view"
      : (locate(id)?.name ?? id));

const evidence: Record<string, string[]> = {
  "Generative AI": ["omnipitch", "tidewell", "terp", "biteright", "snaptask"],
  "LLM Integration": ["terp", "tidewell", "snaptask"],
  "Load testing": ["kickoff"],
  Python: ["kickoff", "terp", "biteright"],
  TypeScript: ["kickoff"],
  SQL: ["healthcare", "movie-mania", "kickoff"],
};
export function matchesSkill(p: (typeof studies)[number], term: string) {
  return (
    p.skills.some((s) => s === term || s.endsWith(" " + term)) ||
    evidence[term]?.includes(p.slug)
  );
}
