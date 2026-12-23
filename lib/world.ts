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
  ["terrapin-events", "Systems", "Event Pavilion"],
].map(([slug, group, site], tile) => ({ slug, group, site, tile }));
export const building = (slug: string) =>
  buildings.find((b) => b.slug === slug)!;
export const tours = [
  {
    id: "explore",
    name: "Explore Akash World",
    description:
      "Meet Akash, visit Project City and see how his work at Cisco shaped what he builds.",
    steps: [
      "about",
      "experience",
      "projects",
      "skills",
      "education",
      "honors",
      "contact",
    ],
  },
  {
    id: "ai",
    name: "AI & Automation",
    description:
      "How do you check an AI answer? Look for clues in network logs, match replays and email.",
    steps: ["automation", "omnipitch", "traffic-signs", "phishing"],
  },
  {
    id: "backend",
    name: "Backend & Data Systems",
    description:
      "See how a waitlist handles the last seat, then explore databases, issue history and calendar exports.",
    steps: [
      "experience",
      "terrapin-events",
      "healthcare",
      "poetry",
      "snaptask",
    ],
  },
  {
    id: "recruiter",
    name: "Recruiter Express",
    description:
      "Review Akash’s experience, projects and education, then hear from his colleagues.",
    steps: ["recruiter", "testimonials", "contact"],
  },
  {
    id: "software",
    name: "Software Engineering",
    description:
      "See how design decisions shape a tournament simulator, voice alerts and smart irrigation.",
    steps: ["kickoff", "tidewell", "delightful-drips"],
  },
  {
    id: "full-stack",
    name: "Full-Stack Development",
    description:
      "Trace a request from the screen to the server in three web apps.",
    steps: ["terp", "biteright", "movie-mania"],
  },
];
export function stopAt(tour: number, page: string) {
  const steps = tours[tour]?.steps;
  if (!steps) return -1;
  if (steps.includes(page)) return steps.indexOf(page);
  if (project(page) || page === "archive" || page === "list")
    return steps.indexOf("projects");
  if (page === "achievements" || page === "certifications")
    return steps.indexOf("honors");
  if (page === "testimonials") return steps.indexOf("experience");
  return -1;
}
export const directions: Record<string, string> = {
  about:
    "Meet Akash S Vora, a software engineer who built tools for network teams at Cisco.",
  experience:
    "At Cisco, Akash went from building a staffing tool as an intern to troubleshooting live networks.",
  projects:
    "Pick a building to explore the project inside. I’ll keep our place on the tour.",
  skills:
    "See how Akash used Python to automate network tasks and build web services.",
  education:
    "Akash expects to finish his master’s in software engineering at Maryland in May 2027.",
  honors:
    "SnapTask was one of five projects Akash’s team built at DevFest DC. They finished as Top 3 finalists.",
  contact:
    "Akash is looking for software and AI engineering roles in 2027. You can reach him here.",
  recruiter:
    "Start with Akash’s Resume or scroll through his experience, projects and education.",
  testimonials:
    "Read what Akash’s colleagues noticed about the way he works with others.",
  automation:
    "At Cisco, Akash built an AI tool to help engineers find clues in network logs.",
  omnipitch:
    "Akash helped sync OmniPitch’s commentary with replays for the Microsoft Premier League Hackathon.",
  "traffic-signs":
    "A saved model lets the desktop app identify a sign without running training again.",
  phishing:
    "The Maryland team trained a model to spot phishing using both email text and brand logos.",
  "terrapin-events":
    "Fifty students want one seat. See how Akash’s registration service keeps the queue in order.",
  healthcare:
    "Compare how the team stored appointments, clinical notes and links between records.",
  poetry:
    "Akash added charts that show who contributes to discussions on Poetry’s GitHub issues.",
  snaptask:
    "AI suggests a plan from a screenshot. A separate tool formats the calendar entry.",
  kickoff:
    "Akash built the simulator to let fans try different outcomes while keeping official scores intact.",
  tidewell:
    "Akash worked on the transcript parents see and the choices they make about who gets alerts.",
  "delightful-drips":
    "The prototype checks soil moisture to decide when to water. The next reading closes the loop.",
  terp: "Akash’s dashboard shows a course plan. A separate Python service checks degree requirements.",
  biteright:
    "Akash helped build the upload and results screens. Diners can review a list of possible ingredients.",
  "movie-mania":
    "When a customer picks a seat, PHP handles the request and MySQL stores the reservation.",
};
export const stopTitle = (id: string) =>
  project(id)?.name ??
  (id === "recruiter"
    ? "Recruiter view"
    : id === "testimonials"
      ? "Recommendations"
      : (locate(id)?.name ?? id));

const evidence: Record<string, string[]> = {
  "Generative AI": ["omnipitch", "tidewell", "terp", "biteright", "snaptask"],
  "LLM Integration": ["terp", "tidewell", "snaptask"],
  "Load testing": ["kickoff", "terrapin-events"],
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
