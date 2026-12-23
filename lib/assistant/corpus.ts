/**
 * Structured, verified knowledge for ASV.ai. Built only from repository data
 * (resume-backed lib/data.ts, curated project records, credentials, honors).
 * Nothing here is fetched from the network.
 */
import { personal, experiences, education, aboutParagraphs } from "../data";
import { studies, type Study } from "../studies";
import { skillsNetworkGroups } from "../skills";
import { certifications } from "../certifications";
import { buildings } from "../world";
import { matchesSkill } from "../skillMatch";
import { honors } from "../honors";
import { toolsIn } from "../technology";
import { testimonials } from "../../public/data/testimonials.json";

export type EntityType = "person" | "role" | "edu" | "project" | "skill" | "cert" | "honor" | "rec";
export type Entity = {
  id: string;
  type: EntityType;
  name: string;
  aliases: string[];
  /** world destination this entity lives at */
  destination: string;
};
export type Doc = { id: string; entity: string; title: string; text: string; keywords?: string };

const lc = (s: string) => s.toLowerCase();
export const vendor = /\b(?:claude|gemini|groq|openai|chatgpt|anthropic|llama|mistral|deepseek|gpt-?\d*)\b/i;
const publicSkills = (skills: string[]) => skills.filter((s) => !vendor.test(s) && s !== "Cursor");
export { studies };
const projectAliases: Record<string, string[]> = {
  "terrapin-events": ["terrapin events","terrapin","campus events","event pavilion","event registration","team terpstudio"],
  kickoff: ["kickoff", "kick off", "kick off 26", "kick-off26", "kickoff 26", "world cup app", "stadium"],
  tidewell: ["tide well", "tidewell", "marine station", "voice check-in"],
  omnipitch: ["omni pitch", "omni-pitch", "omnipitch", "broadcast studio", "football replay"],
  terp: ["terp planner", "terpplanner", "terp", "course planner", "planning office"],
  phishing: ["phishing", "phishing detection", "security lab", "multimodal phishing"],
  healthcare: ["healthcare", "health care", "polyglot", "hospital", "healthcare platform"],
  snaptask: ["snap task", "snaptask", "screenshot app", "capture studio"],
  poetry: ["poetry", "poetry analytics", "issue analytics"],
  biteright: ["bite right", "biteright", "restaurant", "food app"],
  "movie-mania": ["movie mania", "moviemania", "cinema", "movie booking"],
  "delightful-drips": ["delightful drips", "greenhouse", "irrigation", "drips"],
  "traffic-signs": ["traffic-sign", "traffic sign", "traffic signs", "sign classifier", "traffic lab"],
};
/** Plain-language topic words implied by each project's verified description. */
const topics: Record<string, string> = {
  "terrapin-events": "events campus registration waitlist database concurrency locks django",
  kickoff: "football soccer sports world cup tournament real-time live scores",
  omnipitch: "football soccer sports replay commentary bilingual",
  tidewell: "voice speech parents health transcript notifications",
  terp: "university courses students planning education",
  phishing: "security email fraud machine learning vision multimodal detection",
  healthcare: "medical patients clinical records databases",
  snaptask: "screenshot vision productivity calendar",
  poetry: "open source github issues analytics data",
  biteright: "food nutrition diet vision",
  "movie-mania": "cinema movies booking web",
  "delightful-drips": "iot sensors plants irrigation hardware",
  "traffic-signs": "computer vision deep learning image classification",
};
export const DB_TERMS = ["PostgreSQL", "Neon PostgreSQL", "MongoDB", "Neo4j", "Redis", "MySQL", "SQL", "SQLite", "Firestore", "Supabase"];
export const CLOUD_TERMS = ["AWS", "AWS Lambda", "Azure", "Azure AI Foundry", "Microsoft Fabric", "Vercel", "DigitalOcean", "Render", "Docker", "Kubernetes", "GCP"];
export const BACKEND_TERMS = ["FastAPI", "Django", "Flask", "Spring Boot", "Node.js", "REST APIs", "WebSockets", "PostgreSQL", "Neon PostgreSQL", "MongoDB", "Neo4j", "PHP"];
const skillAliases: Record<string, string[]> = {
  PostgreSQL: ["postgres", "postgresql", "psql"],
  JavaScript: ["javascript", "js"],
  TypeScript: ["typescript", "ts"],
  Python: ["python", "py"],
  "Next.js": ["next.js", "nextjs", "next js"],
  "Node.js": ["node.js", "nodejs", "node"],
  "Generative AI": ["generative ai", "genai", "gen ai"],
  "LLM Integration": ["llm", "llms", "large language model", "large language models"],
  "RAG Pipelines": ["rag", "retrieval augmented", "retrieval-augmented"],
  AWS: ["aws", "amazon web services", "lambda"],
  Azure: ["azure"],
  "Routing & switching": ["routing and switching"],
  "Spring Boot": ["springboot"],
  Go: ["golang"],
  "REST APIs": ["rest api", "restful", "rest"],
  "Scikit-learn": ["sklearn", "scikit learn"],
  Kubernetes: ["k8s"],
  "CI/CD": ["ci cd", "cicd", "continuous integration"],
  WebSockets: ["websocket", "web sockets"],
  MongoDB: ["mongo", "mongo db"],
  "Cisco IOS XR": ["ios xr"],
};
const honorAliases: Record<string, string[]> = {
  sih: ["smart india hackathon", "smart india", "sih"],
  "vce-gold-medal": ["gold medal", "gold medalist"],
  "csi-volunteer": ["student volunteer", "csi volunteer", "computer society of india"],
  "young-leader": ["young leader"],
  "devfest-dc": ["devfest", "dev fest", "devfestdc", "dev-fest", "dc hackathon"],
  "microsoft-pl": ["microsoft premier league", "microsoft pl", "microsoft hackathon", "microsoft's hackathon", "premier league hackathon", "inside the game", "pl hackathon"],
};

export function buildCorpus() {
  const entities: Entity[] = [];
  const docs: Doc[] = [];
  entities.push({
    id: "person",
    type: "person",
    name: personal.name,
    aliases: ["akash", "akash s vora", "akash vora", "him", "his background"],
    destination: "about",
  });
  docs.push({
    id: "doc:person",
    entity: "person",
    title: "Profile",
    text: [personal.name, personal.title, personal.tagline, personal.subTagline, personal.status, personal.location, ...aboutParagraphs].join(" "),
  });
  for (const e of experiences) {
    const id = "role:" + e.id;
    entities.push({
      id,
      type: "role",
      name: e.company + " " + e.role,
      aliases: [lc(e.company), lc(e.role)].concat(e.company === "S&P Global" ? ["s&p", "s & p", "s and p", "sp global", "s&p global", "s and p global", "s&pglobal", "snp global"] : ["csico", "cisoc", "ciso"]),
      destination: "experience",
    });
    docs.push({ id: "doc:" + id, entity: id, title: e.company + " · " + e.role, text: [e.role, e.company, e.location, e.period, ...e.points].join(" ") });
  }
  for (const e of education) {
    const id = "edu:" + e.id;
    entities.push({
      id,
      type: "edu",
      name: e.role + ", " + e.company,
      aliases:
        e.id === "masters"
          ? ["inst346", "course assistant", "umd", "maryland", "university of maryland", "masters", "master's", "m.s.", "ms degree", "graduate school", "grad school"]
          : ["vasavi", "osmania", "bachelor", "bachelors", "bachelor's", "b.e.", "undergrad", "undergraduate"],
      destination: "education",
    });
    docs.push({ id: "doc:" + id, entity: id, title: e.role, text: [e.role, e.company, e.location, e.period, ...e.points].join(" ") });
  }
  for (const p of studies) {
    const id = "project:" + p.slug;
    entities.push({
      id,
      type: "project",
      name: p.name,
      aliases: [...new Set([lc(p.name), lc(p.repo), p.slug, ...buildings.filter((b) => b.slug === p.slug).map((b) => lc(b.site)), ...(projectAliases[p.slug] ?? [])])],
      destination: p.slug,
    });
    docs.push({
      id: "doc:" + id,
      entity: id,
      title: p.name,
      keywords: topics[p.slug],
      text: [p.name, p.domain, p.role, String(p.year), p.desc, p.problem, p.decision, p.contribution, p.outcome, p.skills.join(", "), toolsIn(p.slug).join(", "), p.source ?? "", p.demo ?? "", ...p.flow.map(([a, b]) => a + ": " + b)].join(" "),
    });
  }
  const skillNames = new Set(publicSkills([...skillsNetworkGroups.flatMap((g) => g.items), ...studies.flatMap((p) => [...p.skills, ...toolsIn(p.slug)])]));
  docs.push({ id: "doc:skills", entity: "skills", title: "Technical skills", text: skillsNetworkGroups.map((g) => g.label + " — " + publicSkills(g.items).join(", ")).join(". ") });
  for (const s of skillNames) {
    const id = "skill:" + s;
    const projects = studies.filter((p) => usesSkill(p, s)).map((p) => p.name);
    docs.push({ id: "doc:" + id, entity: id, title: s, text: projects.length ? s + " appears in " + projects.join(", ") + "." : s + " is listed as a skill." });
    entities.push({ id, type: "skill", name: s, aliases: [...new Set([lc(s), ...(skillAliases[s] ?? [])])], destination: "skills" });
  }
  for (const c of certifications) {
    const id = "cert:" + c.id;
    entities.push({
      id,
      type: "cert",
      name: c.name,
      aliases: [lc(c.name), ...c.aliases],
      destination: "certifications",
    });
    docs.push({ id: "doc:" + id, entity: id, title: c.name, text: [c.name, c.issuer, "issued " + c.issued, c.skills.join(", ")].join(" ") });
  }
  for (const h of honors) {
    const id = "honor:" + h.id;
    const aliases = honorAliases[h.id] ?? [];
    // A result such as “Finalist” is not a unique event name.
    const event = ["sih", "devfest-dc", "microsoft-pl"].includes(h.id);
    const title = event || !h.title ? h.organization : h.title;
    entities.push({ id, type: "honor", name: title, aliases: [lc(title), ...aliases], destination: "honors" });
    docs.push({ id: "doc:" + id, entity: id, title, text: [h.title, h.organization, h.dateLine, h.description].join(" ") });
  }
  for (const t of testimonials) {
    const id = "rec:" + t.id;
    entities.push({ id, type: "rec", name: t.name, aliases: [lc(t.name), lc(t.name.split(" ")[0])], destination: "testimonials" });
    docs.push({ id: "doc:" + id, entity: id, title: "Recommendation from " + t.name, text: [t.name, t.title, t.company, t.date, t.relationship, t.text].join(" ") });
  }
  return { entities, docs };
}
export function usesSkill(p: Study, name: string) {
  if (matchesSkill(p, name)) return true;
  if (name === "Docker Compose") return p.outcome.includes("Docker Compose");
  if (["REST APIs", "API design", "API testing"].includes(name)) return p.contribution.includes("load-tested the REST APIs");
  return false;
}
export { testimonials };
export const corpus = buildCorpus();
/** Changes whenever authoritative content changes; part of every cache key. */
export const KNOWLEDGE_VERSION = (() => {
  const s = JSON.stringify(corpus.docs);
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
})();
export const entityById = (id: string) => corpus.entities.find((e) => e.id === id);
export const projectOf = (id: string): Study | undefined =>
  id.startsWith("project:") ? studies.find((p) => p.slug === id.slice(8)) : undefined;
