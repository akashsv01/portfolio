export { studies as githubProjects, studies as projects } from "./studies";
export { skillsNetworkGroups, skillCategories } from "./skills";

export const personal = {
  name: "Akash S Vora",
  title: "Software Engineer",
  tagline: "Building thoughtful software for a complex world.",
  intro: "Building thoughtful software for a complex world.",
  subTagline:
    "M.S. Software Engineering at the University of Maryland · May 2027 expected",
  status:
    "Looking for full-time software and AI engineering roles starting in 2027.",
  email: "akashvora301@gmail.com",
  phone: "+1 (240) 927-9928",
  linkedin: "https://linkedin.com/in/akash-s-vora/",
  github: "https://github.com/akashsv01",
  location: "College Park, MD",
  resumePath: "/resume.pdf",
};

/** The About page, in the author's voice. ASV.ai reads the same record. */
export const story = [
  {
    id: "background",
    title: "A little about me",
    body: [
      "I found my way into software in Hyderabad, where I studied computer science. Early on I saw how much time a small, well-made tool can give back to people. That idea still shapes what I choose to build.",
      "I then spent two years as an engineer, helping keep systems running that people relied on every day. It taught me to stay calm when something breaks and to find the real cause before reaching for a fix. Now I’m in Maryland, finishing my master’s and still learning.",
    ],
  },
  {
    id: "work",
    title: "What I work on",
    body: [
      "I like problems where there’s plenty of information and not much clarity. My favorite kind of work turns something messy into something a person can understand and act on.",
      "These days that often involves AI. I care about making it useful, but also easy to check, so people can see where an answer came from and make up their own minds.",
    ],
  },
  {
    id: "approach",
    title: "My engineering approach",
    body: [
      "I start with the person who’ll use the result. What do they need to decide, and what would make them trust it? That usually tells me what to build first and what to leave out.",
      "Then I try to break my own work before anyone else can. I’d rather find the weak spot early, fix it, and hand over something people can depend on.",
    ],
  },
  {
    id: "next",
    title: "Where I’m headed",
    body: [
      "I’ll finish my master’s in software engineering in May 2027. After that I’m looking for a full-time role in software or AI engineering, on a team that cares about whether its software holds up when people depend on it.",
    ],
  },
];
export const aboutParagraphs = story.flatMap((part) => part.body);
export const experiences = [
  {
    id: "cisco-fte",
    kind: "fulltime",
    role: "Technical Consulting Engineer (Software & Automation)",
    company: "Cisco",
    location: "Bengaluru, India",
    tools: ["Python", "Generative AI", "Cisco IOS XR"],
    period: "Aug 2023 – Jul 2025",
    points: [
      "Built Python automation and a generative AI troubleshooting system for log analysis. Average issue resolution time fell by 28%.",
      "Helped 25+ engineers adopt automation as the team’s Automation Ambassador, saving an estimated 10+ team hours per week and improving first-call closure.",
      "Owned configuration and reliability for production Cisco IOS XR networks serving 10,000+ users. Resolved 95% of incidents within SLA.",
    ],
  },
  {
    id: "cisco-intern",
    kind: "internship",
    role: "Technical Undergraduate Intern",
    company: "Cisco",
    location: "Bengaluru, India",
    tools: ["Angular", "Django", "Python"],
    period: "Jan – Jun 2023",
    points: [
      "Built an Angular and Django resource management system that matched work to engineers’ skills and availability. Task allocation efficiency improved by 35%.",
      "Earned CCNA and Cisco DevNet certifications and applied that knowledge to 50+ production support workflows.",
    ],
  },
  {
    id: "sp",
    kind: "internship",
    role: "Software Engineer Intern",
    company: "S&P Global",
    location: "Hyderabad, India",
    tools: ["Python", "AWS Lambda", "Angular"],
    period: "May – Aug 2022",
    points: [
      "Connected Python APIs to AWS Lambda to automate data processing, cutting manual processing time by 67%.",
      "Built a real-time Angular dashboard that gave stakeholders access to insights three times faster.",
    ],
  },
];
export const education = [
  {
    id: "masters",
    kind: "education",
    role: "M.S. in Software Engineering",
    company: "University of Maryland, College Park",
    location: "College Park, MD",
    period: "Aug 2025 – May 2027 (expected)",
    points: [
      "GPA 3.88/4.0",
      "Graduate Course Assistant for INST346, Technologies, Infrastructure and Architecture (Aug 2026 – Present).",
    ],
  },
  {
    id: "bachelors",
    kind: "education",
    role: "B.E. in Computer Science Engineering",
    company: "Vasavi College of Engineering, Osmania University",
    location: "Hyderabad, India",
    period: "Aug 2019 – Jun 2023",
    points: [
      "GPA 9.78/10 · Gold Medalist",
      "Smart India Hackathon 2022 finalist and recipient of the Department of Computer Science and Engineering’s Young Leader Award.",
    ],
  },
];
/** Dates confirmed by the owner on 23 December 2026. The resume PDF does not list them. */
export const teaching = {
  id: "teaching",
  role: "Graduate Course Assistant",
  company: "University of Maryland",
  location: "College Park, MD",
  period: "Aug 2026 – Present",
  course: "INST346, Technologies, Infrastructure and Architecture",
};
export const careerTimeline = [education[0], ...experiences, education[1]];
export const ciscoCombinedTenureSummary = experiences
  .filter((e) => e.company === "Cisco")
  .map((e) => e.role + " · " + e.period)
  .join("\n");
/** Desktop top row (before “More” ▾). */
export const navPrimaryDesktop = [
  "about",
  "experience",
  "projects",
  "skills",
] as const;

/** Desktop “More” dropdown — same order as mobile list after Skills. */
export const navMoreDropdown = [
  "certifications",
  "testimonials",
  "honors",
  "contact",
] as const;

/** Full page section order (scroll spy, mobile hamburger). */
export const navSections = [...navPrimaryDesktop, ...navMoreDropdown] as const;
export type NavSection = (typeof navSections)[number];
