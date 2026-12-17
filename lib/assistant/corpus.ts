/**
 * Structured, verified knowledge for ASV.ai. Built only from repository data
 * (résumé-backed lib/data.ts, curated project records, credentials, honours).
 * Nothing here is fetched from the network.
 */
import { personal, experiences, education, aboutParagraphs } from "../data";
import { studies, type Study } from "../studies";
import { skillsNetworkGroups } from "../skills";
import { certifications } from "../certifications";
import { buildings, matchesSkill } from "../world";
import { honors } from "../honors";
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
const projectAliases: Record<string, string[]> = {
  kickoff: ["kickoff", "kick off", "kick off 26", "kick-off26", "kickoff 26", "world cup app", "stadium"],
  tidewell: ["tide well", "tidewell", "marine station", "voice check-in"],
  omnipitch: ["omni pitch", "omnipitch", "broadcast studio", "football replay"],
  terp: ["terp planner", "terpplanner", "terp", "course planner", "planning office"],
  phishing: ["phishing", "phishing detection", "security lab", "multimodal phishing"],
  healthcare: ["healthcare", "health care", "polyglot", "hospital", "healthcare platform"],
  snaptask: ["snap task", "snaptask", "screenshot app", "capture studio"],
  poetry: ["poetry", "poetry analytics", "issue analytics", "archive"],
  biteright: ["bite right", "biteright", "restaurant", "food app"],
  "movie-mania": ["movie mania", "moviemania", "cinema", "movie booking"],
  "delightful-drips": ["delightful drips", "greenhouse", "irrigation", "drips"],
  "traffic-signs": ["traffic-sign", "traffic sign", "traffic signs", "sign classifier", "traffic lab"],
};
/** Plain-language topic words implied by each project's verified description. */
const topics: Record<string, string> = {
  kickoff: "football soccer sports world cup tournament real-time live scores",
  omnipitch: "football soccer sports replay commentary bilingual",
  tidewell: "voice speech parents health transcript notifications",
  terp: "university courses students planning education",
  phishing: "security email fraud machine learning vision",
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
  "LLM Integration": ["llm", "llms", "large language model"],
  "RAG Pipelines": ["rag", "retrieval augmented"],
  AWS: ["aws", "amazon web services", "lambda"],
  Azure: ["azure"],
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
      aliases: [lc(e.company), lc(e.role)].concat(e.company === "S&P Global" ? ["s&p", "s & p", "s and p", "sp global", "s&p global", "s and p global"] : []),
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
      text: [p.name, p.domain, p.role, String(p.year), p.desc, p.problem, p.decision, p.contribution, p.outcome, p.skills.join(", "), p.url, p.demo ?? "", ...p.flow.map(([a, b]) => a + ": " + b)].join(" "),
    });
  }
  const skillNames = new Set<string>([...skillsNetworkGroups.flatMap((g) => g.items), ...studies.flatMap((p) => p.skills)]);
  docs.push({ id: "doc:skills", entity: "skills", title: "Technical skills", text: skillsNetworkGroups.map((g) => g.label + " — " + g.items.join(", ")).join(". ") });
  for (const s of skillNames) {
    const id = "skill:" + s;
    const projects = studies.filter((p) => matchesSkill(p, s)).map((p) => p.name);
    docs.push({ id: "doc:" + id, entity: id, title: s, text: projects.length ? s + " appears in " + projects.join(", ") + "." : s + " is listed as a skill." });
    entities.push({ id, type: "skill", name: s, aliases: [lc(s), ...(skillAliases[s] ?? [])], destination: "skills" });
  }
  for (const c of certifications) {
    const id = "cert:" + c.id;
    entities.push({
      id,
      type: "cert",
      name: c.name,
      aliases: [lc(c.name), ...(c.id === "ccna" ? ["ccna"] : c.id === "devnet-associate" ? ["devnet"] : ["blue belt"])],
      destination: "certifications",
    });
    docs.push({ id: "doc:" + id, entity: id, title: c.name, text: [c.name, c.issuer, "issued " + c.issued, c.skills.join(", ")].join(" ") });
  }
  for (const h of honors) {
    const id = "honor:" + h.id;
    entities.push({ id, type: "honor", name: h.title, aliases: [lc(h.title), ...(h.id === "sih" ? ["smart india hackathon", "sih"] : h.id === "vce-gold-medal" ? ["gold medal", "gold medalist"] : h.id === "csi-volunteer" ? ["student volunteer", "csi volunteer"] : ["young leader"])], destination: "honors" });
    docs.push({ id: "doc:" + id, entity: id, title: h.title, text: [h.title, h.organization, h.dateLine, h.description].join(" ") });
  }
  for (const t of testimonials) {
    const id = "rec:" + t.id;
    entities.push({ id, type: "rec", name: t.name, aliases: [lc(t.name), lc(t.name.split(" ")[0])], destination: "testimonials" });
    docs.push({ id: "doc:" + id, entity: id, title: "Recommendation from " + t.name, text: [t.name, t.title, t.company, t.date, t.relationship, t.text].join(" ") });
  }
  return { entities, docs };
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
