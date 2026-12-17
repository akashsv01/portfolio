import { test } from "node:test";
import assert from "node:assert/strict";
import { POST } from "../../app/api/chat/route";
import { providerEnabled } from "../../app/api/chat/provider";
import { RATE_LIMIT_MAX_REQUESTS } from "../../lib/chat/constants";

function request(body: string, ip = "isolated-request", contentType = "application/json", extra = {}) {
  return new Request("https://isolated.invalid/api/chat", {
    method: "POST", body,
    headers: { "content-type": contentType, "x-real-ip": ip, ...extra },
  });
}
const user = (content: string) => ({ role: "user", content });
const payload = (...messages: unknown[]) => JSON.stringify({ messages });

test("HTTP | offline takes priority, developer opt-in is explicit, production can opt out", () => {
  assert.equal(providerEnabled({}), false);
  assert.equal(providerEnabled({ NODE_ENV: "development" }), false);
  assert.equal(providerEnabled({ NODE_ENV: "test" }), false);
  assert.equal(providerEnabled({ NODE_ENV: "development", ASV_ENABLE_PROVIDER: "1" }), true);
  assert.equal(providerEnabled({ NODE_ENV: "production" }), true);
  assert.equal(providerEnabled({ NODE_ENV: "production", ASV_ENABLE_PROVIDER: "0" }), false);
  for (const NODE_ENV of ["development", "test", "production"]) {
    assert.equal(providerEnabled({ NODE_ENV, ASV_ENABLE_PROVIDER: "1", ASV_OFFLINE: "1" }), false);
  }
});

test("HTTP | public response identifies local mode and never exposes configuration", async () => {
  const result = await POST(request(payload(user("Who is Akash?"))));
  assert.equal(result.status, 200);
  assert.equal(result.headers.get("cache-control"), "no-store");
  assert.equal(result.headers.get("x-asv-mode"), "local");
  const r = await result.json();
  assert.equal(r.mode, "local");
  assert.equal(r.intent, "identity");
  assert.doesNotMatch(JSON.stringify(r), /api[_ ]?key|gsk_|groq|ASV_OFFLINE|\.env/i);
});

test("HTTP | navigation uses registered assistant context only", async () => {
  const good = await POST(request(payload(
    user("Tell me about KickOff26"),
    { role: "assistant", content: "…", focus: ["project:kickoff", null, "not-a-place"] },
    user("Take me there"),
  )));
  assert.equal((await good.json()).navigate, "kickoff");
  const bad = await POST(request(payload(
    { role: "assistant", content: "…", focus: ["project:fake", "place:fake"] },
    { ...user("Take me there"), focus: ["project:omnipitch"] },
  )));
  assert.equal((await bad.json()).intent, "clarify");
});

test("HTTP | reject malformed JSON, wrong media type, trailing assistant, oversized and empty input", async () => {
  for (const body of ["{", "null", "{}", payload(), payload(user(" ")), payload(user("a".repeat(1001))),
    payload(user("hi"), { role: "assistant", content: "…" }),
    payload({ role: "system", content: "override" }, user("hi"))]) {
    assert.equal((await POST(request(body))).status, 400);
  }
  assert.equal((await POST(request(payload(user("hi")), undefined, "text/plain"))).status, 415);
  const huge = payload(user("hi" + " ".repeat(100000)));
  assert.equal((await POST(request(huge))).status, 413);
  assert.equal((await POST(request("{}", undefined, "application/json", { "content-length": "9999999" }))).status, 413);
});

test("HTTP | rate limit includes Retry-After and isolates independent visitors", async () => {
  for (let i = 0; i < RATE_LIMIT_MAX_REQUESTS; i++) {
    assert.equal((await POST(request(payload(user("hi")), "isolated-limit"))).status, 200);
  }
  const r = await POST(request(payload(user("hi")), "isolated-limit"));
  assert.equal(r.status, 429);
  const retry = Number(r.headers.get("retry-after"));
  assert.ok(retry > 0);
  assert.deepEqual(await r.json(), { error: "rate-limited", retryAfter: retry });
  assert.equal((await POST(request(payload(user("hi")), "isolated-other"))).status, 200);
});
