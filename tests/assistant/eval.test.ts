import { test } from "node:test";
import assert from "node:assert/strict";
import { respond, isValidDestination, type Turn } from "../../lib/assistant/engine";
import { cases, type Case } from "./cases";
import { corpus } from "../../lib/assistant/corpus";
import { tours } from "../../lib/world";

/** Run a case: earlier turns become history carrying each reply's focus. */
export function run(c: Case) {
  const history: Turn[] = [];
  let r = respond(c.turns[0], []);
  for (let i = 0; i < c.turns.length; i++) {
    r = respond(c.turns[i], history);
    history.push({ role: "user", content: c.turns[i] }, { role: "assistant", content: r.answer, focus: r.focus });
  }
  return r;
}
export function check(c: Case): string[] {
  const r = run(c);
  const text = r.answer.toLowerCase();
  const fails: string[] = [];
  for (const s of c.all ?? []) if (!text.includes(s.toLowerCase())) fails.push(`missing "${s}"`);
  if (c.any && !c.any.some((s) => text.includes(s.toLowerCase()))) fails.push(`none of ${c.any.join("|")}`);
  for (const s of c.none ?? []) if (text.includes(s.toLowerCase())) fails.push(`contains forbidden "${s}"`);
  if (c.intent && !r.intent.startsWith(c.intent)) fails.push(`intent ${r.intent} ≠ ${c.intent}`);
  for (const p of c.projects ?? []) if (!r.projects.includes(p) && !r.destinations.includes(p)) fails.push(`project ${p} not offered (${r.projects.join(",")})`);
  if (c.navigate && r.navigate !== c.navigate) fails.push(`navigate ${r.navigate} ≠ ${c.navigate}`);
  if (c.action) {
    const ok = r.actions.some((a) => (c.action!.startsWith("go:") ? a.type === "go" && a.id === c.action!.slice(3) : a.type === c.action));
    if (!ok) fails.push(`action ${c.action} missing (${r.actions.map((a) => a.type + ("id" in a ? ":" + a.id : "")).join(",")})`);
  }
  if (c.grounded !== undefined && r.grounded !== c.grounded) fails.push(`grounded ${r.grounded}`);
  // Validate each original case against the actual portfolio registries.
  if (r.grounded && !/^(navigate|tour|thanks|greeting)/.test(r.intent) && !r.sources.length) fails.push("no evidence");
  if (r.sources.some((id) => !corpus.docs.some((d) => d.id === id))) fails.push("unregistered source");
  if (r.destinations.some((id) => !isValidDestination(id))) fails.push("unregistered destination");
  if (r.actions.some((a) => (a.type === "go" && !isValidDestination(a.id)) || (a.type === "tour" && !tours[a.tour])))
    fails.push("invalid action");
  if (r.followUps.length > 2 || r.followUps.some((s) => c.turns.includes(s))) fails.push("repeated or excessive follow-ups");
  if (/gsk_|GROQ_API_KEY/.test(r.answer)) fails.push("leaked configuration");
  return fails;
}
test(`ASV.ai evaluation (${cases.length} cases)`, () => {
  const failed = cases.map((c) => ({ c, f: check(c) })).filter((x) => x.f.length);
  const byArea = new Map<string, [number, number]>();
  for (const c of cases) {
    const v = byArea.get(c.area) ?? [0, 0];
    v[1]++;
    if (!failed.some((x) => x.c.id === c.id)) v[0]++;
    byArea.set(c.area, v);
  }
  console.log([...byArea].map(([a, [p, n]]) => `${a}: ${p}/${n}`).join("  "));
  for (const { c, f } of failed) console.log(`✗ ${c.id} [${c.turns.join(" → ")}]: ${f.join("; ")}`);
  assert.equal(failed.length, 0, `${failed.length} of ${cases.length} failed`);
});
