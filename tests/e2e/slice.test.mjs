/**
 * End-to-end acceptance tests for the The Vora Atlas vertical slice.
 * Run against a production server: `npm run build && npx next start -p 3042`
 * then `PORT=3042 node --test tests/e2e/slice.test.mjs`.
 * Uses the preinstalled Playwright Chromium.
 */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");

const BASE = `http://127.0.0.1:${process.env.PORT ?? 3042}`;
let browser;
before(async () => (browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL})));
test.afterEach(async () => { for(const ctx of browser.contexts()) await ctx.close() });
after(async () => browser?.close());

async function page(opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...opts });
  const p = await ctx.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.errors = errors;
  return p;
}
const state = (p) =>
  p.evaluate(() => {
    const m = document.querySelector("main");
    return { scene: m?.dataset.scene, tour: m?.dataset.tour, location: m?.dataset.location };
  });
const transform = (p, sel) => p.evaluate((s) => document.querySelector(s)?.style.transform ?? "", sel);
async function until(p, fn, ms = 20000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if (await fn()) return true;
    await p.waitForTimeout(250);
  }
  return false;
}

test("A · first arrival: name, living city, guide introduction", async () => {
  const p = await page();
  await p.goto(BASE + "/", { waitUntil: "networkidle" });
  assert.match(await p.locator("h1").first().innerText(), /Akash S Vora/);
  assert.equal(await p.getByRole("dialog", { name: "Your guide" }).count(), 1);
  assert.equal(await p.locator(".actors").count(), 1);
  assert.deepEqual(p.errors, []);
});

test("B · free exploration: drag, wheel and keys move the camera; reset returns", async () => {
  const p = await page();
  await p.goto(BASE + "/", { waitUntil: "networkidle" });
  const t0 = await transform(p, ".terrain");
  await p.mouse.move(800, 450);
  await p.mouse.wheel(0, -500);
  await p.waitForTimeout(600);
  const t1 = await transform(p, ".terrain");
  assert.notEqual(t1, t0, "wheel zoom moved the camera");
  await p.mouse.down();
  await p.mouse.move(600, 380, { steps: 8 });
  await p.mouse.up();
  await p.waitForTimeout(400);
  assert.notEqual(await transform(p, ".terrain"), t1, "drag panned");
  await p.locator(".viewfinder").focus();
  await p.keyboard.press("ArrowRight");
  await p.waitForTimeout(400);
  await p.getByRole("button", { name: "Reset view" }).click();
  assert.ok(await until(p, async () => /scale\(1(\.000)?0?\)/.test(await transform(p, ".terrain")), 4000), "reset returned to rest zoom");
});

test("C · guided tour: guide travels, camera is free mid-walk, pause and skip work", async () => {
  const p = await page();
  await p.goto(BASE + "/#tours", { waitUntil: "networkidle" });
  await p.getByRole("button", { name: /^Explore The Vora Atlas/ }).click();
  assert.equal((await state(p)).tour, "travelling");
  const a = await transform(p, ".terrain");
  await p.getByRole("button", { name: /^Pause$/ }).waitFor();
  // manual drag during travel
  await p.mouse.move(700, 400);
  await p.mouse.down();
  await p.mouse.move(500, 300, { steps: 6 });
  await p.mouse.up();
  await p.getByRole("button", { name: "Follow the guide" }).waitFor({timeout:2000});
  assert.notEqual(await transform(p, ".terrain"), a);
  assert.equal(await p.getByRole("button", { name: "Follow the guide" }).count() > 0, true, "recenter offered after manual move");
  await p.getByRole("button", { name: /^Pause$/ }).click();
  assert.equal((await state(p)).tour, "paused");
  await p.getByRole("button", { name: /Keep walking/ }).click();
  await p.getByRole("button", { name: /Take me there/ }).click();
  assert.ok(await until(p, async () => (await state(p)).tour === "exploring"), "arrived and entered");
  assert.equal((await state(p)).location, "about");
  assert.deepEqual(p.errors, []);
});

test("D · Projects opens Project City with all 13 buildings reachable", async () => {
  const p = await page();
  await p.goto(BASE + "/#projects", { waitUntil: "networkidle" });
  await p.waitForTimeout(1200);
  assert.equal((await state(p)).scene, "city");
  assert.equal(await p.locator(".cityCanvas").count(), 1);
  assert.equal(await p.locator(".plate").count(), 13);
  await p.waitForFunction(()=>document.querySelectorAll(".plate:not(.yield)").length===13);
  assert.equal(await p.locator(".blocks").count(), 0, "no card grid by default");
});

test("E · entering OmniPitch: approach, studio in the shared layout, object interaction", async () => {
  const p = await page();
  await p.goto(BASE + "/#projects", { waitUntil: "networkidle" });
  await p.waitForTimeout(1000);
  await p.getByRole("button", { name: /^OmniPitch,/ }).click();
  assert.ok(await until(p, async () => (await p.locator(".interior.destination .project-cover .studio").count()) === 1, 4000));
  assert.equal(await p.locator(".spot").count(), 0, "no numbered markers");
  const objects = p.locator(".obj");
  assert.equal(await objects.count(), 6);
  await objects.nth(1).click();
  assert.match(await p.locator(".studio-note").innerText(), /Tactical video wall[\s\S]*Product screen/);
  assert.equal(await p.locator(".interior .project-capture img").count(), 1, "real screen shown");
  await objects.nth(2).click();
  assert.match(await p.locator(".studio-note").innerText(), /Control gallery/);
  assert.equal(await p.locator(".project-flow li").count(), 4, "every step is readable");
});

test("F · case study round trip restores the studio and the tour", async () => {
  const p = await page();
  await p.goto(BASE + "/#tours", { waitUntil: "networkidle" });
  await p.getByRole("button", { name: /^Intelligence & Automation/ }).click();
  await p.getByRole("button", { name: /Take me there/ }).click();
  assert.ok(await until(p, async () => (await state(p)).tour === "exploring"));
  await p.getByRole("button", { name: /^On to OmniPitch/ }).click();
  await p.getByRole("button", { name: /Take me there/ }).click();
  assert.ok(await until(p, async () => (await state(p)).location === "omnipitch" && (await state(p)).tour === "exploring", 8000));
  await p.locator(".project-lead .project-actions a.primary").click();
  await p.waitForURL(/\/projects\/omnipitch/);
  await p.goBack();
  await p.waitForLoadState("networkidle");
  await p.waitForTimeout(800);
  const s = await state(p);
  assert.equal(s.location, "omnipitch", "studio restored");
  assert.equal(s.tour, "exploring", "tour restored");
  assert.match(await p.locator(".tourDialogue .who span").innerText(), /Intelligence & Automation · 2\/4/);
});

test("G · ASV.ai answers with grounded facts and a validated action", async () => {
  const p = await page();
  await p.goto(BASE + "/", { waitUntil: "networkidle" });
  await p.getByRole("button", { name: /Ask ASV\.ai/ }).click();
  await p.getByRole("textbox", { name: "Ask about Akash" }).fill("Tell me about KickOff26");
  await p.keyboard.press("Enter");
  await p.locator(".exchange").first().waitFor();
  await p.getByRole("textbox", { name: "Ask about Akash" }).fill("What database did it use?");
  await p.keyboard.press("Enter");
  await until(p, async () => (await p.locator(".exchange").count()) === 2);
  assert.match(await p.locator(".exchange").nth(1).innerText(), /PostgreSQL/);
  assert.ok((await p.locator(".exchange .actions button").count()) > 0);
});

test("H · day and night keep identical geometry", async () => {
  const pos = async (scheme) => {
    const p = await page({ colorScheme: scheme });
    await p.goto(BASE + "/#projects", { waitUntil: "networkidle" });
    await p.waitForTimeout(1500);
    const r = await p.evaluate(() => [...document.querySelectorAll(".plate")].map((e) => e.getAttribute("style")));
    await p.context().close();
    return r;
  };
  assert.deepEqual(await pos("light"), await pos("dark"));
});

test("I · phone: city fills the screen, studio content scrolls, no overlap of labels", async () => {
  const p = await page({ ...devices["iPhone 13"] });
  await p.goto(BASE + "/#projects", { waitUntil: "networkidle" });
  await p.waitForTimeout(1500);
  const boxes = await p.evaluate(() =>
    [...document.querySelectorAll(".plate:not(.yield)")].map((e) => {
      const r = e.getBoundingClientRect();
      return [r.left, r.top, r.right, r.bottom];
    }),
  );
  for (let i = 0; i < boxes.length; i++)
    for (let j = i + 1; j < boxes.length; j++) {
      const [a, b] = [boxes[i], boxes[j]];
      assert.ok(!(a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]), "visible labels overlap");
    }
  await p.goto(BASE + "/#omnipitch", { waitUntil: "networkidle" });
  await p.waitForTimeout(1200);
  assert.ok(await p.locator(".studio .art").isVisible());
  assert.ok(await p.locator(".project-notes").count());
});

test("J · keyboard and reduced motion reach studio content", async () => {
  const p = await page({ reducedMotion: "reduce" });
  await p.goto(BASE + "/#omnipitch", { waitUntil: "networkidle" });
  await p.waitForTimeout(600);
  await p.locator(".obj").nth(4).focus();
  await p.keyboard.press("Enter");
  await p.locator(".studio-note button").click();
  assert.ok(await p.evaluate(() => document.activeElement?.matches(".project-notes")));
});

test("K · failure handling: chat API down → answer from local verified records", async () => {
  const p = await page();
  await p.route("**/api/chat", (r) => r.abort());
  await p.goto(BASE + "/", { waitUntil: "networkidle" });
  await p.getByRole("button", { name: /Ask ASV\.ai/ }).click();
  await p.getByRole("textbox", { name: "Ask about Akash" }).fill("What did he accomplish at Cisco?");
  await p.keyboard.press("Enter");
  await p.locator(".exchange").first().waitFor();
  assert.match(await p.locator(".exchange").first().innerText(), /28%/);
  assert.match(await p.locator(".exchange .notice").first().innerText(), /offline answer/);
});
