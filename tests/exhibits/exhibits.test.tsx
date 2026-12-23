// Run with node --import tsx --test tests/exhibits/exhibits.test.tsx
import "../css";
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { Interior } from "../../components/world/interiors/Interior";
import { places, project } from "../../lib/world";
import { studies } from "../../lib/studies";
import { toolsIn } from "../../lib/technology";
import { experiences } from "../../lib/data";
import { certifications } from "../../lib/certifications";
import { painted } from "../../lib/destinations";
import ProjectStory from "../../components/world/ProjectStory";

const districts = places.filter((place) => place.id !== "projects");
const projects = studies;

function render(place: string, night = false) {
  const p = project(place);
  return renderToStaticMarkup(
    <Interior
      place={place}
      night={night}
      origin={{ x: 100, y: 100 }}
      content={p ? null : <p>Supplemental material</p>}
      onBack={() => {}}
    />,
  );
}

test("One shared layout covers seven island destinations and all thirteen projects", () => {
  assert.equal(districts.length, 7);
  assert.equal(projects.length, 13);
  for (const key of [...districts.map((d) => d.id), ...projects.map((p) => p.slug)]) {
    const html = render(key);
    assert.match(html, /class="interior destination open"/);
    assert.match(html, /class="interiorBar"/);
    assert.match(html, /aria-label="Back to (the island|Project City)"/);
    assert.doesNotMatch(html, /class="closeRoom"/);
    assert.match(html, /aria-label="Next (project|destination), /);
    assert.match(html, /aria-current="page"/);
    assert.doesNotMatch(html, /roomArt|wallL|wallR|flowWall|NaN|undefined/);
  }
});

test("The skills directory opens directly without intermediate tabs",()=>{
  const directory=render("skills");
  assert.match(directory,/Supplemental material/);
  assert.doesNotMatch(directory,/dest-appendix|Technical domains/);
});
for (const { id } of districts.filter(p=>p.id!=="skills")) {
  test(id + " keeps registered object coordinates and a selected landmark across themes", () => {
    const day = render(id);
    const night = render(id, true);
    assert.ok(day.includes('src="/world/day.webp"'));
    assert.ok(night.includes('src="/world/night.webp"'));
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
    for (const link of [study.source, study.reportURL, "/projects/" + study.slug, study.demo].filter(Boolean)) {
      assert.ok(html.includes('href="' + link + '"'), link);
    }
    if (study.privateRepo) {
      assert.match(html,/Private team repository/);
      assert.ok(!html.includes(study.url));
    }
    for (const [label] of study.flow) assert.ok(html.includes(label), label);
    assert.ok(html.includes("Concept illustration"));
    const studio = painted[study.slug];
    assert.ok(html.includes(studio ? studio.art.night : study.image));
    assert.match(html, /class="project-lead"[\s\S]*class="project-problem"[\s\S]*class="project-walkthrough"[\s\S]*class="tech-stack"[\s\S]*class="project-notes"[\s\S]*class="project-related"/);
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
test("Every case study follows the same order and names its architecture", () => {
  for (const study of studies) {
    const html = renderToStaticMarkup(<ProjectStory p={study} />);
    const order = ["project-cover", "project-problem", "project-walkthrough", "tech-stack", "My contribution", "project-related"].map((part) => html.indexOf(part));
    assert.ok(order.every((at, i) => at > (order[i - 1] ?? -1)), study.name + " " + order);
    for (const name of toolsIn(study.slug)) assert.ok(html.includes(name.replaceAll("&", "&amp;")), study.name + " " + name);
  }
});
test("Direct aliases open the correct collection or recommendations", () => {
  assert.match(render("certifications"), /id="certifications"[\s\S]*Verify credential/);
  assert.match(render("testimonials"), /id="testimonials"[\s\S]*Recommendations/);
});
test("District pages show their content without dropdowns", () => {
  for (const { id } of districts) assert.doesNotMatch(render(id), /<details|<summary/, id);
  assert.match(render("contact"), /Supplemental material/);
  const work = render("experience");
  for (const job of experiences)
    for (const point of job.points) assert.ok(work.includes(point.replaceAll("&", "&amp;")), point);
  const honors = render("honors");
  for (const c of certifications) {
    assert.ok(honors.includes(c.credentialUrl), c.name);
    assert.ok(honors.includes(c.issued), c.name);
  }
  assert.doesNotMatch(honors, /expire/i);
});
