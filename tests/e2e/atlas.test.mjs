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

async function open(route = "", width = 1440, height = 900, options = {}) {
  const p = await browser.newPage({
    viewport: { width, height },
    reducedMotion: "reduce",
    ...options,
  });
  p.setDefaultTimeout(8000);
  await p.goto(root + route, { waitUntil: "domcontentloaded" });
  await p.waitForTimeout(700);
  return p;
}
const names = ["About", "Experience", "Projects", "Intelligence Lab", "Skills", "Education", "Achievements", "Contact"];

test("Every destination is in the header or one labelled menu at every width", async () => {
  await Promise.all(
    [360, 390, 768, 1024, 1280, 1366, 1440, 1920].map(async (width) => {
      const p = await open("#experience", width, 800);
      const menu = p.getByRole("button", { name: "Menu", exact: true });
      let nav = p.getByRole("navigation", { name: "Destinations", exact: true });
      if (await menu.isVisible()) {
        await menu.click();
        nav = p.getByRole("navigation", { name: "All destinations" });
        await nav.waitFor();
      }
      for (const name of names)
        assert.ok(await nav.getByRole("link", { name: new RegExp("^" + name) }).first().isVisible(), width + " " + name);
      const overflow = await p.evaluate(() => {
        const header = document.querySelector(".worldHeader");
        const right = Math.max(...[...header.querySelectorAll("a, button")].map((e) => e.getBoundingClientRect().right));
        return { page: document.documentElement.scrollWidth - innerWidth, header: right - innerWidth };
      });
      assert.ok(overflow.page <= 0 && overflow.header <= 0, width + " " + JSON.stringify(overflow));
    }),
  );
});

test("Recommendations move by button, name and arrow key without autoplay", async () => {
  const p = await open("#testimonials");
  const region = p.locator(".voices");
  const at = () => region.locator('.voices-people [aria-current="true"] strong').innerText();
  const shown = () =>
    p.evaluate(() => {
      const track = document.querySelector(".voices-track");
      return Math.round(track.scrollLeft / track.clientWidth);
    });
  const first = await at();
  await region.getByRole("button", { name: /next/i }).click();
  await p.waitForTimeout(300);
  assert.notEqual(await at(), first);
  assert.equal(await shown(), 1);
  await region.locator(".voices-track").focus();
  await p.keyboard.press("ArrowRight");
  await p.waitForTimeout(300);
  assert.equal(await shown(), 2);
  await region.getByRole("button", { name: new RegExp(first) }).click();
  await p.waitForTimeout(300);
  assert.equal(await shown(), 0);
  await p.waitForTimeout(1500);
  assert.equal(await shown(), 0);
});

test("Certificates open in a viewer and close with Escape", async () => {
  const p = await open("#honors");
  await p.locator(".dest-awards").waitFor();
  const headings = await p.locator(".destination h3").allInnerTexts();
  const order = ["Certifications", "Academic awards", "Hackathons"].map((h) => headings.indexOf(h));
  assert.ok(order[0] >= 0 && order[0] < order[1] && order[1] < order[2], headings.join());
  const open1 = p.locator(".certificate button").first();
  await open1.click();
  const image = p.locator("dialog[open] img");
  await image.waitFor();
  assert.ok((await image.boundingBox()).height > 500, "large enough to read");
  await p.keyboard.press("Escape");
  assert.equal(await p.locator("dialog[open]").count(), 0);
});

test("The Intelligence Lab reads in order and its odds respond to the keyboard", async () => {
  const p = await open("#automation");
  assert.deepEqual(
    (await p.locator("[id^=lab-] h3").allInnerTexts()).map((t) => t.trim()),
    ["Intelligent automation", "Agentic systems", "Explainable intelligence", "Conversational AI", "Multimodal systems", "Real-time intelligence", "Engineering reliable intelligence"],
  );
  const odds = p.locator(".lab-odds dd").first();
  const before = await odds.innerText();
  await p.locator(".lab-odds input").focus();
  for (let i = 0; i < 4; i++) await p.keyboard.press("ArrowRight");
  assert.notEqual(await odds.innerText(), before);
  assert.match(await p.locator("#lab-automation").innerText(), /synthetic example/i);
});

test("Project City shows its ground before the full artwork arrives", async () => {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  await p.route(/city\/(bay-)?(day|night)\.webp/, () => {});
  await p.goto(root + "#projects", { waitUntil: "domcontentloaded" });
  await p.waitForTimeout(2000);
  const drawn = await p.evaluate(() => {
    const c = document.querySelector(".cityCanvas");
    return c.getContext("2d").getImageData(c.width / 2, c.height / 2, 1, 1).data[3];
  });
  assert.equal(drawn, 255);
  assert.match(await p.locator(".cityTitle").innerText(), /Discover my engineering projects across the city\./);
});

test("A new destination starts at the top and names itself once", async () => {
  const p = await open("#experience", 390, 844);
  await p.evaluate(() => window.scrollTo(0, 1200));
  await p.getByRole("link", { name: /^Next destination/ }).click();
  await p.waitForTimeout(900);
  assert.ok((await p.evaluate(() => scrollY)) < 20);
  assert.match(await p.title(), /The Vora Atlas/);
});

test("Recruiter sections stay on one line each and all projects are a link away", async () => {
  await Promise.all(
    [360, 390, 768, 800, 929, 1024, 1280, 1366, 1440, 1536, 1811, 1920, 2560].map(async (width) => {
      const p = await open("recruiter", width, 900);
      const state = await p.locator(".profileNav").evaluate((nav) => {
        const links = [...nav.querySelectorAll("a")];
        return {
          split: links.filter((a) => {
            const text = document.createRange();
            text.selectNodeContents(a);
            return new Set([...text.getClientRects()].map((r) => Math.round(r.top))).size > 1;
          }).map((a) => a.textContent),
          rows: new Set(links.map((a) => Math.round(a.getBoundingClientRect().top))).size,
          wide: document.documentElement.scrollWidth > innerWidth,
        };
      });
      assert.deepEqual(state.split, [], width + " px");
      assert.ok(!state.wide, width + " px overflows");
      if (width >= 1024) assert.equal(state.rows, 1, width + " px rows");
    }),
  );
  const p = await open("recruiter");
  assert.equal(await p.locator("[id]").evaluateAll((all) => all.length - new Set(all.map((e) => e.id)).size), 0, "unique ids");
  await p.getByRole("link", { name: "Explore all projects" }).click();
  await p.getByRole("heading", { name: "Project directory" }).waitFor();
});
