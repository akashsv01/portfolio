# ASV.ai concierge design and evaluation

**Design for review · 15 December 2026 · baseline `c23ab88`**

The visitor should be able to ask about a project, establish what Akash built, compare it with another project, pick one for a particular hiring criterion and visit it. Every factual answer should carry the records that support it. Only a clear request to move should set `navigate`.

## December 16 outcome

The deterministic evaluation passed all 129 cases. Additional tests cover each of twelve projects and all 132 ordered project pairs, including first and second references, authorship, ambiguous instructions and follow-up navigation. Service tests exercise typed public records with simulated provider choices, invalid data, rate limiting, cancellation, timeout, cache separation and disconnection. The route rejects malformed input.

The local production UI answered 31 scripted questions with the provider disabled. Twenty-nine responses had record references. Two privacy and configuration refusals had none. The six-turn football comparison retained the selected project through database and attribution questions, compared it with OmniPitch and opened KickOff26 for backend engineering. A second pass verified that asking about an invented dollar figure now returns an explicit evidence limit. See the review pack’s `assistant/answers.json` for the questions and responses.

No live provider calls were made. Free usage was unconfirmed. The separate opt-in probes in `tests/assistant/live.ts` remain unexecuted. A live response rate or quality score cannot be inferred from these tests.

## What the baseline actually did

These checks ran in isolated Node processes against the assistant modules and in-memory Web requests. They did not use the running site. No browser, app build or external model was involved.

| Check | Observed result |
| --- | --- |
| Existing deterministic evaluation | 129/129 passed across 13 areas. Eleven factual replies had no source IDs. Four replies suggested an exact question the visitor had already asked. |
| Existing service suite | 10/10 passed, including the local path and mocked success, error, timeout, refusal and cache cases. |
| All 12 projects | After a named introduction, all 12 returned the project’s architecture and contribution details. “Take me there” set the correct navigation target in 0/12 cases. |
| Every ordered pair of distinct projects | 132/132 comparisons preserved the requested pair. After a direct comparison, “What was his contribution to the second one?” selected the right project in 0/132 cases. |
| World registry | Explicit requests reached 8/8 island sites and 11/12 project buildings. “Medical center” triggered the privacy rule. Five of six named tours selected the correct route. Selected engineering started Island tour. |
| Request handling | Malformed JSON, missing messages and an assistant-only history returned 400. A greeting returned 200. The rate limiter returned 429 with a positive Retry-After. A trailing assistant message, a plain-text body containing JSON and a greeting padded with 100,000 spaces all returned 200. |
| Separate synthetic provider probes | A fictitious customer count appeared with a real project citation after the supplied citation failed validation. An unrelated real project and an unsafe suggestion passed through. A subsequent question forwarded prior text, even after a refusal. Disjoint project pairs shared a cached recommendation. Timing out left the underlying request without an abort signal. |
| Live model | **Unverified.** A local provider entry exists. Free usage could not be established. Zero live calls. |

The existing cases check the last answer in each conversation. The owner's sequence fails on turn five because the resolver loses the pair when it sees a backend topic. Turn six only checks names in the current message for navigation. Separately, “Walk me through the architecture of OmniPitch” causes a move when the visitor is asking for an explanation.

## Target conversation

| Visitor | Expected reply or action | Context to retain |
| --- | --- | --- |
| Tell me about KickOff26. | Akash built a World Cup companion for live scores, tournament simulations and fan conversations. It was a solo project. | KickOff26 |
| What database did it use? | Neon PostgreSQL holds the tournament records that FastAPI reads for the bracket. | KickOff26 |
| What was his contribution? | He built and deployed the full stack, including the parser, fan rooms, assistant and simulator. He designed and load-tested the REST APIs. | KickOff26 |
| Compare it with OmniPitch. | KickOff26 handles tournament data and simulation. OmniPitch is a team project using simulated events for explainable football replays. Akash worked on playback, commentary timing, the Spanish interface and the match desk. | KickOff26, then OmniPitch |
| Which one better demonstrates backend engineering? | Start with KickOff26. Akash owned the FastAPI service, PostgreSQL integration and separate WebSocket gateway. His résumé reports an average under 300 ms across 1,000+ requests with 100+ concurrent users in a load test. OmniPitch is stronger evidence of his work on replay controls and commentary timing. | Choose KickOff26. Cite both projects and retain the original order for ordinal questions. |
| Take me there. | Heading to KickOff26. Emit one validated `go` action with `navigate` set to `kickoff`. | KickOff26 |

If the visitor asks to go “there” directly after a neutral comparison, offer the two named choices. If they select the second, visit OmniPitch. Reversing the comparison must reverse the ordinals and preserve the evidence-based recommendation. Asking for explainable AI should favor OmniPitch in this pair. An unsupported criterion should yield a short clarification or evidence limit.

## Proposed implementation

1. **Resolve the conversation once.** Keep the existing `Turn` and `Reply` contract shared by browser fallback and server. Use bounded history, allowlisted assistant focus IDs and ordered project mentions. Preserve the most recent pair separately from the selected subject by reading prior turns. Resolve “first”, “second”, “other”, “both”, “there” and short facet questions. Let a fresh named topic supersede stale context. Apply the same rule between questions in one message. Never treat previous answer text as evidence.
2. **Answer the requested question.** Resolve credentials, honors, institutions, roles, projects and skills against the portfolio records. Distinguish the Cisco internship, Cisco full-time work and S&P Global. Use retrieval on meaningful topic terms within the resolved subject. Reject weak matches and unsupported premises. Distinguish a listed skill from demonstrated use. Compare only the requested projects, give a reason tied to the criterion and keep the explanation short.
3. **Keep evidence attached.** Preserve résumé qualifiers, team versus individual work, course and hackathon forks, reports, simulation and unmeasured results. Return only source IDs supporting the claims. Prefer third-person prose and short paragraphs. Remove repeated facts, redundant actions and follow-ups already asked. Use at most two relevant follow-ups. Map destinations, buildings and tour indices to the existing registry. A tour action offers the route for the visitor to start.
4. **Keep private input local.** Reject requests for secrets, private details and instruction overrides before retrieval or provider dispatch. A concurrent request for email must not bypass the privacy rule. If a provider is eligible, send only curated public facts and a locally derived task, never raw history, arbitrary visitor text or contact details. Keep navigation, citations and suggestions under local control. Fall back to the verified answer when grounding cannot be established.
5. **Isolate requests.** Bound request bytes and turn lengths, require a final user turn and validate history metadata. Retain 400 and 429 handling with Retry-After. Cancel upstream work on disconnect or deadline, clear timers, and recover from malformed responses, outages, throttling and provider failures without surfacing internals. Bound cache size and lifetime. Include ordered subjects, selection, intent, evidence, knowledge version and model in cache identity. Never cache ambiguous, private or failed replies.

## Acceptance checks after approval

- **Deterministic** — Retain the original suite. Check every turn of the target conversation, the reverse order, alternate criteria, ambiguous references, subject changes, every project, all pair orders, all sites and tours. Verify source IDs and structured actions against the registries. Check that requests for explanations never move the visitor.
- **Professional evidence** — Test identity, 2027 objectives, both Cisco roles, S&P Global, networking, AI and automation, backend and cloud work, education, certificates, honors, individual contributions and architecture. Include wrong-employer metrics, unsupported degrees and technologies, a finalist described as a winner, team work described as solo, and simulated data presented as live.
- **Mocked service and isolated HTTP** — Exercise fabricated claims with superficially valid citations, unrelated slugs, injected suggestions, private history, cache order and isolation, cancellation, timeouts, provider errors, malformed and oversized input, and throttling with recovery. Use synthetic data and no network.
- **Live model** — Keep a separate, opt-in set of unseen public questions and multi-turn sequences outside the default suite. Check the actual response mode, relevance, completeness, evidence, attribution and destination at each turn. Record local fallbacks and cache hits separately from live replies. Run only with confirmed free access and authorization. A pass on offline checks cannot establish live quality.
- **Browser** — The owner is testing the actual conversation and world movement separately. Until free use is confirmed, intercept the chat request in that test to exercise the browser's local fallback.
