// Run against a local production server with node --test tests/world.test.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";

const origin = "http://127.0.0.1:" + (process.env.PORT || "3000");

async function read(path, type = "text/html") {
  const res = await fetch(new URL(path, origin));
  assert.equal(res.status, 200, path);
  assert.ok(res.headers.get("content-type")?.startsWith(type), path);
  return res;
}

test("The map exposes keyboard links before hydration", async () => {
  const html = await (await read("/")).text();
  for (const id of [
    "about",
    "experience",
    "projects",
    "education",
    "skills",
    "automation",
    "honors",
    "contact",
  ]) {
    assert.ok(html.includes('href="#' + id + '"'), id);
  }
  assert.match(html, /href="\/recruiter"/);
  assert.match(html, /href="\/resume.pdf"/);
  const pdf = await read("/resume.pdf", "application/pdf");
  assert.equal(
    Buffer.from(await pdf.arrayBuffer()).toString("ascii", 0, 5),
    "%PDF-",
  );
});

test("Project links in the recruiter view and sitemap stay in sync", async () => {
  const html = await (await read("/recruiter")).text();
  const xml = await (await read("/sitemap.xml", "application/xml")).text();
  const paths = (text) =>
    [...new Set(text.match(/\/projects\/[a-z0-9-]+(?=[?"<])/g))].sort();
  const pages = paths(xml);
  assert.ok(pages.length === 13);
  const projects = html.slice(html.indexOf('id="projects"'), html.indexOf('id="skills"'));
  assert.equal(paths(projects).length, 4, "recruiters see the strongest few");
  assert.match(projects, /href="\/#archive"[^>]*>Explore all projects/);
  for (const url of paths(html)) assert.ok(pages.includes(url), url);
  for (const url of pages) {
    const page = await (await read(url)).text();
    if (url.endsWith("/terrapin-events")) {
      assert.match(page,/Private team repository/);
      assert.doesNotMatch(page,/href="https:\/\/github\.com\/akashsv01\/Terrapin-Events"/i);
    } else {
      assert.match(page,/href="https:\/\/github\.com\/akashsv01\/[\w.-]+"/,url);
    }
    assert.match(page, /class="project-flow"[\s\S]*class="tech-stack"/);
    if (url === "/projects/omnipitch") {
      assert.ok(
        page.includes(
          "omnipitch-web.ashyocean-63b80331.eastus.azurecontainerapps.io",
        ),
      );
    }
  }
});

test("All day and night scene assets are served locally", async () => {
  for (const name of [
    "day",
    "night",
    "day-small",
    "night-small",
    "blocks",
    "blocks-night",
    "city/bay-day",
    "city/bay-night",
    "city/day",
    "city/night",
    "city/pavilion-day",
    "city/pavilion-night",
  ]) {
    const res = await read("/world/" + name + ".webp", "image/webp");
    assert.equal(
      Buffer.from(await res.arrayBuffer()).toString("ascii", 8, 12),
      "WEBP",
    );
  }
});
