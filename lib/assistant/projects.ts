import type { Study } from "../studies";
import { DB_TERMS, usesSkill } from "./corpus";
import { norm, words, type Facet } from "./context";
import { stacks, toolsIn } from "../technology";

export const list = (xs: string[]) =>
  xs.length <= 1 ? xs.join("") : xs.slice(0, -1).join(", ") + " and " + xs[xs.length - 1];

/** Project records use the author's voice. ASV.ai describes the same work in third person. */
export function describe(s: string) {
  return s.replace(/\bI also\b/g, "He also").replace(/\bI\b/g, "Akash")
    .replace(/\bMy\b/g, "Akash’s").replace(/\bmy\b/g, "his")
    .replace(/\bOur team\b/g, "The team").replace(/\bOur\b/g, "The team’s").replace(/\bour team\b/g, "the team").replace(/\bour\b/g, "the team’s")
    .replace(/\bWe\b/g, "The team").replace(/\bwe\b/g, "the team")
    .trim();
}

// A short introduction keeps the technical decisions and the individual
// contribution for their own follow-ups. These describe the same public cases.
const introductions: Record<string, string> = {
  "terrapin-events": "students register for Maryland campus events. When the last seat goes, new requests join a first-in, first-out waitlist.",
  kickoff: "fans can check World Cup scores, try different tournament outcomes and talk through the odds in fan rooms.",
  omnipitch: "fans can pause a football replay, listen to English or Spanish commentary and check the simulated events behind an explanation.",
  tidewell: "new parents can record a voice check-in, review the transcript and decide who can receive an alert.",
  terp: "Maryland engineering students can check course suggestions against the requirements of their graduate program.",
  phishing: "a PyTorch model checks email text and brand imagery together for signs of phishing.",
  healthcare: "one command-line interface lets users work with patient records, clinical notes and relationships across three databases.",
  snaptask: "someone with a screenshot of an event can turn it into a plan, review the details and export a calendar entry.",
  poetry: "the charts show who contributes to Poetry issues and which labels go with longer resolution times.",
  biteright: "diners can check possible ingredients against dietary restrictions using a dish photo. They still need to confirm ingredients themselves.",
  "movie-mania": "moviegoers can browse films, register and reserve seats.",
  "delightful-drips": "a soil moisture sensor guides when an irrigation prototype waters plants.",
  "traffic-signs": "a desktop app uses a trained TensorFlow model to identify a traffic sign in an image.",
};
function description(p: Study) {
  return introductions[p.slug] ? "In " + p.name + " (" + p.role + "), " + introductions[p.slug]
    : p.name + " (" + p.role + "). " + describe(p.desc);
}
const databases = (p: Study) => {
  const stored = toolsIn(p.slug).filter((s) => DB_TERMS.includes(s));
  return stored.length ? stored : p.skills.filter((s) => DB_TERMS.includes(s));
};
const layerRole: Record<string, string> = {
  Frontend: "for the interface",
  Backend: "on the backend",
  "Artificial intelligence": "for the AI features",
  "Machine learning": "for machine learning",
  Data: "for data",
  Hardware: "in the hardware",
  Deployment: "for deployment",
  Testing: "for testing",
};
/** “Next.js for the interface, FastAPI on the backend …” from the shared record. */
export const stackSentence = (p: Study) =>
  p.name + " uses " +
  list(stacks[p.slug].map(({ layer, tools }) => list(tools.map((t) => lower(t.name))) + " " + layerRole[layer])) + ".";
/** “In KickOff26, WebSockets send chat …” from the role shown on the project page. */
export function toolRole(p: Study, name: string) {
  const tool = stacks[p.slug].flatMap((g) => g.tools).find((t) => t.name === name);
  if (!tool) return "";
  const [verb, ...rest] = tool.role.split(" ");
  const plural = /(WebSockets|models|CNNs|issues)$/.test(name);
  const form = plural ? verb.replace(/ies$/, "y").replace(/s$/, "") : verb;
  return ["In " + p.name + ",", lower(name), form.toLowerCase(), ...rest].join(" ");
}
/** Plain concepts read as ordinary words inside a sentence. */
const lower = (name: string) =>
  /^(Language model|Speech recognition|Tool calling|Multimodal model)/.test(name)
    ? (/ model$/.test(name) ? "a " : "") + name.toLowerCase()
    : name;
const sentences = (s: string) => s.split(/(?<=[.!?])\s+/);
const generic = new Set("akash about explain describe project projects would which where there their please could what under these those does other using compare details software application worked system built overview summary team".split(" "));

/** Match focused questions such as consent or simulation against the requested project only. */
function detail(p: Study, question: string) {
  const aliases = new Set(words(p.name + " " + p.slug + " " + p.repo));
  const terms = words(question).map((w) => w.replace(/\.$/, "")).filter((w) => w.length >= 5 && !aliases.has(w) && !generic.has(w));
  if (!terms.length) return "";
  const candidates = [p.decision, ...p.flow.map(([, text]) => text), p.contribution, p.problem];
  // Preserve qualifiers when a result or limitation matches.
  const hits = [...candidates.flatMap(sentences), p.outcome].map((text) => ({
    text, score: terms.filter((t) => norm(text).includes(t.slice(0, Math.max(5, t.length - 3)))).length,
  })).filter((h) => h.score > 0).sort((a, b) => b.score - a.score);
  return describe([...new Set(hits.map((h) => h.text))].slice(0, 2).join(" "));
}

const storageFact = (p: Study) =>
  [p.decision, ...p.flow.map(([, text]) => text)].flatMap(sentences)
    .some((s) => /\b(stores?|holds|handles documents|supports graph queries)\b/i.test(s));
/** “Multimodal phishing detection was a UMD team project.” */
export const ownership = (p: Study) => {
  const [kind, note] = p.role.split(" · ");
  return p.name + " was a " + kind.replace(/^(Solo|Team|Pair)/, (word) => word.toLowerCase()) +
    (note ? " (" + note.toLowerCase() + ")" : "") + ". ";
};

export function projectFacet(p: Study, f: Facet[], question: string): string {
  const parts: string[] = [];
  const q = norm(question);
  const dbs = databases(p);
  if (p.slug === "terrapin-events" && !f.includes("results") &&
      /\b(race|50|concurren(?:t|cy)|how many|overbook\w*|stress test\w*|tested|testing|tests?)\b/.test(q)) {
    if (!f.length) return p.outcome;
    parts.push(p.outcome);
  }
  if(p.privateRepo && /\b(?:code behind|access to the code|can i see the code)\b/.test(q)) return "The team’s repository is private. "+describe(p.decision);
  if (f.includes("database")) {
    const storage = [p.decision, ...p.flow.map(([, text]) => text)].flatMap(sentences)
      .find((s) => /\b(stores?|holds|handles documents|supports graph queries)\b/i.test(s));
    parts.push(dbs.length === 1 && !storageFact(p) ? toolRole(p, dbs[0]) || p.name + " uses " + dbs[0] + "."
      : dbs.length ? p.name + " uses " + list(dbs) + "." + (storage && !f.includes("why") && !f.includes("architecture") ? " " + describe(storage) : "")
      : "The project notes for " + p.name + " don’t name a database.");
  }
  if (f.includes("stack") && !f.includes("database")) parts.push(stackSentence(p));
  if (f.includes("problem") || f.includes("why")) parts.push(describe(p.problem));
  if (f.includes("architecture") || f.includes("why")) {
    const detailed = /\b(walk me through|step by step|in detail|deep dive|break down|each step)\b/.test(q);
    const specific = detail(p, question);
    parts.push(specific && !detailed && !f.includes("why") && !/\b(architecture|design|flow|pipeline)\b/.test(q)
      ? specific : describe(p.decision));
    if (detailed) parts.push(p.flow.map(([step, text]) => "• " + step + " — " + describe(text)).join("\n"));
  }
  if (f.includes("contribution")) parts.push(ownership(p) + describe(p.contribution));
  if (f.includes("results")) parts.push(describe(p.outcome));
  if (f.includes("usage")) parts.push(description(p));
  if (f.includes("demo")) {
    const source = /\b(repo|repository|github|source|codebase|report)\b/.test(q);
    const demo = /\b(demo|live|try)\b/.test(q);
    if (source || !demo) parts.push(p.privateRepo ? "The team’s repository is private. I can walk you through the architecture or the recorded concurrency test." : p.name + " on GitHub — " + p.url);
    if (demo || !source) parts.push(p.demo ? "Live demo — " + p.demo : "I don’t have a verified demo link for " + p.name + ".");
  }
  if (f.includes("when")) parts.push(p.name + " is from " + p.year + " (" + p.role.toLowerCase() + ").");
  // “How does it stop X?” asks for the mechanism, not the problem again.
  if (!parts.length && /\bhow\b.*\b(stop|prevent|avoid|handle|guard|protect)\w*\b/.test(q))
    return p.name + " (" + p.role + ")\n" + describe(p.decision);
  if (!parts.length) {
    const extra = detail(p, question);
    if (extra) return p.name + " (" + p.role + ")\n" + extra;
    parts.push(description(p));
  }
  return [...new Set(parts)].join("\n\n");
}

export function compareProjects(a: Study, b: Study, f: Facet[]) {
  const shared = a.skills.filter((s) => b.skills.includes(s));
  const points = f.filter((x) => x !== "problem" && x !== "usage");
  if (!points.length && [a.slug, b.slug].includes("omnipitch") && [a.slug, b.slug].includes("kickoff")) {
    const football = {
      omnipitch: "OmniPitch (Team project) looks back at a play. The replay clock keeps commentary tied to simulated match events so viewers can check the explanation.",
      kickoff: "KickOff26 (Solo project) looks ahead. It uses Elo ratings and Monte Carlo trials to show possible paths through the World Cup bracket.",
    };
    return a.slug === "omnipitch" ? football.omnipitch + "\n\n" + football.kickoff : football.kickoff + "\n\n" + football.omnipitch;
  }
  const line = (p: Study) => {
    if (points.length) {
      const body = projectFacet(p, points, "");
      return body.includes(p.name) ? body : p.name + " (" + p.role + ")\n" + body;
    }
    const dbs = databases(p);
    return description(p) + (dbs.length ? " It uses " + list(dbs) + "." : "");
  };
  return [line(a), line(b), ...(!points.length && shared.length ? ["Shared technologies include " + list(shared) + "."] : [])].join("\n\n");
}

// Editorial order reflects direct evidence of the requested work in the case studies.
// Deliberately omit projects with no evidence for a criterion.
const criteria: [RegExp, string, string[]][] = [
  [/\b(concurrency|transactions?|waitlist|locking|concurrent)\b/, "concurrency", ["terrapin-events"]],
  [/\b(system[s]? design|software architecture)\b/, "system design", ["kickoff", "terrapin-events", "healthcare", "omnipitch", "tidewell", "terp"]],
  [/\b(back[- ]?end|server|apis?|systems engineering|distributed)\b/, "backend engineering", ["kickoff", "terrapin-events", "healthcare", "terp", "tidewell", "movie-mania", "biteright"]],
  [/\b(database|databases|data (?:engineering|modeling|systems|projects?)|storage|sql)\b/, "database design", ["healthcare", "terrapin-events", "kickoff", "movie-mania"]],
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
  if (!topic.order.length) return ps.filter((p) => usesSkill(p, topic.label));
  return ps.filter((p) => topic.order.includes(p.slug)).sort((a, b) => topic.order.indexOf(a.slug) - topic.order.indexOf(b.slug));
}

export function recommendation(p: Study, label: string, other?: Study) {
  const evidence = label === "cloud delivery" || label === "interface work" || label === "end-to-end ownership"
    ? describe(p.contribution) : describe(p.decision);
  const ownership = p.role.toLowerCase();
  const alternative = other ? "\n\n" + (other.slug === "omnipitch"
    ? "OmniPitch shows a different skill. His work there centered on replay controls and commentary timing."
    : other.name + " (" + other.role.toLowerCase() + ")\n" + describe(other.contribution)) : "";
  const lead = "For " + label + ", start with " + p.name + " (" + ownership + "). ";
  if (p.slug === "kickoff" && /backend|real-time/.test(label))
    return lead + "Akash designed and load-tested the REST APIs. FastAPI reads tournament data from PostgreSQL, and a shared WebSocket gateway handles chat and match updates. His resume reports an average under 300 ms across 1,000+ requests with 100+ concurrent users in a load test." + alternative;
  if (p.slug === "omnipitch" && label === "AI engineering")
    return lead + "Viewers can trace commentary to the simulated events behind it. " + describe(p.contribution) + alternative;
  return lead + evidence + alternative;
}
