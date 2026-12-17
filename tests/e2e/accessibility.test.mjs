/** Local Chrome checks. Set BROWSER_CHANNEL=chrome or install Playwright Chromium. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const host = "http://127.0.0.1:" + (process.env.PORT || "3042") + "/";
test("WCAG A and AA automation on the map, exhibits, recruiter and project reading routes", async () => {
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL,
  });
  const report = [];
  try {
    for (const [page, width, height, dark] of [
      ["", 1440, 900],
      ["", 1440, 900, true],
      ["#projects", 1440, 900],
      ["#experience", 1440, 900],
      ["#skills", 1440, 900],
      ["#kickoff", 1440, 900],
      ["", 390, 844],
      ["#projects", 390, 844, true],
      ["#omnipitch", 390, 844],
      ["", 720, 450],
      ["recruiter", 1440, 900],
      ["projects/omnipitch", 1440, 900],
    ]) {
      const p = await browser.newPage({
        viewport: { width, height },
        colorScheme: dark ? "dark" : "light",
        reducedMotion: "reduce",
      });
      await p.goto(host + page, { waitUntil: "networkidle" });
      await p.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
      const info = await p.evaluate(async () => {
        const results = await window.axe.run({
          runOnly: {
            type: "tag",
            values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
          },
        });
        return {
          review: results.incomplete.map((v) => v.id),
          violations: results.violations.map((v) => [
            v.id,
            v.nodes.map((n) => n.target),
          ]),
        };
      });
      console.log(
        page || "home",
        width,
        dark ? "dark" : "light",
        "manual review",
        info.review.join(","),
      );
      if (info.violations.length) report.push([page, width, info.violations]);
      await p.context().close();
    }
    assert.deepEqual(report, []);
  } finally {
    await browser.close();
  }
});
