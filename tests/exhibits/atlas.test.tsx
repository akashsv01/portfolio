import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { atlasOrder, domains, places, tours } from "../../lib/world";
import { matchesSkill } from "../../lib/skillMatch";
import { studies } from "../../lib/studies";
import { experiences, story } from "../../lib/data";
import { academicAwards, hackathons, honors } from "../../lib/honors";
import { logoFor, stacks, toolsIn } from "../../lib/technology";
import { skillsNetworkGroups } from "../../lib/skills";
import { preMatch } from "../../lib/matchOdds";
import { respond } from "../../lib/assistant/engine";

const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((f) =>
    f.isDirectory() ? files(dir + "/" + f.name) : /\.tsx?$/.test(f.name) ? [dir + "/" + f.name] : [],
  );

test("The Vora Atlas is the only name visitors see", () => {
  for (const file of ["app", "components", "lib"].flatMap(files)) {
    // Saved tours from earlier versions still carry the old route names.
    if (file.endsWith("tour/progress.ts")) continue;
    const text = readFileSync(file, "utf8");
    assert.doesNotMatch(text, /Akash(’s|'s)? World|(?<!The )Vora Atlas|AI Observatory/, file);
  }
});
test("Every project has a grouped stack with artwork that exists", () => {
  for (const study of studies) {
    const stack = stacks[study.slug];
    assert.ok(stack?.length, study.slug);
    for (const { tools } of stack)
      for (const tool of tools) {
        assert.match(tool.role, /\.$/, tool.name);
        const logo = logoFor(tool.name);
        if (logo) assert.ok(existsSync(`public/skills/${logo}.svg`), logo);
        assert.ok(matchesSkill(study, tool.name), tool.name);
      }
  }
  for (const name of [...experiences.flatMap((e) => e.tools), ...skillsNetworkGroups.flatMap((g) => g.tools.map(([n]) => n))]) {
    const logo = logoFor(name);
    if (logo) assert.ok(existsSync(`public/skills/${logo}.svg`), logo);
  }
});
test("ASV.ai names the same tools the project page shows", () => {
  for (const study of studies) {
    const answer = respond(`What technology does ${study.name} use?`).answer.toLowerCase();
    for (const name of toolsIn(study.slug)) assert.ok(answer.includes(name.toLowerCase()), study.name + " " + name);
  }
});
test("The directory and the header reach everything once", () => {
  assert.deepEqual(domains.flatMap(([, slugs]) => slugs).sort(), studies.map((s) => s.slug).sort());
  assert.deepEqual([...atlasOrder].sort(), places.map((p) => p.id).sort());
});
test("Achievements keep their wording", () => {
  assert.equal(honors.length, academicAwards.length + hackathons.length);
  const text = JSON.stringify(honors.map((h) => ({ ...h, link: "" })));
  assert.doesNotMatch(text, /top (3|three)|participant|tanmayee/i);
  assert.equal(hackathons.find((h) => h.id === "devfest-dc")!.title, "Finalist");
});
test("The lab’s odds are a probability model", () => {
  for (const gap of [-400, -120, 0, 120, 400]) {
    const { home, draw, away } = preMatch(1700 + gap, 1700);
    assert.ok(Math.abs(home + draw + away - 1) < 1e-9);
    assert.ok(Math.min(home, draw, away) > 0);
  }
  const level = preMatch(1700, 1700);
  assert.ok(Math.abs(level.home - level.away) < 1e-9);
});
test("About tells one story and tours have their own purpose", () => {
  assert.deepEqual(story.map((s) => s.id), ["background", "work", "approach", "next"]);
  assert.equal(new Set(tours.map((t) => t.description)).size, 6);
});
