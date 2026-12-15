import {
  personal,
  experiences,
  education,
  skillsNetworkGroups,
} from "@/lib/data";
import { studies } from "@/lib/studies";
import { certificationSummariesForProfile } from "@/lib/certifications";

import { matchesSkill } from "@/lib/world";
export type GuideReply = {
  text: string;
  id: string;
  projects?: string[];
  resume?: boolean;
};
export function answer(input: string): GuideReply | null {
  const q = input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  const job = experiences[0];
  if (/resume|\bcv\b/.test(q))
    return {
      text: "Download the résumé for Akash’s experience, education and selected projects.",
      id: "about",
      resume: true,
    };
  const p = studies.find(
    (s) =>
      q.includes(s.name.toLowerCase()) ||
      q.includes(s.slug.replaceAll("-", " ")),
  );
  if (p)
    return {
      id: "projects",
      text:
        p.role +
        ". " +
        (/impact|result|metric|test/.test(q)
          ? p.outcome
          : /role|contribut/.test(q)
            ? p.contribution
            : p.desc),
      projects: [p.slug],
    };
  if (
    /looking for work|available|availability|opportunit|hiring|hire|contact|email|reach|new grad|phone/.test(
      q,
    )
  )
    return {
      id: "contact",
      text:
        personal.status +
        " His M.S. is expected in May 2027. You can reach him at " +
        personal.email +
        ".",
    };
  if (/certif|credential|ccna/.test(q))
    return {
      id: "certifications",
      text: "Akash earned " + certificationSummariesForProfile() + ".",
    };
  if (/honor|award|hackathon|achievement/.test(q))
    return { id: "honors", text: education[1].points.join(". ") };
  if (
    /academic|college|umd|education|degree|study|gpa|university|graduate/.test(
      q,
    )
  )
    return {
      id: "education",
      text: education
        .map((e) => [e.role, e.company, e.period, e.points[0]].join(" · "))
        .join("\n\n"),
    };
  if (/s&p|s and p|s p global/.test(q))
    return { id: "experience", text: experiences[2].points.join(" ") };
  if (/cisco/.test(q))
    return {
      id: "experience",
      text: (/intern/.test(q) ? experiences[1] : job).points.join(" "),
    };
  if (/who is|tell me about akash|introduce/.test(q))
    return {
      id: "about",
      text:
        personal.name +
        " is a software engineer and a University of Maryland M.S. candidate. At Cisco, he worked on network reliability, Python automation and generative AI for analyzing logs. " +
        personal.status,
    };
  if (/cloud|aws|azure/.test(q))
    return {
      id: "experience",
      text:
        experiences[2].points[0] +
        " OmniPitch uses Azure AI Foundry and Microsoft Fabric.",
      projects: ["omnipitch"],
    };
  if (/backend|back.end|systems engineering/.test(q))
    return {
      id: "projects",
      text: "Explore live updates in KickOff26, three database models in the healthcare platform and FastAPI services in TerpPlanner.",
      projects: ["kickoff", "healthcare", "terp"],
    };
  if (/python|fastapi|typescript|pytorch|docker|neo4j|mongodb/.test(q)) {
    const term = q.match(
      /python|fastapi|typescript|pytorch|docker|neo4j|mongodb/,
    )![0];
    const fullName =
      studies.flatMap((p) => p.skills).find((s) => s.toLowerCase() === term) ??
      term;
    const matches = studies.filter((p) => matchesSkill(p, fullName));
    return {
      id: "projects",
      text: "These case studies cover " + fullName + ".",
      projects: matches.map((p) => p.slug),
    };
  }
  if (
    /\bai\b|artificial intelligence|machine learning|automation|generative|\bllm/.test(
      q,
    )
  )
    return {
      id: "automation",
      text: "At Cisco, Akash built a generative AI tool for log analysis. His project work covers bilingual commentary, voice check-ins and multimodal classification.",
      projects: ["omnipitch", "tidewell", "phishing"],
    };
  if (
    /most technically|strongest work|impressive|project experience|projects?|portfolio|repositories|github/.test(
      q,
    )
  )
    return {
      id: "projects",
      text: "Akash built KickOff26 as a solo project. His recent team work includes a voice check-in flow in TideWell and bilingual football replays in OmniPitch.",
      projects: studies.filter((p) => p.featured).map((p) => p.slug),
    };
  if (/skill|technolog|tech stack|languages|tools/.test(q))
    return {
      id: "skills",
      text:
        "Python and TypeScript connect much of his work, from FastAPI services to Next.js dashboards. His database work spans " +
        skillsNetworkGroups.find((g) => g.id === "data")!.items.join(", ") +
        ".",
      projects: ["kickoff", "healthcare"],
    };
  if (/experience|career|background|work history|professional/.test(q))
    return {
      id: "experience",
      text: experiences
        .map(
          (e) =>
            e.company + " · " + e.role + " · " + e.period + "\n" + e.points[0],
        )
        .join("\n\n"),
    };
  return null;
}
