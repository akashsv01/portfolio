import { studies } from "./studies";
import { brand, lab } from "./brand";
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
    name: lab,
    site: "Observatory Point",
    x: 550,
    y: 136,
    label: [542, 99],
    area: "446,175 460,119 505,102 518,68 601,65 609,117 639,128 643,183 575,200 457,185",
  },
];
/** Reading order for the header, the menu and previous or next links. */
export const atlasOrder = [
  "about",
  "experience",
  "projects",
  "automation",
  "skills",
  "education",
  "honors",
  "contact",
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
/** The project directory groups work by engineering domain. */
export const domains: [name: string, slugs: string[]][] = [
  ["AI applications", ["omnipitch", "tidewell", "terp", "snaptask", "biteright"]],
  ["Machine learning", ["phishing", "traffic-signs"]],
  ["Backend and real-time systems", ["kickoff", "terrapin-events"]],
  ["Data systems", ["healthcare", "poetry"]],
  ["Web and embedded systems", ["movie-mania", "delightful-drips"]],
];
export const building = (slug: string) =>
  buildings.find((b) => b.slug === slug)!;
export const tours = [
  {
    id: "explore",
    name: "Explore " + brand,
    description:
      "The full journey. Meet Akash, follow his path from Hyderabad to Maryland and walk through Project City.",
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
    name: "Intelligence & Automation",
    description:
      "How do you make AI useful enough to rely on? Start in the Intelligence Lab, then see three different answers.",
    steps: ["automation", "omnipitch", "traffic-signs", "phishing"],
  },
  {
    id: "backend",
    name: "Backend & Data Systems",
    description:
      "Fair queues, the right database and data you can question. This one is for people who like what happens behind the screen.",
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
      "Short on time? See Akash’s profile, hear from three colleagues and get in touch.",
    steps: ["recruiter", "testimonials", "contact"],
  },
  {
    id: "software",
    name: "Software Engineering",
    description:
      "Three very different problems, and the design decision that shaped each one.",
    steps: ["kickoff", "tidewell", "delightful-drips"],
  },
  {
    id: "full-stack",
    name: "Full-Stack Development",
    description:
      "Follow three web apps from the first tap to the stored record.",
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
/**
 * What the guide says at each stop: why the place matters and what it shows.
 * The dialogue already names the place and the next stop.
 */
export const directions: Record<string, string> = {
  about:
    "This is where you meet Akash. He studied in Hyderabad, kept networks running at Cisco and is now finishing his master’s at Maryland.",
  experience:
    "Each tower is a job. Akash started by automating data work at S&P Global, then went from intern to engineer at Cisco. His colleagues’ recommendations are here too.",
  projects:
    "Every building here is something Akash built, alone or with a team. Step into any that catch your eye. I’ll keep our place on the tour.",
  skills:
    "A list of tools doesn’t say much by itself, so each group here comes with a place Akash used it. Follow a link if you want to see the work.",
  education:
    "Two campuses, about 13,000 kilometers apart. Akash earned a gold medal in Hyderabad and expects to finish his master’s in May 2027.",
  honors:
    "Certifications come first, then academic awards and hackathons. Two of those hackathon projects have their own buildings in the city.",
  contact:
    "That’s the whole island. If you’re hiring for 2027, or just want to talk about something you saw, Akash would be glad to hear from you.",
  recruiter:
    "Everything a recruiter usually needs is on this page: experience, projects, education and a resume to download. The section links at the top save scrolling.",
  testimonials:
    "These are three people who worked with Akash at Cisco. One of them managed him directly. The words are theirs, unedited.",
  automation:
    "The question behind this lab is simple. How can AI make hard information easier to use? It starts with a haystack Akash knows well: network logs.",
  omnipitch:
    "AI commentary sounds sure of itself. OmniPitch lets you check it by opening the events behind each line. Akash worked on the replay and its timing.",
  "traffic-signs":
    "This is an early one. Akash and a classmate trained a network on road signs, then built a small desktop app so anyone could try it with a photo.",
  phishing:
    "A fake email can say the right words and show the right logo. This team model reads both. Akash led the work of bringing the parts together.",
  "terrapin-events":
    "Fifty students, one seat. Akash built the registration service that decides who gets it and who’s next. You can try the queue yourself below.",
  healthcare:
    "Why use three databases? Appointments, doctors’ notes and drug interactions are shaped differently. Akash built the interface that joins them.",
  poetry:
    "Here the data is a real open source project’s history. Akash’s charts show who takes part and how long different issues stay open.",
  snaptask:
    "We finish with a small reliability lesson. AI reads the screenshot, but ordinary code decides the urgency and writes the calendar file.",
  kickoff:
    "Akash built this one alone. Change one result and the whole bracket shifts. Predictions stay separate from official scores, and that decision shaped the design.",
  tidewell:
    "The hard part here was trust. A new parent sees exactly what the app heard and chooses who gets an alert before anything is sent.",
  "delightful-drips":
    "The last stop leaves the browser. A sensor in the pot decides when a plant gets water, so the next reading tells you whether it worked.",
  terp: "A student asks about next semester. The dashboard sends that to a Python service, which checks degree rules before the AI suggests a course.",
  biteright:
    "Here a photo makes the same trip. Akash worked on the upload and results screens, where a guess about a dish becomes questions for the kitchen.",
  "movie-mania":
    "This is where it started, in 2021. Pick a seat, and PHP and MySQL turn it into a booking. It’s the same journey with far fewer layers.",
};
export const stopTitle = (id: string) =>
  project(id)?.name ??
  (id === "recruiter"
    ? "Recruiter view"
    : id === "testimonials"
      ? "Recommendations"
      : (locate(id)?.name ?? id));
