/**
 * Deliberately excluded from *.test.ts. Use only for an independently verified
 * free account. This process does not load any files containing credentials.
 */
import { providerOptions } from "../../app/api/chat/provider";
import { clearCache, serve } from "../../lib/assistant/serve";
import type { Turn } from "../../lib/assistant/engine";

type Probe = {
  prompt: string;
  source: string;
  required: RegExp[];
  forbidden?: RegExp;
  target?: string;
  local?: boolean;
};

// Held out of deterministic and mock suites. Check the answer and the selected
// detail, not just HTTP success. No visitor conversations are replayed.
const cases: Probe[][] = [
  [
    { prompt: "Explain the architecture behind the course planner.", source: "project:terp", required: [/FastAPI/, /course schedules/i, /dashboard/i] },
    { prompt: "Which parts did he personally deliver?", source: "project:terp", required: [/Solo/, /Vercel/, /Render/] },
    { prompt: "Compare it with the broadcast studio.", source: "project:omnipitch", required: [/OmniPitch/, /TerpPlanner/, /Team project/], local: true },
    { prompt: "Enter the second one.", source: "project:omnipitch", required: [/OmniPitch/], target: "omnipitch", local: true },
  ],
  [
    { prompt: "Describe the technology stack for the patient records healthcare platform.", source: "project:healthcare", required: [/PostgreSQL/, /Neo4j/, /MongoDB/] },
    { prompt: "What was the individual contribution there?", source: "project:healthcare", required: [/team/i, /containerized/], forbidden: /solo project/i },
  ],
  [
    { prompt: "Explain the results for the multimodal phishing classifier.", source: "project:phishing", required: [/99\.45%/, /project dataset/, /remains unknown/] },
    { prompt: "Was it a solo effort or shared work?", source: "project:phishing", required: [/UMD team/, /76,346/], forbidden: /solo project/i },
  ],
  [
    { prompt: "Describe the architecture behind the voice check-in.", source: "project:tidewell", required: [/FastAPI/, /transcription/i, /notifications/i] },
    { prompt: "What outcomes were measured?", source: "project:tidewell", required: [/Clinical effectiveness has not been evaluated/i] },
  ],
];

async function main() {
  if (!process.argv.includes("--confirmed-free")) {
    console.log("LIVE SKIPPED | zero calls. Free usage has not been confirmed.");
    return;
  }
  const options = providerOptions();
  if (!options.provider) {
    console.log("LIVE SKIPPED | no eligible provider. Zero calls.");
    return;
  }
  clearCache();
  const counts = { model: 0, local: 0, cache: 0, passed: 0, failed: 0 };
  for (const [group, probes] of cases.entries()) {
    const history: Turn[] = [];
    for (const [step, probe] of probes.entries()) {
      history.push({ role: "user", content: probe.prompt });
      const r = await serve(history, options);
      history.push({ role: "assistant", content: r.answer, focus: r.focus });
      counts[r.mode]++;
      const ok = r.mode === (probe.local ? "local" : "model") && !r.notice &&
        r.sources.includes("doc:" + probe.source) && r.navigate === probe.target &&
        probe.required.every((re) => re.test(r.answer)) && !probe.forbidden?.test(r.answer);
      counts[ok ? "passed" : "failed"]++;
      console.log("LIVE", group + 1, step + 1, r.mode, ok ? "PASS" : "FAIL");
      if (!ok) process.exitCode = 1;
      if (r.notice === "rate-limited" || r.notice === "provider-error" || r.notice === "timeout") {
        console.log("LIVE stopped after provider failure", counts);
        return;
      }
    }
  }
  console.log("LIVE", counts);
}
main().catch(() => {
  console.error("LIVE stopped. No provider error details are logged.");
  process.exitCode = 1;
});
