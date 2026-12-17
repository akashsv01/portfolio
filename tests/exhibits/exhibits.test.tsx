// Run with node --import tsx --test tests/exhibits/exhibits.test.tsx
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { Interior } from "../../components/world/interiors/Interior";
import { ProjectReading } from "../../components/world/interiors/ProjectReading";
import { places, project } from "../../lib/world";
import { studies } from "../../lib/studies";

const districts = places.filter((place) => place.id !== "projects");
const projects = studies.filter((study) => study.slug !== "omnipitch");

function render(place: string, night = false) {
  const p = project(place);
  return renderToStaticMarkup(
    <Interior
      place={place}
      night={night}
      origin={{ x: 100, y: 100 }}
      content={p ? <ProjectReading p={p} /> : <p>Supplemental material</p>}
      onBack={() => {}}
      onClose={() => {}}
    />,
  );
}

test("The fallback renderer covers seven island destinations and eleven project exhibits", () => {
  assert.equal(districts.length, 7);
  assert.equal(projects.length, 11);
  for (const key of [...districts.map((d) => d.id), ...projects.map((p) => p.slug)]) {
    const html = render(key);
    assert.match(html, /class="interior destination open"/);
    assert.match(html, /class="interiorBar"/);
    assert.match(html, /aria-label="Back to (island|Project City)"/);
    assert.match(html, /class="closeRoom"[^>]*aria-label="Leave building"/);
    assert.match(html, /aria-current="page"/);
    assert.doesNotMatch(html, /roomArt|wallL|wallR|flowWall|NaN|undefined/);
  }
});

for (const { id } of districts) {
  test(id + " keeps registered object coordinates, supplemental reading and a selected landmark across themes", () => {
    const day = render(id);
    const night = render(id, true);
    assert.ok(day.includes('src="/world/day.webp"'));
    assert.ok(night.includes('src="/world/night.webp"'));
    assert.ok(day.includes("Supplemental material"));
    const targets = (html: string) => html.match(/<button class="dest-object"[^>]*>/g) ?? [];
    const buttons = targets(day);
    assert.ok(buttons.length >= 2);
    assert.equal(buttons.filter((b) => b.includes('aria-pressed="true"')).length, 1);
    assert.deepEqual(buttons, targets(night));
  });
}
for (const study of projects) {
  test(study.name + " uses the portfolio evidence and the published case route", () => {
    const html = render(study.slug, true);
    for (const link of [study.source, study.url, "/projects/" + study.slug, study.demo].filter(Boolean)) {
      assert.ok(html.includes('href="' + link + '"'), link);
    }
    for (const [label] of study.flow) assert.ok(html.includes(label), label);
    assert.ok(html.includes("Concept illustration"));
    assert.ok(html.includes(study.image));
    assert.ok(existsSync("public" + study.image));
    if (study.screen) {
      assert.ok(existsSync("public" + study.screen));
      assert.ok(html.includes(study.screen));
      assert.ok(html.includes(study.caption));
    } else {
      assert.doesNotMatch(html, /-screen\.webp|Product screen/);
    }
    assert.ok(html.includes("My contribution"));
  });
}
test("Direct aliases open the correct collection or recommendations", () => {
  assert.match(render("certifications"), /Verify credential/);
  assert.match(render("testimonials"), /<details class="dest-appendix" open=""/);
  assert.match(render("testimonials"), /Recommendations/);
});
