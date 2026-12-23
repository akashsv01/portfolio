import { test } from "node:test";
import assert from "node:assert/strict";
import { studies } from "../../lib/studies";
import { tours, buildings } from "../../lib/world";
import { buildCity } from "../../lib/projectCity";
import { honors } from "../../lib/honors";
import { respond } from "../../lib/assistant/engine";
import { personal, experiences, education } from "../../lib/data";
import { skillCategories } from "../../lib/skills";
test("Editorial copy and assistant replies respect the published vocabulary", () => {
  const copy = [
    personal,
    experiences,
    education,
    skillCategories,
    honors,
    tours,
    ...studies.map((s) => [
      s.name,
      s.domain,
      s.role,
      s.desc,
      s.problem,
      s.decision,
      s.contribution,
      s.outcome,
      s.flow,
    ]),
  ];
  for (const s of studies)
    for (const question of [
      "How does it work?",
      "What did he contribute?",
      "What are the results?",
      "Show me the source",
    ]) {
      const answer = respond(question, [], s.slug);
      copy.push([
        answer.answer,
        ...answer.followUps,
        ...answer.actions.map((a) => a.label),
      ]);
    }
  const publicText = JSON.stringify(copy);
  assert.doesNotMatch(
    publicText,
    /\b(?:claude|gemini|selected)\b|résum[eé]|resumé|\/blob\/|\.py\b|doc:project:/i,
  );
});
test("The map, directory and itineraries share every project exactly once", () => {
  const ids = studies.map((s) => s.slug).sort();
  assert.equal(ids.length, 13);
  assert.deepEqual(
    buildCity()
      .buildings.map((b) => b.slug)
      .sort(),
    ids,
  );
  assert.deepEqual(buildings.map((b) => b.slug).sort(), ids);
  assert.deepEqual(
    tours
      .flatMap((t) => t.steps)
      .filter((id) => ids.includes(id))
      .sort(),
    ids,
  );
  for (const s of studies) {
    assert.match(s.revision, /^[a-f0-9]{40}$/);
    if (s.privateRepo) {
      assert.equal(s.source, undefined);
      continue;
    }
    assert.equal(s.source, "https://github.com/akashsv01/" + s.repo);
    if (s.reportURL)
      assert.ok(
        s.reportURL.endsWith(".pdf") &&
          s.reportURL.startsWith(s.url + "/blob/" + s.revision + "/"),
      );
  }
});
test("Hackathons and controlled tests retain attribution", () => {
  const byId = (id: string) => honors.find((h) => h.id === id)!;
  assert.equal(byId("devfest-dc").title, "Finalist (Top 3)");
  assert.equal(byId("microsoft-pl").title, "Participant");
  assert.match(byId("microsoft-pl").link!, /tanmayee-maram_omnipitch/);
  assert.match(
    respond("What did Akash accomplish at DevFest DC?").answer,
    /Top 3/,
  );
  assert.match(
    respond("Did Akash win the Microsoft hackathon?").answer,
    /participant/i,
  );
  const events = studies.find((s) => s.slug === "terrapin-events")!;
  assert.match(events.outcome, /20 recorded concurrency tests.*50 clients.*49/);
  assert.match(
    respond("Where is the Terrapin Events repository?").answer,
    /private/i,
  );
});
