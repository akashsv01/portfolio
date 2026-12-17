# Akash World verification · 16 December 2026

## What changed in the browser

I followed the original island tour from the welcome prompt through all six stops. Refreshing the old Contact page left no obvious replay action. I repeated the same route on the revised site in the in-app browser using each next-stop button. The revised Contact page kept a header action and a second Retake tour button after reload. The chooser also showed completed status. The logo returned to the overview with the header action still present. A fresh visit keeps the guide separate from the header control.

The local review gallery contains original and revised frames, 19 destination captures, two complete Chrome recordings and run logs. It compares early screenshots with the implemented direction. The original walk has sampled stills and timings only. The recordings predate one final correction to the timing of a manual skip. Neither recorded route uses skip.

### Recorded walkthrough

Each interval runs from clicking the route or next-stop action until the browser exposes the exploring state. It includes travel and any approach cut. Reading time is excluded. Each column is one run, with timings in seconds.

| Destination | Original desktop | Desktop, light | Emulated phone, dark |
| --- | ---: | ---: | ---: |
| City Hall | 9.72 | 3.85 | 4.10 |
| Career Towers | 10.79 | 4.21 | 3.93 |
| Project City | 12.74 | 3.89 | 3.59 |
| Technology District | 11.24 | 3.40 | 3.48 |
| University Campus | 9.02 | 4.16 | 3.83 |
| Collaboration Harbour | 11.06 | 4.12 | 3.75 |
| Total | 64.57 | 23.63 | 22.66 |

## Decision log

| Evidence | Change | Verification |
| --- | --- | --- |
| The original return screen lacked a repeat action | Separate completed routes, active progress and onboarding. Persist versioned progress in the tab. | Full run, refresh, replay, interrupted run, assistant, pause, reset, reduced motion, corrupt state and case-study return. |
| Direct entry sometimes drew labels over a blank bay | Paint the first frame unconditionally and repaint after layout, visibility and asset changes. | Sample actual canvas colours before pointer movement in both themes. |
| Night-time roof glow displaced labels by up to about 11 pixels | Use common world-space label heights for the paired sprites. | Exact DOM position comparison across themes. |
| The hero crowded the western buildings on taller screens | Align the coast to the bottom, put the gradient behind the labels and move the two western pins within their buildings. | Intersection tests at five desktop sizes, tablet and phone captures. |
| The walking guide could vanish behind a foreground roof | Detect overlapping sprite alpha, fade the occluder, move the gate to the central street and pull back at the district entrance. | Walkthrough, phone views and camera tests. |
| A slower skip could present Home during the first About update | Apply the hash and decoded route together. | The skip check asserts About immediately upon arrival. |
| Initial phone navigation fetched both resolutions of both day and night | Match the preload, actual theme and CSS breakpoint when testing art availability. | One dark mobile painting requested. Lighthouse transfer fell from 1,679 to 441 KiB on the tested phone profile. |
| A false monetary claim elicited unrelated Cisco facts | Reject unsupported financial outcomes before generic role retrieval. | Exact regression case and production UI rerun. |

## Art, navigation and content

- Project City uses a hand-planned shore and a common set of projected street coordinates for the painted bay and runtime navigation. Project landmarks use the existing original sprites. The day and night coast paintings are locally generated from the same description. Water movement, traffic, residents, boats and fountain effects are composited live. The street network remains an illustration. Vehicles and background pedestrians do not run a traffic simulation.
- The city navigation test checks all 156 ordered trips among 13 entrances, then samples every network edge at intervals of at most two world units against the shore polygon, permitted bridge, fountain and footprint diamonds. The island uses surveyed paths, obstacle polygons and foreground masks. These checks cannot certify every painted leaf or every frame. The route planner can show a short departure, a soft transition and the last portion of a walk. It does not simulate the entire distance off camera.
- The shared camera uses tracked position, direction, unobstructed space and user override. Guide art uses an eight-direction animated character. Look at the [guide board](guide-board.jpg), [city concept](concept-bay-day.jpg) and [camera storyboard](../../tests/tour/camera-storyboard.jpg). The [initial audit](README.md) records the original priorities.
- The type scale in `app/coastal.css` and `app/coastal-mobile.css` uses local DM Sans, restrained monospace metadata and a pixel wordmark. Major destination headings range from 44 to 56 px, project names from 36 to 48 px, and section titles from 28 to 36 px. Compact screens use 30–38 px destination headings, 30–36 px project headings and 16 px body type. The 1440 × 900 inspection found 56 px district headings and 48 px project headings.
- Each district and project has a readable experience. The galleries share layout families and use project art, diagrams, source details and available product captures. OmniPitch is the only full painted cutaway with six object-specific controls. Further bespoke architectural paintings, a fully continuous 3D camera through portals and simulated physical collisions are outside this implementation. No paid artwork was requested from an external service.
- All seven non-project destinations and all twelve buildings opened in the production browser check. The gallery’s content log records zero horizontal overflow at desktop size. Concept art is labelled separately from product captures. Resume and repository claims retain the scope of the [December 14 review](../github-audit.md). External demo uptime and signed-in flows were not re-certified here.

## Checks on the local production build

| Check | Result |
| --- | --- |
| Next.js 16.2.2 build | Passed. Generated 21 static pages including all 12 project reading routes. The chat route remains dynamic. |
| ESLint, TypeScript | Passed. No diagnostics in the final run. |
| Unit and integration | 74 passed. Includes the assistant, HTTP boundary, navigation, camera, playback and exhibit suites. Do not add the internal evaluation cases again. |
| Production smoke | 3 passed. Verified asset responses, PDF signature, navigation and project reading links. |
| Chrome browser | 18 passed in the final run, including 12 axe scans grouped into one test. The previously failing manual-skip check passed with the location assertion intact. A separate complete trip in the in-app browser passed after that correction. |
| Screenshot checks | Original and revised desktop, tablet, compact and night views reviewed. Automatic visual checks cover overlapping headline targets, paired labels, phone label collisions and painted canvas pixels. These are targeted regressions. There is no universal screenshot-diff threshold. |
| Keyboard and history | Tab targets, Enter activation, camera movement and reset, reduced motion, pause, re-entry after case studies, browser back/forward, replay and invalid saved state covered across tests. |
| Accessibility limits | No axe violations in the 12 tested views. Manual contrast review remains on illustrated backgrounds. Ten routes reflowed at 720 × 450 CSS pixels at 2× density with no document-width overflow. This approximates a 1440 × 900 screen at 200%. The embedded browser did not apply native Ctrl+plus. Physical phone, native zoom and human screen-reader testing remain outstanding. This is not a WCAG certification. |

### Concierge

- **Deterministic** — 129 evaluation prompts passed. Additional checks exercise all 132 ordered project pairs, references to either project and their contributions. The browser used the real local HTTP endpoint with `ASV_OFFLINE=1`. Of 31 scripted questions, 29 had sources and two were privacy or configuration refusals. “Take me there” opened KickOff26 after the six-turn comparison. The invented Cisco dollar figure was flagged as unverified on the second pass.
- **Simulated provider** — Covered valid and invalid selections, fake citations, credentials, cancellation, disconnection, error, timeout, cache identity and throttling. The outage test verifies fallback to local records. See [the evaluation notes](assistant.md).
- **Live model** — Zero requests. Free quota and billing were not established. The separate held-out probes remain unrun. Provider fluency, latency, uptime and current model availability remain unverified.

### Performance

Local production Chrome and Lighthouse, with recording stopped. Results vary with machine load. These measurements are for lab diagnosis.

| Final sample | Performance | Accessibility / best practices / SEO | LCP | CLS | Total blocking | Transfer |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Desktop | 95 | 100 / 100 / 100 | 0.9 s | 0.010 | 160 ms | 864 KiB |
| Mobile simulation | 89 | 100 / 100 / 100 | 2.7 s | 0.067 | 300 ms | 441 KiB |

Before the mobile payload fix one run scored 98 desktop and 95 mobile, with four island paintings requested on the simulated phone. Repeated tests of the smaller payload produced 82 on desktop and 67 and 70 on mobile under lower CPU benchmark scores. The review gallery includes the raw measurement summary. The final mobile run still missed the 2.5 s paint target and both final performance scores fell short of the requested thresholds. Prioritize reducing nonessential client work at startup and measuring on actual phones.

The final 5.5-second sample used a 1440 × 900 Chrome viewport. Browser animation callbacks averaged 59.2 Hz on the island and 28.3 Hz in Project City. Median and 95th-percentile intervals were 17/17 ms and 33/67 ms respectively. The city canvas repainted 125 times. The idle renderer intentionally limits redraws and switches quality. Browser frame callbacks and scene paints measure different work. JS heap samples changed from 6.53 to 6.54 MB and 15.48 to 11.84 MB. No steady-state long tasks were observed in this final short window. Initial long tasks reached 61 ms and 153 ms. Earlier samples fell to 42.1 and 14.5 Hz. The samples cannot establish 60 FPS, absence of leaks or real-device battery impact. Profile the shoreline clip, repeated large artwork composites and the resident animation pass before increasing the city refresh rate.

## Evidence and remaining work

The local review folder is `akash-world-v4`. Open `index.html` to compare the same scenes and play both MP4 recordings. It is kept outside the source tree to avoid shipping test evidence with the website. Use `quiet/profile.json` for the final frame sample and `stats/profile.json` for the earlier one. The [handover](../DEVELOPMENT_HANDOVER.md) gives installation, offline and test commands.

Highest priorities for a further pass are real-device frame pacing, mobile startup, native 200% zoom and assistive technology checks. After cost authorization, compare the separately held live prompts against the approved records. Pending art work includes new location-specific paintings and full bespoke architectural transitions. The browser evidence shows the current shared exhibit families and the one painted studio.
