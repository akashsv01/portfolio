export { studies as githubProjects, studies as projects } from "./studies";
export { skillsNetworkGroups, skillCategories } from "./skills";

export const personal = {
  name: "Akash S Vora",
  title: "Software Engineer",
  tagline: "Software engineer working across web applications, backend systems and AI.",
  intro: "I build software that helps people plan courses, troubleshoot networks and understand live data.",
  subTagline:
    "M.S. Software Engineering at the University of Maryland · May 2027 expected",
  status:
    "Seeking 2027 new graduate software engineering and AI engineering roles.",
  email: "akashvora301@gmail.com",
  phone: "+1 (240) 927-9928",
  linkedin: "https://linkedin.com/in/akash-s-vora/",
  github: "https://github.com/akashsv01",
  location: "College Park, MD",
  resumePath: "/resume.pdf",
};

export const aboutParagraphs = [
  "At Cisco, the first question was often the hardest. Where in thousands of lines of logs should an engineer start?",
  "I built Python scripts and a generative AI tool to help engineers find the relevant evidence. As the team’s Automation Ambassador, I helped 25+ engineers use automation in their own workflows.",
  "That question still shapes my work at the University of Maryland. In OmniPitch, for example, you can follow a line of football commentary back to the match events behind it.",
];
export const experiences = [
  {
    id: "cisco-fte",
    kind: "fulltime",
    role: "Technical Consulting Engineer (Software & Automation)",
    company: "Cisco",
    location: "Bengaluru, India",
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
      "Graduate Course Assistant for INST346, Technologies, Infrastructure and Architecture.",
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
