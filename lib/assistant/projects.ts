import type { Study } from "../studies";
import { matchesSkill } from "../world";
import { DB_TERMS } from "./corpus";
import { norm, words, type Facet } from "./context";

export const list = (xs: string[]) =>
  xs.length <= 1 ? xs.join("") : xs.slice(0, -1).join(", ") + " and " + xs[xs.length - 1];

/** Project records use the author's voice. ASV.ai describes the same work in third person. */
export function describe(s: string) {
  return s.replace(/\bI also\b/g, "He also").replace(/\bI\b/g, "Akash")
    .replace(/\bMy\b/g, "Akash’s").replace(/\bmy\b/g, "his")
    .replace(/\bOur team\b/g, "The team").replace(/\bOur\b/g, "The team’s")
    .trim();
}

const description = (p: Study) => describe(p.desc.replace(/^[^?]+\?\s+/, ""));
const databases = (p: Study) => p.skills.filter((s) => DB_TERMS.includes(s));
const sentences = (s: string) => s.split(/(?<=[.!?])\s+/);
const generic = new Set("akash about explain describe project projects would which where there their please could what under these those does other using compare details".split(" "));

/** Match focused questions such as consent or simulation against the requested project only. */
function detail(p: Study, question: string) {
  const aliases = new Set(words(p.name + " " + p.slug + " " + p.repo));
  const terms = words(question).map((w) => w.replace(/\.$/, "")).filter((w) => w.length >= 5 && !aliases.has(w) && !generic.has(w));
  if (!terms.length) return "";
  const candidates = [p.decision, p.contribution, p.problem, ...p.flow.map(([, text]) => text)];
  // Preserve qualifiers when a result or limitation matches.
  const hits = [...candidates.flatMap(sentences), p.outcome].map((text) => ({
    text, score: terms.filter((t) => norm(text).includes(t.slice(0, Math.max(5, t.length - 3)))).length,
  })).filter((h) => h.score > 0).sort((a, b) => b.score - a.score);
  return describe([...new Set(hits.map((h) => h.text))].slice(0, 2).join(" "));
}

export function projectFacet(p: Study, f: Facet[], question: string): string {
  const parts: string[] = [];
  const dbs = databases(p);
  if (f.includes("database")) {
    const storage = [p.decision, ...p.flow.map(([, text]) => text)].flatMap(sentences)
      .find((s) => /\b(stores?|holds|handles documents|supports graph queries)\b/i.test(s));
    parts.push(dbs.length ? p.name + " uses " + list(dbs) + "." + (storage ? " " + storage : "")
      : "The verified notes for " + p.name + " don’t name a database.");
  }
  if (f.includes("stack")) parts.push(p.name + " uses " + list(p.skills) + ".");
  if (f.includes("why")) parts.push(describe(p.problem));
  if (f.includes("architecture") || f.includes("why")) {
    parts.push(describe(p.decision));
    if (f.includes("architecture") && !f.includes("why")) parts.push(p.flow.map(([step, text]) => "• " + step + " — " + describe(text)).join("\n"));
  }
  if (f.includes("contribution")) parts.push(p.role + ". " + describe(p.contribution));
  if (f.includes("results")) parts.push(describe(p.outcome));
  if (f.includes("demo")) parts.push("Repository — " + p.url + (p.demo ? "\nLive demo — " + p.demo : "\nThere is no verified live demo for this project."));
  if (f.includes("when")) parts.push(p.name + " is from " + p.year + " (" + p.role.toLowerCase() + ").");
  if (!parts.length) {
    const extra = detail(p, question);
    if (extra) return p.name + " — " + p.role + ". " + extra;
    parts.push(p.name + " — " + p.role + ", " + p.year + ". " + description(p) + "\n\nThe stack includes " + list(p.skills) + ".");
  }
  return [...new Set(parts)].join("\n\n");
}

export function compareProjects(a: Study, b: Study, f: Facet[]) {
  const shared = a.skills.filter((s) => b.skills.includes(s));
  const points = f.filter((x) => x !== "problem");
  const line = (p: Study) => {
    const body = points.length ? projectFacet(p, points, "") : description(p) + " It uses " + list(p.skills) + ".";
    return "• " + p.name + (points.includes("contribution") ? " — " : " (" + p.role + ") — ") + body.replace(/\n+/g, " ");
  };
  return [line(a), line(b), ...(!points.length && shared.length ? ["• Shared technologies include " + list(shared) + "."] : [])].join("\n");
}

// Editorial order reflects direct evidence of the requested work in the case studies.
// Deliberately omit projects with no evidence for a criterion.
const criteria: [RegExp, string, string[]][] = [
  [/\b(back[- ]?end|server|apis?|systems engineering|distributed)\b/, "backend engineering", ["kickoff", "healthcare", "terp", "tidewell", "movie-mania", "biteright"]],
  [/\b(database|databases|data (?:engineering|modeling|systems|projects?)|storage|sql)\b/, "database design", ["healthcare", "kickoff", "movie-mania"]],
  [/\b(cloud|deployment|deploying|infrastructure|devops)\b/, "cloud delivery", ["terp", "kickoff", "omnipitch"]],
  [/\b(full[- ]?stack|solo|end[- ]to[- ]end|ownership)\b/, "end-to-end ownership", ["kickoff", "terp"]],
  [/\b(front[- ]?end|interaction|ux|interface|ui)\b/, "interface work", ["omnipitch", "tidewell", "terp", "kickoff", "biteright"]],
  [/\b(machine learning|deep learning|computer vision|ml|training|classification)\b/, "machine learning", ["phishing", "traffic-signs"]],
  [/\b(voice|consent|speech)\b/, "voice interfaces", ["tidewell"]],
  [/\b(ai|explainab\w*|evidence|llms?|generative|automation)\b/, "AI engineering", ["omnipitch", "terp", "tidewell", "phishing", "snaptask", "biteright", "traffic-signs", "kickoff"]],
  [/\b(real[- ]time|performance|load|scale|latency|websockets?)\b/, "real-time systems", ["kickoff"]],
];

export function criterion(q: string, skill?: string): { label: string; order: string[] } | undefined {
  const match = criteria.find(([pattern]) => pattern.test(q));
  if (match) return { label: match[1], order: match[2] };
  if (skill) return { label: skill, order: [] };
}

export function rankProjects(ps: Study[], topic: NonNullable<ReturnType<typeof criterion>>) {
  if (!topic.order.length) return ps.filter((p) => matchesSkill(p, topic.label));
  return ps.filter((p) => topic.order.includes(p.slug)).sort((a, b) => topic.order.indexOf(a.slug) - topic.order.indexOf(b.slug));
}

export function recommendation(p: Study, label: string, other?: Study) {
  const evidence = label === "cloud delivery" || label === "interface work" || label === "end-to-end ownership"
    ? describe(p.contribution) : describe(p.decision);
  const ownership = p.role.toLowerCase();
  const alternative = other ? "\n\n" + other.name + " (" + other.role.toLowerCase() + ") — " + describe(other.contribution) : "";
  const lead = "For " + label + ", start with " + p.name + " (" + ownership + "). ";
  if (p.slug === "kickoff" && /backend|real-time/.test(label))
    return lead + "Akash designed and load-tested the REST APIs. FastAPI reads tournament data from PostgreSQL, and a separate WebSocket gateway handles chat. His résumé reports an average under 300 ms across 1,000+ requests with 100+ concurrent users in a load test." + alternative;
  if (p.slug === "omnipitch" && label === "AI engineering")
    return lead + "Viewers can trace commentary to the simulated events behind it. " + describe(p.contribution) + alternative;
  return lead + evidence + alternative;
}
