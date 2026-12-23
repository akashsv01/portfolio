/** Against an ASV_OFFLINE=1 production preview. npm run test:e2e */
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const root = "http://127.0.0.1:" + (process.env.PORT || "3042") + "/";
let browser;
before(async () => {
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL });
});
afterEach(async () => {
  for (const ctx of browser.contexts()) await ctx.close();
});
after(async () => {
  await browser?.close();
});
async function start(hash = "", opts = {}) {
  const p = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    ...opts,
  });
  p.setDefaultTimeout(8500);
  await p.goto(root + hash, { waitUntil: "networkidle" });
  return p;
}
const button = (p, name) => p.getByRole("button", { name });
const state = (p, name) =>
  p.locator('main[data-tour="' + name + '"]').waitFor();
const place = (p) => p.locator("main").getAttribute("data-location");

test("Direct Project City entry paints actual scenery with no pointer input, including reduced motion", async () => {
  for (const colorScheme of ["dark", "light"]) {
    const p = await start("#projects", {
      reducedMotion: "reduce",
      colorScheme,
    });
    await p.waitForFunction(() => {
      const c = document.querySelector(".cityCanvas");
      if (!c?.width) return false;
      const ctx = c.getContext("2d");
      const colors = new Set();
      for (let x = 2; x < 9; x++)
        for (let y = 2; y < 9; y++) {
          const [r, g, b, a] = ctx.getImageData(
            (c.width * x) / 10,
            (c.height * y) / 10,
            1,
            1,
          ).data;
          if (a === 255) colors.add([r, g, b].join());
        }
      return colors.size > 30;
    });
    await p.context().close();
  }
});
test("A dark phone only downloads its own island painting", async () => {
  const p = await start("", {
    viewport: { width: 390, height: 844 },
    isMobile: true,
    colorScheme: "dark",
  });
  const art = await p.evaluate(() =>
    performance
      .getEntriesByType("resource")
      .map((e) => new URL(e.name).pathname)
      .filter((name) => /^\/world\/(day|night)(-small)?\.webp$/.test(name)),
  );
  assert.deepEqual([...new Set(art)], ["/world/night-small.webp"]);
});

test("Desktop headline and both actions leave all eight pins clear", async () => {
  const p = await start();
  for (const [width, height] of [
    [1440, 900],
    [1366, 1024],
    [1280, 720],
    [1024, 768],
    [1920, 1080],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(850);
    const covered = await p.evaluate(() => {
      const rect = (e) => e.getBoundingClientRect();
      const items = [
        ...document.querySelectorAll(
          ".signature h1,.signature .pitch,.cta > *, .mini",
        ),
      ].map(rect);
      return [...document.querySelectorAll(".pin")]
        .filter((e) => {
          const a = rect(e);
          return items.some(
            (b) =>
              b.width &&
              b.right > a.left &&
              b.left < a.right &&
              b.top < a.bottom &&
              b.bottom > a.top,
          );
        })
        .map((e) => e.className);
    });
    assert.deepEqual(covered, [], width + " × " + height);
  }
});
test("A complete unskipped tour replays after refresh at Contact", async () => {
  const p = await start();
  await button(p, /Take a tour/).click();
  const stages = [
    "about",
    "experience",
    "projects",
    "skills",
    "education",
    "honors",
    "contact",
  ];
  const times = [];
  for (const [i, id] of stages.entries()) {
    const target = i
      ? p.locator(".tourDialogue .say .primary")
      : button(p, /^Explore The Vora Atlas/);
    const t = Date.now();
    await target.click();
    await state(p, "travelling");
    await state(p, "exploring");
    times.push(Date.now() - t);
    assert.equal(await place(p), id);
  }
  console.log("Unskipped tour times (ms)", times);
  await button(p, /^Finish the tour/).click();
  await state(p, "completed");
  await p.reload({ waitUntil: "networkidle" });
  assert.equal(await place(p), "contact");
  await button(p, /Retake tour or choose/).click();
  const again = button(p, /^Explore The Vora Atlas/);
  assert.match(await again.innerText(), /Retake tour/i);
  await again.click();
  await state(p, "travelling");
  assert.match(
    await p.locator(".tourDialogue .who").textContent(),
    /1\s*\/\s*7/,
  );
});
test("During a walk the theme, assistant, pause and refresh keep the right tour", async () => {
  const p = await start("#tours");
  await button(p, /^Explore The Vora Atlas/).click();
  await button(p, /Switch light/).click();
  await button(p, /^Ask ASV/).click();
  await state(p, "paused");
  await button(p, /Close ASV/).click();
  await state(p, "travelling");
  await button(p, /^Pause$/)
    .first()
    .click();
  await state(p, "paused");
  await p.reload({ waitUntil: "networkidle" });
  await state(p, "paused");
  await button(p, /Keep walking/).click();
  await state(p, "travelling");
  await button(p, /^More$/).click();
  await button(p, /Leave the tour/).click();
  await button(p, /Guided tours/).click();
  await button(p, /^Continue tour/).click();
  await state(p, "exploring");
  assert.equal(await place(p), "about");
});
test("Phone list and back navigation work without animation", async () => {
  const p = await start("#projects", {
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: "reduce",
  });
  const links = p.locator(".cityIndex a");
  assert.equal(await links.count(), 13);
  await p.locator('.cityIndex a[href="#omnipitch"]').tap();
  await p.locator(".interior .studio").waitFor();
  await p.goBack();
  await p.locator(".cityIndex").waitFor();
  assert.equal(await place(p), "projects");
  await p.goForward();
  await p.locator(".interior .studio").waitFor();
  assert.equal(await place(p), "omnipitch");
});
