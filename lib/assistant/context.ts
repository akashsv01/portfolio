import { entityById, corpus, type Entity } from "./corpus";
import { info } from "../world";

export type Turn = { role: "user" | "assistant"; content: string; focus?: string[] };

// ---------- text utilities ----------
export const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u200b-\u200f\ufeff]/g, "")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[’']/g, "'")
    .replace(/\s+/g, " ")
    .trim();
export const words = (s: string) => norm(s).split(/[^a-z0-9&.+#]+/).filter(Boolean);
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
export const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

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
  const toks = words(text).map((t) => t.replace(/\.$/, ""));
  for (const e of corpus.entities) {
    if (e.type !== "project" && e.type !== "role" && e.type !== "skill") continue;
    if (found.some((f) => f.e.id === e.id)) continue;
    for (const a of e.aliases) {
      if (a.includes(" ") || a.length < 6 || /[.-]/.test(a)) continue;
      const hit = toks.findIndex((t) => t.length >= 5 && t[0] === a[0] && lev(t, a) <= (a.length > 8 ? 2 : 1));
      if (hit >= 0) {
        found.push({ e, at: q.indexOf(toks[hit]), len: a.length });
        break;
      }
    }
  }
  // Keep the longest alias per position; dedupe entities.
  found.sort((a, b) => a.at - b.at || b.len - a.len);
  const out: Entity[] = [];
  for (const f of found) {
    // "Neon PostgreSQL" is one skill. Preserve both roles sharing "Cisco".
    if (found.some((g) => g.e.type === f.e.type && g.at <= f.at && g.len > f.len && g.at + g.len >= f.at + f.len)) continue;
    if (!out.some((o) => o.id === f.e.id)) out.push(f.e);
  }
  // "cisco intern" → prefer the internship; plain "cisco" → both roles stay.
  const nq = norm(text);
  if (!/\b(compare|both|versus|full[- ]?time)\b/.test(nq) && /\bintern(ship)?\b/.test(nq) && out.some((e) => e.id === "role:cisco-fte") && out.some((e) => e.id === "role:cisco-intern"))
    return out.filter((e) => e.id !== "role:cisco-fte");
  if (/\b(full[- ]?time|consulting engineer|tce|2025)\b/.test(nq) && !/\bintern(ship)?\b/.test(nq))
    return out.filter((e) => e.id !== "role:cisco-intern");
  return out;
}

export type Facet = "database" | "stack" | "architecture" | "why" | "contribution" | "results" | "problem" | "demo" | "when";
export function facets(q: string): Facet[] {
  const f: Facet[] = [];
  if (/\b(database|databases|db|sql|postgres|postgresql|mongo|neo4j|mysql|storage|stores?|stored|storing|persist|data store|datastore)\b/.test(q)) f.push("database");
  if (/\b(stack|technolog|tech|built with|framework|language|tools|libraries|written in|use to build)\w*/.test(q)) f.push("stack");
  if (/\b(architecture|how does it work|how it works|how does .* work|design|pipeline|flow|components|structured|system design|under the hood|how (?:did|was|is) .* (?:work|built|build|implement)|walk me through|implement)\w*/.test(q)) f.push("architecture");
  if (/\b(why|reason|trade-?offs?|decision|decide|choose|chose|chosen|rationale)\b/.test(q)) f.push("why");
  if (/\b(role|contribut\w*|his part|personal(?:ly)?|individual|alone|single[- ]handedly|authorship|ownership|responsib\w*|solo|team|own|did he (build|do|make)|who (built|made|created|developed|wrote))\b/.test(q)) f.push("contribution");
  if (/\b(result|results|impact|outcome|metric|metrics|performance|improv\w*|load[- ]test|latency|how fast|how accurate|accuracy|speed|throughput|numbers|achiev\w*|measur\w*)\b/.test(q)) f.push("results");
  if (/\b(problem|purpose|what is it|what does it do|goal|about|explain|describe|summar\w*|overview|tell me about)\b/.test(q)) f.push("problem");
  if (/\b(demo|live (?:demo|link|site)|try it|link|url|repo|repository|github|source)\b/.test(q)) f.push("demo");
  if (/\b(when|year|dates?|period|how long)\b/.test(q)) f.push("when");
  return f;
}

export const isFocusId = (id: string) =>
  !!entityById(id) || (id.startsWith("place:") && info.includes(id.slice(6)));

const reference = /\b(it|its|this|that|these|those|they|them|their|the project|the role|there|the same|both|which one|(?:previous|other|first|second|latter|former) (?:one|project))\b/;
export const hasAnaphora = (s: string) => reference.test(norm(s));
export const comparison = /\b(both|each|compare|compares|comparing|comparison|versus|vs|differ\w*|similar\w*|better|stronger|which (?:one|of (?:them|the two|these)))\b/;
const newTopic = /\b(education|degree|gpa|university|certif\w*|awards?|honou?rs?|skills?|experience|career|contact|email|resume|cv|cloud|backend|ai|cisco|s&p|internships?|objectives?|projects?|background|goals?)\b/;
const shortDetail = /\b(consent|alerts?|evidence|events?|synthetic|real|simulat\w*|commentary|log[s]?|time savings|did he|what about|and (?:his|the)|tell me more|more detail|how so|how many|what else|any proof|how long)\b/;

/** An explicit empty assistant focus is a topic boundary, not a license to reuse stale context. */
function conversation(history: Turn[]) {
  const groups: string[][] = [];
  for (let i = history.length - 1; i >= 0; i--) {
    const t = history[i];
    if (t.role === "assistant" && t.focus !== undefined) {
      const ids = [...new Set(t.focus.filter(isFocusId))].slice(0, 4);
      if (!ids.length) break;
      groups.push(ids);
      if (history[i - 1]?.role === "user") i--;
    } else if (t.role === "user") {
      const ids = mentions(t.content).map((e) => e.id);
      if (ids.length) groups.push(ids);
    }
  }
  return groups;
}

const projectIds = (ids: string[]) => ids.filter((id) => id.startsWith("project:"));
export function resolveFocus(question: string, history: Turn[]) {
  const q = norm(question);
  const named = mentions(question).map((e) => e.id);
  const groups = conversation(history.slice(-12));
  const active = groups[0] ?? [];
  const projects = projectIds(active);
  const recent = [...new Set(groups.flat())];
  const namedProjects = projectIds(named);
  const priorPair = groups.map(projectIds).find((pair) => pair.length === 2 && projects.some((id) => pair.includes(id)));
  const pair = projects.length >= 2 ? projects.slice(0, 2) : priorPair ?? projectIds(recent).slice(0, 2).reverse();
  const first = /\b(first (?:one|project)|the first|former)\b/.test(q);
  const second = /\b(second (?:one|project)|the second|latter)\b/.test(q);
  const previous = /\b(previous|other) (one|project)\b/.test(q);
  const wantsPair = comparison.test(q);
  const refers = hasAnaphora(q);
  const detail = q.split(" ").length <= 16 && (facets(q).some((f) => f !== "problem") || shortDetail.test(q)) && !newTopic.test(q);
  let focus = named;
  let resolved = true;

  if (namedProjects.length) {
    focus = namedProjects;
    if (namedProjects.length === 1 && wantsPair && !/\b(both|similar)\b.*\b(databases|tools|technologies)\b/.test(q)) {
      const other = projectIds(recent).find((id) => id !== namedProjects[0]);
      if (other && projects.length) focus = [other, namedProjects[0]];
      else if (/\b(compare|vs|versus|comparison)\b/.test(q)) resolved = false;
    }
  } else if (wantsPair && /\bfirst (?:two|2)\b/.test(q)) {
    focus = projects.slice(0, 2);
    resolved = focus.length === 2;
  } else if (first || second || previous) {
    if (previous) focus = recent.filter((id) => id !== active[0] && id.split(":")[0] === active[0]?.split(":")[0]).slice(0, 1);
    else if (projects.length >= 2) focus = [projects[second ? 1 : 0]];
    else if (projects.length && pair.length === 2) focus = [pair[second ? 1 : 0]];
    else if (active.length > 1) focus = active.slice(second ? 1 : 0, second ? 2 : 1);
    else if (/\b(one|former|latter|project)\b/.test(q)) focus = [];
    if (!focus.length && /\b(one|former|latter|project)\b/.test(q)) resolved = false;
  } else if (wantsPair && projects.length && pair.length === 2 && (!named.length || refers)) {
    focus = projects.length >= 2 ? projects : pair;
  } else if (named.every((id) => id.startsWith("skill:")) && active.length &&
    (refers || (!named.length && detail) || /\b(intern(ship)?|full[- ]?time|tce)\b/.test(q) && active.some((id) => id.startsWith("role:cisco")))) {
    focus = active;
    if (active.some((id) => id.startsWith("role:cisco"))) {
      if (/\bintern(ship)?\b/.test(q)) focus = ["role:cisco-intern"];
      else if (/\b(full[- ]?time|consulting|tce)\b/.test(q)) focus = ["role:cisco-fte"];
    }
    if (projects.length > 1 && !wantsPair && !/\b(them|both|each|their|they)\b/.test(q)) resolved = false;
  } else if (!named.length && (refers || /\b(compare|which one|the other)\b/.test(q)) &&
      !/\b(is there|are there|is it true|what is it like|where is (?:this|that))\b/.test(q)) {
    resolved = false;
  }
  if (wantsPair && !named.length && projects.length === 1 && pair.length !== 2 &&
      /\b(compare|which one|both)\b/.test(q)) resolved = false;
  if (!focus.length && /\binternships?\b/.test(q)) focus = ["role:cisco-intern", "role:sp"];
  return { focus, resolved, named };
}
