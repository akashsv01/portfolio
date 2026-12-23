import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";

const root = "http://127.0.0.1:" + (process.env.PORT || 3042) + "/";
let browser;
before(async () => {
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL });
});
afterEach(async () => {
  for (const context of browser.contexts()) await context.close();
});
after(async () => browser?.close());

async function open(route = "", width = 1440, height = 900) {
  const p = await browser.newPage({
    viewport: { width, height },
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(8000);
  await p.goto(root + route, { waitUntil: "networkidle" });
  return p;
}

async function checkCopy(p) {
  const strings = await p.evaluate(() =>
    [
      document.title,
      document.querySelector("meta[name=description]")?.content,
      document.body.innerText,
      ...Array.from(
        document.querySelectorAll("[aria-label],[alt],[title],[placeholder]"),
      ).flatMap((n) =>
        ["aria-label", "alt", "title", "placeholder"].map((k) =>
          n.getAttribute(k),
        ),
      ),
    ].join("\n"),
  );
  assert.doesNotMatch(
    strings,
    /r[ée]sum[ée]\b(?<!resume)|\b(?:claude|gemini|selected)\b|\b(?:backend|repositories)\/\S+\.py|doc:project:/iu,
    p.url(),
  );
}
test("Each city name, exhibit, case, source and report resolves to the same work", async () => {
  const p = await open("#projects");
  const cards = p.locator(".plate:not(.yield)");
  await p.waitForFunction(
    () => document.querySelectorAll(".plate:not(.yield)").length === 13,
  );
  const addresses = await cards.evaluateAll((ns) =>
    ns.map((n) => [
      n.dataset.project,
      n.getAttribute("aria-label").split(",")[0],
    ]),
  );
  assert.equal(new Set(addresses.map(([id]) => id)).size, 13);
  const sources = new Set();
  for (const [id, name] of addresses) {
    await p.locator('[data-project="' + id + '"]').click();
    const article = p.locator(".interior");
    await article.waitFor();
    assert.equal(await article.locator("h2").first().innerText(), name);
    await checkCopy(p);
    const link = article.locator(".project-actions a.primary").first();
    assert.equal(await link.getAttribute("href"), "/projects/" + id);
    const verify = async () => {
      const actions = p.locator(".project-actions");
      const urls = await actions
        .locator("a")
        .evaluateAll((ns) =>
          ns
            .map((a) => a.href)
            .filter((s) => s.startsWith("https://github.com/")),
        );
      if (id === "terrapin-events") {
        assert.equal(urls.length, 0);
        assert.match(await actions.innerText(), /private team repository/i);
        return "private";
      }
      for (const url of urls)
        assert.match(
          url,
          /^https:\/\/github\.com\/akashsv01\/[\w.-]+(?:\/blob\/[0-9a-f]{40}\/[\w.%/ -]+\.pdf)?$/,
        );
      const main = urls.filter((url) => !url.includes("/blob/"));
      assert.equal(main.length, 1, id);
      return main[0];
    };
    const repo = await verify();
    sources.add(repo);
    await link.click();
    await p.locator("main.project-story").waitFor();
    assert.equal(await p.locator("h1").innerText(), name);
    assert.equal(await verify(), repo);
    await checkCopy(p);
    await p.getByRole("link", { name: "Back to Project City" }).click();
    await p.locator('main[data-location="projects"]').waitFor();
    assert.equal(new URL(p.url()).hash, "#projects");
    await p.waitForFunction(
      () => document.querySelectorAll(".plate:not(.yield)").length === 13,
    );
  }
  assert.equal(sources.size, 13);
});
test("The event queue handles promotion, additional seats and reset", async () => {
  const p = await open("#terrapin-events");
  const queue = p.locator(".seatQueue");
  const booked = () => queue.locator('[data-seat="booked"]').allInnerTexts();
  assert.deepEqual(await booked(), ["1"]);
  await queue.getByText("Cancel #1").click();
  assert.deepEqual(await booked(), ["2"]);
  await queue.getByText("Add a seat").click();
  assert.deepEqual(await booked(), ["2", "3"]);
  assert.match(await queue.getByRole("status").innerText(), /47 waiting/);
  await queue.getByText("Reset").click();
  assert.deepEqual(await booked(), ["1"]);
});
test("Reading surfaces make skills, events and recruiter navigation directly available", async () => {
  const p = await open("#skills");
  const directory = p.locator(".techDirectory");
  await directory.waitFor();
  const visible = await directory.innerText();
  for (const word of [
    "Python",
    "Django",
    "PostgreSQL",
    "Kubernetes",
    "Cisco IOS XR",
    "Playwright",
  ])
    assert.ok(visible.includes(word), word);
  assert.equal(await directory.locator("details,select").count(), 0);
  await checkCopy(p);
  await p.goto(root + "#honors");
  const events = p.locator(".eventSpread");
  assert.match(await events.innerText(), /DevFest DC.*Finalist/s);
  assert.match(
    await events.innerText(),
    /Microsoft Premier League Hackathon.*OmniPitch.*LinkedIn post/s,
  );
  assert.doesNotMatch(await events.innerText(), /Participant|Top 3/);
  assert.equal(
    await events.locator('a[href*="linkedin.com/posts/"]').count(),
    2,
  );
  await p.goto(root + "#contact");
  const form = p.locator("#contact-form");
  for (const field of ["Name", "Email", "Message"])
    assert.ok(await form.getByLabel(field).isVisible(), field);
  await p.goto(root + "#recruiter");
  await p.locator(".profileNav").waitFor();
  await checkCopy(p);
  for (const section of [
    "Experience",
    "Skills",
    "Education",
    "Certifications",
    "Awards",
    "Hackathons",
    "Recommendations",
    "Contact",
    "Projects",
  ]) {
    const jump = p
      .locator(".profileNav")
      .getByRole("button", { name: section });
    await jump.click();
    assert.equal(
      await p.evaluate(() => document.activeElement.id),
      await jump.getAttribute("aria-controls"),
    );
  }
  await p.locator('.profileFeature a[href*="omnipitch"]').click();
  await p.getByRole("link", { name: "Back to Recruiter View" }).first().click();
  await p.locator(".profileReader").waitFor();
  await p.waitForFunction(() => {
    const box = document.querySelector("#project-omnipitch").getBoundingClientRect();
    return box.top >= 0 && box.top < innerHeight / 2;
  });
  await checkCopy(p);
});
test("ASV.ai stays left and keeps context across a case study without moving on a mention", async () => {
  const p = await open();
  const fab = p.getByRole("button", { name: /Ask ASV/ });
  const box = await fab.boundingBox();
  assert.ok(box.x < 100 && box.y > 780);
  await fab.click();
  const ask = async (q) => {
    const input = p.getByLabel("Ask about Akash");
    await input.fill(q);
    await input.press("Enter");
    await p.waitForFunction(
      (q) =>
        document.querySelector(".exchange:last-of-type .asked")?.textContent ===
        q,
      q,
    );
    return p.locator(".exchange .answer").last().innerText();
  };
  assert.match(await ask("Tell me about Terrapin Events"), /waitlist/i);
  assert.equal(new URL(p.url()).hash, "");
  await p
    .getByRole("button", { name: /Terrapin Events/ })
    .first()
    .click();
  await p.locator(".project-actions a.primary").click();
  await p.locator("main.project-story").waitFor();
  await fab.click();
  assert.equal(await p.locator(".exchange").count(), 1);
  assert.match(await ask("What did Akash contribute?"), /registration/i);
  await checkCopy(p);
  await p.keyboard.press("Escape");
  assert.equal(await fab.getAttribute("aria-expanded"), "false");
});

test("On narrow screens the case study title, actions and content fit without horizontal scrolling", async () => {
  const p = await open("#projects", 390, 844);
  const links = p.locator(".cityIndex a");
  await links.first().waitFor();
  const ids = await links.evaluateAll((nodes) =>
    nodes.map((link) => link.hash.slice(1)),
  );
  assert.equal(ids.length, 13);
  for (const slug of ids) {
    await p.goto(root + "projects/" + slug, { waitUntil: "domcontentloaded" });
    await p.locator(".project-bar .asvSlot button").waitFor();
    await p.evaluate(() => document.fonts.ready);
    assert.equal(
      await p.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      ),
      0,
      slug,
    );
    const width = await p.locator("h1").evaluate((el) => el.offsetWidth);
    assert.ok(width >= 320, "Title should use the available width on " + slug);
  }
});
