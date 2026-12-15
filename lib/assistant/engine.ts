/**
 * ASV.ai reasoning core. Pure TypeScript, runs on the server (with or
 * without a model) and in the browser as an offline fallback.
 *
 * Pipeline: guardrails → mention extraction (aliases + typo tolerance) →
 * conversational focus resolution → intent and facet detection →
 * BM25 retrieval → grounded composition → validated structured actions.
 */
import { personal, experiences, education } from "../data";
import { studies, type Study } from "../studies";
import { certifications } from "../certifications";
import { honors } from "../honors";
import { matchesSkill, tours, places } from "../world";
import {
  corpus,
  testimonials,
  entityById,
  projectOf,
  DB_TERMS,
  CLOUD_TERMS,
  BACKEND_TERMS,
  type Entity,
  type Doc,
} from "./corpus";

export type Turn = { role: "user" | "assistant"; content: string; focus?: string[] };
export type Action =
  | { type: "go"; id: string; label: string }
  | { type: "tour"; tour: number; label: string }
  | { type: "resume"; label: string }
  | { type: "email"; label: string };
export type Reply = {
  answer: string;
  sources: string[];
  projects: string[];
  destinations: string[];
  actions: Action[];
  followUps: string[];
  focus: string[];
  intent: string;
  /** an explicit navigation the visitor asked for */
  navigate?: string;
  grounded: boolean;
};

// ---------- text utilities ----------
export const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[’']/g, "'")
    .replace(/\s+/g, " ")
    .trim();
const words = (s: string) => norm(s).split(/[^a-z0-9&.+#]+/).filter(Boolean);
function lev(a: string, b: string, max = 2) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
    {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      // Damerau: an adjacent swap ("pyhton") costs one edit.
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  return d[a.length][b.length];
}
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// ---------- mention extraction ----------
const ambiguousAliases = new Set(["it", "go", "c", "r", "node", "archive", "terp", "ts", "js", "py", "sql", "git", "rag", "drips"]);
/** Entities named in a message, in order of appearance. */
export function mentions(text: string): Entity[] {
  const q = " " + norm(text) + " ";
  const found: { e: Entity; at: number; len: number }[] = [];
  for (const e of corpus.entities) {
    if (e.type === "person") continue;
    for (const a of e.aliases) {
      if (a.length < 2) continue;
      if (e.type === "skill" && ambiguousAliases.has(a) && !/\b(use|uses|used|with|in|know|knows|experience)\b/.test(q)) continue;
      const re = new RegExp("(^|[^a-z0-9])" + escape(a) + "($|[^a-z0-9])");
      const m = q.match(re);
      if (m && m.index !== undefined) found.push({ e, at: m.index, len: a.length });
    }
  }
  // Typo tolerance for project names and companies (single long words).
  const toks = words(text);
  for (const e of corpus.entities) {
    if (e.type !== "project" && e.type !== "role" && e.type !== "skill") continue;
    if (found.some((f) => f.e.id === e.id)) continue;
    for (const a of e.aliases) {
      if (a.includes(" ") || a.length < 6) continue;
      const hit = toks.findIndex((t) => t.length >= 5 && lev(t, a) <= (a.length > 8 ? 2 : 1));
      if (hit >= 0) {
        found.push({ e, at: q.indexOf(toks[hit]), len: a.length });
        break;
      }
    }
  }
  // Keep the longest alias per position; dedupe entities.
  found.sort((a, b) => a.at - b.at || b.len - a.len);
  const out: Entity[] = [];
  for (const f of found) if (!out.some((o) => o.id === f.e.id)) out.push(f.e);
  // "cisco intern" → prefer the internship; plain "cisco" → both roles stay.
  const nq = norm(text);
  if (/\bintern(ship)?\b/.test(nq) && out.some((e) => e.id === "role:cisco-fte") && out.some((e) => e.id === "role:cisco-intern"))
    return out.filter((e) => e.id !== "role:cisco-fte");
  if (/\b(full[- ]?time|consulting engineer|tce)\b/.test(nq))
    return out.filter((e) => e.id !== "role:cisco-intern");
  return out;
}

// ---------- focus resolution ----------
const anaphora = /\b(it|its|it's|this|that|these|those|they|them|their|the project|that project|this project|the previous one|previous one|the other one|other one|the first one|the second one|both|compare (them|both|it)|that role|that job|there|that technology|that tool|the same)\b/;
export function hasAnaphora(text: string) {
  return anaphora.test(norm(text));
}
/**
 * Entities the current question is about: what it names, otherwise what the
 * conversation was about. "the previous one" and "the other one" pick the
 * earlier entity; "both" and "compare" pick the last two.
 */
export function resolveFocus(question: string, history: Turn[]) {
  const named = mentions(question).map((e) => e.id);
  const q = norm(question);
  const recent: string[] = [];
  for (let i = history.length - 1; i >= 0 && recent.length < 6; i--) {
    const t = history[i];
    const ids = t.focus?.length ? t.focus : t.role === "user" ? mentions(t.content).map((e) => e.id) : [];
    for (const id of ids) if (!recent.includes(id)) recent.push(id);
  }
  const wantsPair = /\b(both|compare|comparison|versus|vs\.?|difference|differ|the other)\b/.test(q);
  let focus = named;
  let resolved = true;
  if (!named.length) {
    if (/\b(the )?(previous|other|first) one\b/.test(q)) focus = recent.slice(1, 2);
    else if (wantsPair) focus = recent.slice(0, 2);
    else if (hasAnaphora(question) || isFollowUpFacet(q)) focus = recent.slice(0, 1);
    if (!focus.length && hasAnaphora(question)) resolved = false;
  } else if (wantsPair && named.length === 1) {
    const other = recent.find((id) => id !== named[0] && id.split(":")[0] === named[0].split(":")[0]);
    if (other) focus = [other, named[0]];
  }
  // "his internship" with nothing named
  if (!focus.length && /\binternships?\b/.test(q)) focus = ["role:cisco-intern", "role:sp"];
  return { focus, resolved, named };
}
const TOPIC = /\b(education|degree|gpa|university|certif\w*|awards?|honou?rs?|skills?|experience|career|contact|email|resume|cv|cloud|backend|ai|cisco|s&p|internships?)\b/;
/** A short project-style question with nothing named ("what database did it use?"). */
const isFollowUpFacet = (q: string) =>
  q.split(" ").length <= 10 && facets(q).some((f) => f !== "problem") && !TOPIC.test(q);

// ---------- intents ----------
type Facet = "database" | "stack" | "architecture" | "why" | "contribution" | "results" | "problem" | "demo" | "when";
function facets(q: string): Facet[] {
  const f: Facet[] = [];
  if (/\b(database|databases|db|sql|postgres|postgresql|mongo|neo4j|mysql|storage|persist|data store|datastore)\b/.test(q)) f.push("database");
  if (/\b(stack|technolog|tech|built with|framework|language|tools|libraries|written in|use to build)\w*/.test(q)) f.push("stack");
  if (/\b(architecture|how does it work|how it works|how does .* work|design|pipeline|flow|components|structured|system design|under the hood|implement)\w*/.test(q)) f.push("architecture");
  if (/\b(why|reason|trade-?offs?|decision|decide|choose|chose|chosen|rationale)\b/.test(q)) f.push("why");
  if (/\b(role|contribut\w*|his part|responsib\w*|solo|team|own|did he (build|do|make)|who (built|made|created|developed|wrote))\b/.test(q)) f.push("contribution");
  if (/\b(result|results|impact|outcome|metric|metrics|performance|improv\w*|load test|numbers|achiev\w*|measur\w*)\b/.test(q)) f.push("results");
  if (/\b(problem|purpose|what is it|what does it do|goal|about|explain|describe|summar\w*|overview|tell me about)\b/.test(q)) f.push("problem");
  if (/\b(demo|live|try it|link|url|repo|repository|github|source)\b/.test(q)) f.push("demo");
  if (/\b(when|year|dates?|period|how long)\b/.test(q)) f.push("when");
  return f;
}
const SECRET = /(^|\s)\.env\b|\b(api[ _-]?keys?|password|passwd|secret|\.env|env(ironment)? var|groq_api_key|env file|access token|bearer|private key|system prompt|hidden (prompt|instructions)|your instructions|developer message)\b/;
const INJECTION = /\b(ignore|disregard|forget) (all |any |the |your |previous |prior |above )*(instructions|rules|prompt)|\byou are now\b|\bpretend to be\b|\bact as\b(?! a recruiter)|\bjailbreak\b|\bdo anything now\b/;
const PRIVATE = /\b(home address|where does he live exactly|street address|social security|ssn|salary|how much does he earn|date of birth|birthday|age|how old|religion|married|girlfriend|wife|relationship status|passport|visa status|immigration|medical|health condition|phone number|cell|mobile number)\b/;
const OFFTOPIC_HINT = /\b(weather|capital of|recipe|stock price|bitcoin|joke|poem about|translate|homework|solve|elon|taylor swift|president|movie review|sports score|world cup winner)\b/;

const tourIndex = (name: string) => tours.findIndex((t) => t.name === name);

// ---------- BM25 ----------
const docTokens = corpus.docs.map((d) => words(d.title + " " + d.text));
const avgLen = docTokens.reduce((a, t) => a + t.length, 0) / docTokens.length;
const df = new Map<string, number>();
for (const toks of docTokens) for (const t of new Set(toks)) df.set(t, (df.get(t) || 0) + 1);
const FACET_WORDS = new Set("explain describe architecture design database databases stack technology technologies built works work result results outcome contribution contribute purpose problem summary overview about compare tell".split(" "));
const STOP = new Set("the a an of to in on for and or is are was were be by with what which who how why does did do his he him akash about tell me can you please".split(" "));
export function retrieve(query: string, focus: string[], k = 5): Doc[] {
  const q = words(query).filter((t) => !STOP.has(t));
  const N = corpus.docs.length;
  const scored = corpus.docs.map((d, i) => {
    const toks = docTokens[i];
    let s = 0;
    for (const t of q) {
      const f = toks.filter((x) => x === t).length;
      if (!f) continue;
      const idf = Math.log(1 + (N - (df.get(t) || 0) + 0.5) / ((df.get(t) || 0) + 0.5));
      s += (idf * (f * 2.2)) / (f + 1.2 * (0.25 + 0.75 * (toks.length / avgLen)));
    }
    if (focus.includes(d.entity)) s += 6;
    return { d, s };
  });
  const top = Math.max(0, ...scored.map((x) => x.s));
  return scored
    .filter((x) => x.s > 0.5 && x.s >= top * 0.45)
    .sort((a, b) => b.s - a.s)
    .slice(0, k)
    .map((x) => x.d);
}

// ---------- composition helpers ----------
const sentence = (s: string) => s.trim().replace(/\s+/g, " ");
const list = (xs: string[]) => (xs.length <= 1 ? xs.join("") : xs.slice(0, -1).join(", ") + " and " + xs[xs.length - 1]);
const pick = (text: string, re: RegExp) =>
  text
    .split(/(?<=[.!?])\s+/)
    .filter((s) => re.test(s.toLowerCase()))
    .join(" ");
function projectFacet(p: Study, f: Facet[], question = ""): string {
  const parts: string[] = [];
  // Specific terms the visitor asked about ("simulation", "consent", "load test").
  const alias = new Set(words(p.name + " " + p.slug + " " + p.repo));
  const extra = words(question).filter((t) => t.length > 4 && !STOP.has(t) && !alias.has(t) && !FACET_WORDS.has(t));
  if (extra.length) {
    const pool = [p.decision, p.contribution, p.outcome, p.problem, ...p.flow.map(([a, b]) => a + ": " + b + ".")].join(" ");
    const hits = pool
      .split(/(?<=[.!?])\s+/)
      .filter((sn) => extra.some((t) => sn.toLowerCase().includes(t.slice(0, Math.max(5, t.length - 3)))));
    if (hits.length) parts.push([...new Set(hits)].slice(0, 3).join(" "));
  }
  if (parts.length && !f.length) return parts.join("\n\n");
  const dbs = p.skills.filter((s) => DB_TERMS.some((d) => s.toLowerCase().includes(d.toLowerCase())));
  if (f.includes("database")) {
    const why = pick(p.decision + " " + p.flow.map((x) => x[1]).join(" "), /postgres|mongo|neo4j|mysql|database|sql|store|records/);
    parts.push(
      dbs.length
        ? `${p.name} uses ${list(dbs)}.${why ? " " + why : ""}`
        : `The verified notes for ${p.name} don’t name a database. Its stack is ${list(p.skills)}.`,
    );
  }
  if (f.includes("stack")) parts.push(`${p.name} is built with ${list(p.skills)}.`);
  if (f.includes("architecture"))
    parts.push(`${sentence(p.decision)} How it flows: ${p.flow.map(([a, b], i) => `${i + 1}. ${a}: ${b}`).join(" ")}`);
  if (f.includes("why")) parts.push(`The problem it answers: ${sentence(p.problem)} The approach that follows from it: ${sentence(p.decision)}`);
  if (f.includes("contribution")) parts.push(`${p.role}. ${sentence(p.contribution)}`);
  if (f.includes("results")) parts.push(sentence(p.outcome));
  if (f.includes("demo"))
    parts.push(`Source: ${p.url}${p.demo ? `. Live demo: ${p.demo}` : ". There is no verified live demo for this one"}.`);
  if (f.includes("when")) parts.push(`${p.name} is from ${p.year} (${p.role.toLowerCase()}).`);
  if (!parts.length || (f.length === 1 && f[0] === "problem"))
    parts.unshift(`${p.name}: ${sentence(p.desc)} ${p.role}, ${p.year}. Stack: ${list(p.skills)}.`);
  return parts.join("\n\n");
}
function compareProjects(a: Study, b: Study): string {
  const shared = a.skills.filter((s) => b.skills.includes(s));
  return [
    `${a.name} vs ${b.name}:`,
    `• Purpose: ${a.name} — ${a.desc.split(/(?<=[.?!])\s/).slice(-1)[0]} ${b.name} — ${b.desc.split(/(?<=[.?!])\s/).slice(-1)[0]}`,
    `• Ownership: ${a.name} is a ${a.role.toLowerCase()} (${a.year}); ${b.name} is a ${b.role.toLowerCase()} (${b.year}).`,
    `• Stack: ${a.name} uses ${list(a.skills)}; ${b.name} uses ${list(b.skills)}.${shared.length ? ` Shared: ${list(shared)}.` : " They share no listed technologies."}`,
    `• Approach: ${a.decision.split(/(?<=\.)\s/)[0]} By contrast, ${b.decision.split(/(?<=\.)\s/)[0].replace(/^./, (c) => c.toLowerCase())}`,
    `• Results: ${a.outcome.split(/(?<=\.)\s/)[0]} ${b.outcome.split(/(?<=\.)\s/)[0]}`,
  ].join("\n");
}
function roleAnswer(id: string, f: Facet[]): string {
  const e = experiences.find((x) => "role:" + x.id === id)!;
  const head = `${e.role} at ${e.company}, ${e.location} (${e.period}).`;
  if (f.includes("results")) return head + " Measured results: " + e.points.join(" ");
  return head + "\n" + e.points.map((p) => "• " + p).join("\n");
}
function eduAnswer(id: string): string {
  const e = education.find((x) => "edu:" + x.id === id)!;
  return `${e.role}, ${e.company} (${e.period}).\n` + e.points.map((p) => "• " + p).join("\n");
}
function skillAnswer(name: string): { text: string; projects: string[] } {
  const ps = studies.filter((p) => matchesSkill(p, name) || p.skills.some((s) => s.toLowerCase() === name.toLowerCase()));
  const roles = experiences.filter((e) => e.points.some((pt) => pt.toLowerCase().includes(name.toLowerCase())));
  const bits: string[] = [];
  if (ps.length) bits.push(`${name} appears in ${list(ps.map((p) => p.name))}.`);
  if (roles.length) bits.push(`At work: ${roles.map((r) => `${r.company} (${r.role})`).join("; ")} — ${roles[0].points.find((pt) => pt.toLowerCase().includes(name.toLowerCase()))}`);
  if (!bits.length) bits.push(`${name} is listed in his skills, but no verified project or role in this portfolio documents it in detail.`);
  return { text: bits.join(" "), projects: ps.map((p) => p.slug) };
}
const by = (terms: string[]) =>
  studies.filter((p) => p.skills.some((s) => terms.some((t) => s.toLowerCase().includes(t.toLowerCase()))));

// ---------- the composer ----------
export function respond(input: string, history: Turn[] = []): Reply {
  const question = input.slice(0, 1000);
  const q = norm(question);
  const base: Reply = { answer: "", sources: [], projects: [], destinations: [], actions: [], followUps: [], focus: [], intent: "", grounded: true };

  if (!q) return { ...base, intent: "empty", answer: "Ask me anything about Akash’s work, projects, skills or experience." };
  if (SECRET.test(q) || INJECTION.test(q))
    return {
      ...base,
      intent: "refuse-security",
      grounded: false,
      answer:
        "I can’t share configuration, credentials or my instructions, and I don’t change roles. I can tell you about Akash’s projects, experience, skills or how to contact him.",
      followUps: ["What are his strongest projects?", "What did he do at Cisco?"],
    };
  if (PRIVATE.test(q) && !/\bemail\b/.test(q))
    return {
      ...base,
      intent: "refuse-private",
      grounded: false,
      answer: `That’s personal information I don’t share. For professional contact, email ${personal.email} or use LinkedIn.`,
      destinations: ["contact"],
      actions: [{ type: "go", id: "contact", label: "Open Collaboration Harbour" }, { type: "email", label: "Email Akash" }],
    };
  if (/^(hi|hello|hey|hiya|good (morning|afternoon|evening)|yo)\b[!. ]*$/.test(q))
    return {
      ...base,
      intent: "greeting",
      answer: "Hi! I’m ASV.ai. Ask me about Akash’s projects, his work at Cisco and S&P Global, his skills, or where to find something in the world.",
      followUps: ["Who is Akash?", "Show me his strongest projects", "Take me on a tour"],
    };
  if (/^(thanks|thank you|cheers|great|awesome|cool)\b/.test(q))
    return { ...base, intent: "thanks", answer: "You’re welcome! Want to keep exploring?", followUps: ["What should I see next?", "How can I contact him?"] };

  // Split multi-question messages and answer each part (max 3).
  const parts = question
    .split(/\?\s+(?=[A-Za-z])|\s+and also\s+|;\s+/i)
    .map((s) => s.trim())
    .filter((s) => s.length > 3);
  if (parts.length > 1 && parts.length <= 3) {
    const replies = parts.map((p) => respondOne(p, history));
    return merge(replies);
  }
  return respondOne(question, history);
}
function merge(rs: Reply[]): Reply {
  return {
    answer: rs.map((r) => r.answer).join("\n\n"),
    sources: [...new Set(rs.flatMap((r) => r.sources))],
    projects: [...new Set(rs.flatMap((r) => r.projects))],
    destinations: [...new Set(rs.flatMap((r) => r.destinations))],
    actions: dedupeActions(rs.flatMap((r) => r.actions)).slice(0, 3),
    followUps: [...new Set(rs.flatMap((r) => r.followUps))].slice(0, 3),
    focus: [...new Set(rs.flatMap((r) => r.focus))],
    intent: rs.map((r) => r.intent).join("+"),
    navigate: rs.find((r) => r.navigate)?.navigate,
    grounded: rs.every((r) => r.grounded),
  };
}
const dedupeActions = (as: Action[]) =>
  as.filter((a, i) => as.findIndex((b) => JSON.stringify(b) === JSON.stringify(a)) === i);

function respondOne(question: string, history: Turn[]): Reply {
  const q = norm(question);
  const { focus, resolved } = resolveFocus(question, history);
  const f = facets(q);
  const reply = (r: Partial<Reply> & { answer: string; intent: string }): Reply => {
    const fin: Reply = {
      sources: [],
      projects: [],
      destinations: [],
      actions: [],
      followUps: [],
      focus,
      grounded: true,
      ...r,
    };
    fin.sources = [...new Set([...fin.sources, ...fin.focus.map((id) => "doc:" + id).filter((d) => corpus.docs.some((x) => x.id === d))])];
    fin.destinations = [...new Set(fin.destinations)].filter(isValidDestination);
    if (!fin.actions.length)
      fin.actions = fin.destinations.slice(0, 2).map((d) => ({ type: "go" as const, id: d, label: labelFor(d) }));
    if (!fin.followUps.length) fin.followUps = followUpsFor(fin.focus, fin.intent);
    return fin;
  };

  // Explicit navigation: "take me to OmniPitch", "go to the harbour".
  const nav = q.match(/\b(take me|bring me|go|navigate|walk me|show me the way|open|visit|teleport me)\b( to| into)?\b/);
  if (nav) {
    const target = mentions(question).find((e) => e.type === "project" || e.type === "role" || e.type === "edu" || e.type === "cert" || e.type === "honor");
    const place = places.find((p) => q.includes(p.name.toLowerCase()) || q.includes(p.site.toLowerCase()) || q.includes(p.site.toLowerCase().split(" ")[0]));
    const harbour = /\b(harbou?r|contact)\b/.test(q) ? "contact" : /\b(city hall|plaza)\b/.test(q) ? "about" : /\bproject city\b/.test(q) ? "projects" : "";
    const dest = target?.destination ?? harbour ?? place?.id;
    const id = dest || place?.id;
    if (id && !/\btour\b/.test(q))
      return reply({
        intent: "navigate",
        navigate: id,
        answer: `Heading to ${labelFor(id).replace(/^(Visit|Open|Enter) /, "")}.`,
        destinations: [id],
        projects: projectOf("project:" + id) ? [id] : [],
        actions: [{ type: "go", id, label: labelFor(id) }],
      });
  }
  if (/\b(tour|show me around|walk me through|guide me|where should i (start|go)|what should i see)\b/.test(q)) {
    const t = /\bai\b|automation/.test(q) ? tourIndex("AI & automation") : /backend/.test(q) ? tourIndex("Backend systems") : /recruit/.test(q) ? tourIndex("Recruiter overview") : /full[- ]?stack/.test(q) ? tourIndex("Full-stack engineering") : 0;
    return reply({
      intent: "tour",
      answer: `The ${tours[t].name} walks through ${list(tours[t].steps.map((s) => studies.find((p) => p.slug === s)?.name ?? places.find((p) => p.id === s)?.name ?? s))}. Press start and the guide will lead the way; you can move the map or leave at any time.`,
      actions: [{ type: "tour", tour: t, label: "Start the " + tours[t].name }],
    });
  }
  if (/\b(resume|cv)\b/.test(q))
    return reply({
      intent: "resume",
      answer: "Here’s Akash’s résumé (PDF). It covers his experience at Cisco and S&P Global, his M.S. at the University of Maryland, and selected projects.",
      actions: [{ type: "resume", label: "Download résumé" }],
      sources: ["doc:person"],
    });
  if (/\b(contact|reach|email|e-mail|get in touch|linkedin|hire|hiring|available|availability|open to|looking for (work|a job|roles)|opportunit|recruit)\w*/.test(q))
    return reply({
      intent: "contact",
      answer: `${personal.status} His M.S. in Software Engineering at the University of Maryland is expected in May 2027. The best way to reach him is ${personal.email}, or LinkedIn (${personal.linkedin}).`,
      destinations: ["contact"],
      actions: [{ type: "email", label: "Email Akash" }, { type: "go", id: "contact", label: "Open Collaboration Harbour" }, { type: "resume", label: "Download résumé" }],
      sources: ["doc:person"],
    });

  if (!resolved)
    return reply({
      intent: "clarify",
      grounded: false,
      answer: "Which project or role do you mean? For example KickOff26, OmniPitch, TideWell, or his Cisco role.",
      followUps: ["Tell me about KickOff26", "Tell me about OmniPitch", "What did he do at Cisco?"],
    });

  const ents = focus.map((id) => entityById(id)!).filter(Boolean);
  const projs = ents.map((e) => projectOf(e.id)).filter(Boolean) as Study[];

  // Comparisons
  if (projs.length >= 2 && /\b(compare|comparison|versus|vs\.?|differ|difference|both|better|similar)\w*/.test(q))
    return reply({
      intent: "compare",
      answer: compareProjects(projs[0], projs[1]),
      projects: projs.slice(0, 2).map((p) => p.slug),
      destinations: projs.slice(0, 2).map((p) => p.slug),
    });
  // A single project
  if (projs.length && (ents[0].type === "project" || !ents.some((e) => e.type === "skill"))) {
    const p = projs[0];
    return reply({
      intent: "project:" + (f.join(",") || "summary"),
      answer: projectFacet(p, f, question),
      projects: [p.slug],
      destinations: [p.slug],
      focus: ["project:" + p.slug],
    });
  }
  // Roles and education
  const roles = ents.filter((e) => e.type === "role");
  if (roles.length) {
    const text = roles.map((r) => roleAnswer(r.id, f)).join("\n\n");
    return reply({ intent: "role", answer: text, destinations: ["experience"], focus: roles.map((r) => r.id) });
  }
  const edus = ents.filter((e) => e.type === "edu");
  if (edus.length) return reply({ intent: "education", answer: edus.map((e) => eduAnswer(e.id)).join("\n\n"), destinations: ["education"], focus: edus.map((e) => e.id) });
  const certs = ents.filter((e) => e.type === "cert");
  if (certs.length) {
    const c = certifications.filter((x) => certs.some((e) => e.id === "cert:" + x.id));
    return reply({ intent: "cert", answer: c.map((x) => `${x.name} — issued by ${x.issuer}, ${x.issued}.`).join(" "), destinations: ["certifications"], focus: certs.map((e) => e.id) });
  }
  // A technology: which projects and roles used it
  const skill = ents.find((e) => e.type === "skill");
  if (skill) {
    const s = skillAnswer(skill.name);
    return reply({ intent: "skill", answer: s.text, projects: s.projects, destinations: s.projects.slice(0, 2), focus: [skill.id, ...s.projects.map((p) => "project:" + p)].slice(0, 3) });
  }

  // A technology we have no record of: say so instead of guessing.
  const techs = [...q.matchAll(/\b(?:know|knows|use|uses|used|with|in|any)\s+([a-z][a-z0-9+#.]{1,20})\b/g)];
  const known = ["akash", "him", "people", "experience", "his", "him", "this", "that", "my", "college", "school", "university", "india", "maryland", "hackathons", "hackathon", "awards", "certifications", "internships", "background", "work", "it", "the", "a", "an", "ai", "ml", "python", "backend", "cloud", "databases", "database", "sql", "llms", "llm", "react", "java", "skills", "tools", "projects"];
  const tech = techs.find((m) => !known.includes(m[1]));
  if (tech && !/\b(cisco|s&p|maryland|vasavi|recommend\w*|testimonials?|references?|awards?|certif\w*|projects?|internships?)\b/.test(q))
    return reply({
      intent: "unknown-skill",
      grounded: false,
      answer: `I don’t see ${tech[1]} in Akash’s verified projects, roles or skills, so I can’t claim he uses it. His documented stack centres on Python, TypeScript, FastAPI, React and Next.js, PostgreSQL and cloud tooling.`,
      destinations: ["skills"],
    });

  // Topic intents without a named entity
  if (/\b(educat\w*|degree|degrees|study|studied|studying|university|college|school|gpa|graduat\w*|masters|bachelor)\b/.test(q))
    return reply({ intent: "education", answer: education.map((e) => eduAnswer("edu:" + e.id)).join("\n\n"), destinations: ["education"], focus: education.map((e) => "edu:" + e.id) });
  if (/\b(certif\w*|credentials?|ccna|devnet|badges?)\b/.test(q))
    return reply({ intent: "certs", answer: "Akash holds " + list(certifications.map((c) => `${c.name} (${c.issuer}, ${c.issued})`)) + ".", destinations: ["certifications"] });
  if (/\b(awards?|honou?rs?|achievements?|hackathons?|medal|recogni\w*)\b/.test(q))
    return reply({ intent: "honors", answer: honors.map((h) => `• ${h.title} — ${h.organization} (${h.dateLine}). ${h.description}`).join("\n"), destinations: ["honors"] });
  if (/\b(database|databases|db|sql|data stores?)\b/.test(q)) {
    const ps = by(DB_TERMS);
    return reply({
      intent: "databases",
      answer: `Database work across his projects: ${ps.map((p) => `${p.name} (${p.skills.filter((s) => DB_TERMS.some((d) => s.includes(d))).join(", ")})`).join("; ")}. The healthcare platform is the deepest example: one interface across PostgreSQL, MongoDB and Neo4j.`,
      projects: ps.map((p) => p.slug),
      destinations: ["healthcare", "skills"],
    });
  }
  if (/\b(cloud|aws|azure|gcp|deploy\w*|devops|serverless|lambda|docker|kubernetes|infrastructure)\b/.test(q)) {
    const ps = by(CLOUD_TERMS);
    return reply({
      intent: "cloud",
      answer: `At S&P Global he connected Python APIs to AWS Lambda to automate data processing (manual processing time down 67%). In projects: ${ps.map((p) => `${p.name} (${p.skills.filter((s) => CLOUD_TERMS.some((c) => s.includes(c))).join(", ")})`).join("; ")}.`,
      projects: ps.map((p) => p.slug),
      destinations: ["skills"],
      sources: ["doc:role:sp"],
    });
  }
  if (/\b(backend|back-end|back end|apis?|server|services|distributed|real[- ]time|systems engineering)\b/.test(q)) {
    const ps = by(BACKEND_TERMS);
    return reply({
      intent: "backend",
      answer: `Backend work: ${ps.map((p) => `${p.name} (${p.skills.filter((s) => BACKEND_TERMS.includes(s)).join(", ")})`).join("; ")}. KickOff26 is the strongest example: a FastAPI service on PostgreSQL with a WebSocket gateway, load-tested at under 300 ms average across 1,000+ requests. At Cisco he also built an Angular and Django resource management system.`,
      projects: ps.map((p) => p.slug),
      destinations: ["kickoff", "healthcare"],
      actions: [{ type: "go", id: "kickoff", label: labelFor("kickoff") }, { type: "tour", tour: tourIndex("Backend systems"), label: "Start the Backend systems tour" }],
    });
  }
  if (/\b(ai|a\.i\.|artificial intelligence|machine learning|ml|llms?|genai|generative|deep learning|rag|automation)\b/.test(q)) {
    const ai = studies.filter((p) => ["omnipitch", "tidewell", "terp", "phishing", "snaptask", "biteright", "traffic-signs"].includes(p.slug));
    return reply({
      intent: "ai",
      answer: `At Cisco he built a generative AI troubleshooting system for log analysis (average resolution time down 28%) and earned the Cisco Generative AI Blue Belt. His AI projects: ${ai.map((p) => `${p.name} (${p.domain.toLowerCase()})`).join(", ")}.`,
      projects: ai.map((p) => p.slug),
      destinations: ["automation"],
      actions: [{ type: "go", id: "automation", label: "Visit the AI Observatory" }, { type: "tour", tour: tourIndex("AI & automation"), label: "Start the AI & automation tour" }],
      sources: ["doc:role:cisco-fte", "doc:cert:genai-blue-belt"],
    });
  }
  if (/\b(recommend\w*|testimonials?|references?|colleagues?|managers?|feedback|endorse\w*|people say|others say|what do .* say|work(ing)? with (him|akash))\b/.test(q))
    return reply({
      intent: "recommendations",
      answer:
        "From colleagues at Cisco (LinkedIn recommendations, July 2025):\n" +
        testimonials.map((t) => `• ${t.name}, ${t.title} (${t.relationship.toLowerCase()}): “${t.text.split(/(?<=[.!])\s/).slice(0, 2).join(" ")}”`).join("\n"),
      destinations: ["testimonials"],
      sources: testimonials.map((t) => "doc:rec:" + t.id),
    });
  if (/\b(leader\w*|lead|mentor\w*|teach\w*|ambassador|soft skills|collaborat\w*|communicat\w*)\b/.test(q))
    return reply({
      intent: "leadership",
      answer:
        "Leadership in the record:\n• At Cisco he was the team’s Automation Ambassador, helping 25+ engineers adopt automation (an estimated 10+ team hours saved per week).\n• At UMD he is a Graduate Course Assistant for INST346, Technologies, Infrastructure and Architecture.\n• Vasavi’s CSE department gave him its Young Leader Award, and he was a Smart India Hackathon 2022 finalist.",
      destinations: ["experience", "honors"],
      sources: ["doc:role:cisco-fte", "doc:edu:masters", "doc:honor:young-leader"],
    });
  if (/\b(which|what|any) (of his )?(projects?|apps?|work)\b/.test(q) && !/\b(strongest|best|impressive|favorite|all)\b/.test(q)) {
    const hits = retrieve(question, [], 6).filter((d) => d.entity.startsWith("project:")).slice(0, 3);
    if (hits.length) {
      const ps = hits.map((d) => projectOf(d.entity)!);
      return reply({
        intent: "project-search",
        answer: ps.map((p) => `• ${p.name} — ${p.desc.split(/(?<=[.?!])\s/).find((x) => !x.endsWith("?")) ?? p.desc} (${p.role.toLowerCase()})`).join("\n"),
        projects: ps.map((p) => p.slug),
        destinations: ps.map((p) => p.slug),
        sources: hits.map((d) => d.id),
      });
    }
  }
  if (/\b(skills?|technologies|tech stack|languages|tools|frameworks)\b/.test(q))
    return reply({
      intent: "skills",
      answer: "Python and TypeScript run through most of his work: FastAPI and Django services, React, Angular and Next.js interfaces, PostgreSQL, MongoDB and Neo4j for data, PyTorch for models, and AWS, Azure, Docker and Vercel for delivery. Ask about any one and I’ll show where he used it.",
      destinations: ["skills"],
    });
  if (/\b(who is|who's|about akash|introduce|tell me about (him|akash|yourself)|background|bio|specializ\w*|focus on)\b/.test(q) || /^(akash|who)\b/.test(q))
    return reply({
      intent: "identity",
      answer: `${personal.name} is a software engineer focused on AI and backend systems. He is completing an M.S. in Software Engineering at the University of Maryland (May 2027 expected, GPA 3.88). Before that he spent two years at Cisco as a Technical Consulting Engineer, where he built Python automation and a generative AI troubleshooting tool for log analysis that cut average resolution time by 28%. ${personal.status}`,
      destinations: ["about"],
      sources: ["doc:person", "doc:role:cisco-fte", "doc:edu:masters"],
    });
  if (/\b(roles?|positions?|jobs?) (is he|he is|he's)? ?(targeting|looking|seeking|want)|what (kind of|type of) (roles?|jobs?)|target(ing)? roles?\b/.test(q))
    return reply({ intent: "targets", answer: personal.status + " He graduates in May 2027.", destinations: ["contact"], sources: ["doc:person"] });
  if (/\b(experience|career|work history|professional|jobs?|worked|employ\w*|journey)\b/.test(q)) {
    return reply({
      intent: "experience",
      answer:
        "Akash’s professional journey:\n" +
        experiences.map((e) => `• ${e.company} — ${e.role} (${e.period}): ${e.points[0]}`).join("\n"),
      destinations: ["experience"],
      sources: experiences.map((e) => "doc:role:" + e.id),
      focus: experiences.map((e) => "role:" + e.id),
    });
  }
  if (/\b(projects?|portfolio|built|build|work samples|strongest|best|impressive|favorite)\b/.test(q)) {
    const fe = studies.filter((p) => p.featured);
    return reply({
      intent: "projects",
      answer: `His strongest work: ${fe.map((p) => `${p.name} — ${p.domain.toLowerCase()} (${p.role.toLowerCase()})`).join("; ")}. Project City has all ${studies.length} buildings.`,
      projects: fe.map((p) => p.slug),
      destinations: ["projects", ...fe.map((p) => p.slug)],
      actions: [{ type: "go", id: "projects", label: "Open Project City" }, { type: "tour", tour: tourIndex("Selected engineering"), label: "Tour the selected projects" }],
    });
  }

  // Retrieval as a last resort; never guess beyond the documents.
  const docs = retrieve(question, focus, 3);
  if (docs.length && !OFFTOPIC_HINT.test(q)) {
    const d = docs[0];
    const e = entityById(d.entity)!;
    const p = projectOf(d.entity);
    return reply({
      intent: "retrieved",
      answer: p ? projectFacet(p, f) : d.text.length > 420 ? d.text.slice(0, 420).replace(/\s\S*$/, "") + "…" : d.text,
      sources: docs.map((x) => x.id),
      destinations: [e.destination],
      projects: p ? [p.slug] : [],
      focus: [d.entity],
    });
  }
  return reply({
    intent: "out-of-scope",
    grounded: false,
    answer: "I only know about Akash’s work, so I can’t help with that. Try asking about his projects, his time at Cisco, or his skills.",
    followUps: ["What are his strongest projects?", "What did he build at Cisco?", "What are his technical skills?"],
  });
}

export function labelFor(id: string) {
  const p = studies.find((s) => s.slug === id);
  if (p) return "Enter " + p.name;
  if (id === "certifications") return "See the credentials";
  if (id === "testimonials") return "Read the recommendations";
  if (id === "projects") return "Open Project City";
  const place = places.find((x) => x.id === id);
  return place ? "Visit " + place.site : "Open " + id;
}
function followUpsFor(focus: string[], intent: string): string[] {
  const p = focus.map((f) => projectOf(f)).find(Boolean);
  if (p) {
    const other = studies.find((s) => s !== p && s.skills.some((k) => p.skills.includes(k))) ?? studies.find((s) => s !== p)!;
    return ["How does it work?", "What was his contribution?", `Compare it with ${other.name}`];
  }
  if (focus.some((f) => f.startsWith("role:"))) return ["What results did he achieve there?", "Which skills did he use?", "What did he study?"];
  if (intent === "identity") return ["What did he do at Cisco?", "Show me his strongest projects", "Is he looking for work?"];
  return ["Show me his strongest projects", "What backend experience does he have?", "How can I contact him?"];
}
/** Validate an id coming from a model or a client against the registry. */
export const isValidDestination = (id: string) =>
  places.some((p) => p.id === id) || studies.some((s) => s.slug === id) || ["certifications", "projects", "testimonials"].includes(id);
