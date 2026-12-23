# Akash World · Release verification

The redesign is [0119bd1](https://github.com/akashsv01/portfolio/commit/0119bd1b0c8fde1c862b73c2e594552c546a8956). [f985082](https://github.com/akashsv01/portfolio/commit/f98508200faba97ab62999ec4931a83f64e0c14a) adds on-demand exhibit loading, smaller actor buffers, cached animation work and space for ASV.ai on the standalone recruiter page. This work follows the [local safety checkpoint](https://github.com/akashsv01/portfolio/commit/df4f8a6a1ed9a80063288fc1146053c3723c965e) on `main-g6b362`. After Akash authorized the update, GitHub `main` advanced from `b678f3f` by fast-forward. The local checkout also tracks `main`. The application requires no portfolio database. No manual deployment was performed.

## What changed after browser review

The [initial review](README.md) covered the original six walks and 40 views with 94 control activations. The [source audit](project-verification.md) records the reviewed revisions, ownership limits, reports and live demonstrations. The [earlier inventory](../github-audit.md) describes the broader profile. The newest pass adds a separately reviewed private team repository.

| Area | Finding and change |
| --- | --- |
| Positioning | The previous introduction overemphasized networking. The new opening introduces course planning, troubleshooting and live data. Resume records anchor the Cisco and S&P Global roles, University of Maryland degree expected May 2027, Vasavi education and Cisco certifications. The profile targets 2027 software and AI engineering roles. |
| Terminology | Standardized Resume, Projects, Software Engineering, technical skills and professional experience. Removed generic “Selected” titles, implementation paths, internal citation IDs and model names from the editorial UI, metadata and ordinary replies. Historical tour aliases still migrate saved progress. |
| Identity | Preserved Akash S Vora, ASV and the approved November 17 PDF. Both files have SHA-256 `09c40fddd3b9a5f45a27ba3ed73dbd4340a4abd9f44012fcb42b9ab526bbf5a1`. A provider name in the original PDF remains unchanged. |
| Contributions | Team, solo, pair, fork and course work are distinguished. KickOff26 simulates a full tournament. OmniPitch uses simulated match events. SnapTask supports review and export. Healthcare uses a Python interface across three stores. The phishing model’s validation run is distinct from the resume summary. Legacy projects avoid unsupported deployment or performance claims. |
| Terrapin Events | Featured as a UMD team project at South Pier, with the registration API, row locking, FIFO promotion, application roles and testing tied to attributable changes. The recorded concurrency result is one confirmation and 49 waiting per 50 simulated requests in each of 20 rounds. The browser visualization demonstrates the queue policy locally. The team’s benchmark was not rerun. |
| Sources | Browser checks cover 13 exhibits and their matching cases. Twelve GitHub actions resolve to public repository roots. Five genuine PDF reports have separate links. Terrapin Events is private and has no public source or demo action. The public demos for KickOff26, TideWell, SnapTask, TerpPlanner and [OmniPitch](https://omnipitch-web.ashyocean-63b80331.eastus.azurecontainerapps.io/) returned HTTP 200 and the expected page titles. No transaction or full workflow was tested on those outside services. |
| Recognition | DevFest DC shows Finalist (Top 3) and SnapTask. Microsoft Premier League Hackathon shows Participant and OmniPitch. Both [event posts](README.md#event-evidence) are linked, the latter credited to Tanmayee Maram. The placement is owner-confirmed. No LinkedIn URL is missing. |
| Reading | Shared project headers, role and date, larger body type, diagrams with keyboard controls, captions distinguishing product screenshots from illustrations, project-specific engineering questions and a single return path. OmniPitch keeps its interactive studio. Small screens stack the title, actions, visual and explanation. |
| Recruiting | The in-world and standalone profile use one document with section jumps, experience, featured projects, the remaining work, education, credentials, recognition and contact. The Skills directory immediately shows eight groups with visual marks and concrete examples. No accordion is required. |

## Navigation, artwork and tours

At 1440 pixels the original overview showed six of twelve project names. The revised scene uses measured label rectangles and positions, day and night art, water movement, a connected pier and a navigable list. Chrome found no intersecting visible labels in the width sweep.

| CSS viewport | Visible city names | Available projects |
| --- | ---: | ---: |
| 1920×1080, 1440×900, 1280×720, 1024×768, 768×1024 | 13 | 13 |
| 390×844 | 7 | 13 |
| 320×680 | 4 | 13 |

Phones prioritize the nearest buildings and expose all 13 projects below the map. The changes also fix a duplicate URL fragment on return and preserve the world history entry when opening a case. The previous defect could leave the article on screen after Back changed the URL.

| Route | Stops in order |
| --- | --- |
| Explore Akash World | About, Experience, Project City, Skills, Education, Achievements, Contact |
| AI & Automation | AI and automation, OmniPitch, Traffic sign classifier, phishing detection |
| Backend & Data Systems | Experience, Terrapin Events, healthcare, Poetry, SnapTask |
| Recruiter Express | Recruiter View, recommendations, Contact |
| Software Engineering | KickOff26, TideWell, Delightful Drips |
| Full-Stack Development | TerpPlanner, BiteRight, Movie Mania |

The guide explains a decision at each stop. Travel and arrival are distinct states. Camera tracking yields to manual movement. All six tours ran with normal motion through 25 stops without skipping. Chrome checked replay after reload for each route and actually restarted the first. The final browser suite also checked pause, skip, theme change, assistant interruption, return to the second AI stop, full-route replay, reduced motion and phone history. Simulated movement tests cover 24, 60 and 120 Hz plus 182 directed city journeys. The tour film predates the final label, browser history, assistant spacing and deferred-loading changes. The final build was tested separately.

## ASV.ai

The robot sits bottom-left on desktop. Map controls stay on the opposite side. Compact layouts use an in-flow launcher. While a conversation is open the tour reserves its measured space. Screens at 320, 390 and 1440 pixels showed no collision between the conversation and the tour controls. A modal retains keyboard focus until dismissed. The guide and ASV.ai have distinct jobs.

- **Browser conversations.** A 54-question local run on the development server covered all project architectures, career facts, multi-part questions, misspellings, follow-ups, unsupported claims, secrets and explicit navigation. Forty requests returned local server answers. Fourteen exercised the 429 fallback and still displayed local responses. Observed median time was about 130 ms with a 345 ms 95th percentile. These times include the browser test harness and local fallback.
- **Examples.** After comparing OmniPitch and KickOff26 for backend engineering, “Take me there” opened KickOff26. “How did the concurrency test go?” now returns the recorded counts. “How was the waitlist tested?” also gives the controlled result. An unsupported AWS certification receives an explicit qualification. A private repository question explains the access limit.
- **Deterministic checks.** All 135 named evaluation cases passed. Additional conversation tests exercise every ordered pair of 13 projects, ambiguity, ownership and references to the first or second item.
- **Mocked provider.** All 17 provider and cache tests passed. They cover unavailable configuration, invalid output, fabricated claims, rate limits, interruption, timeouts, network failures, evidence selection and isolation. Model choices cannot replace the local answer with arbitrary text or actions.
- **Live provider.** Zero calls. The preview used `ASV_OFFLINE=1`. Live-model quality and service latency remain unverified.

## Production checks

| Check | Result |
| --- | --- |
| Next.js production build, ESLint and standalone TypeScript | Passed. The production build includes 13 static case routes. |
| Local suites | 84 passed, 0 failed. The 135 assistant cases run inside the suite. |
| HTTP smoke | 3 passed, 0 failed |
| Chrome end-to-end | 23 passed, 0 failed |
| Interaction review | 42 destinations, 13 case pages and 117 control activations. The case pages are included in the 42. |
| Responsive review | 41 surfaces across desktop night, phone day and phone night. No detected horizontal overflow, prohibited rendered terms or broken loaded images in the final checks. Night desktop was rerun with a fresh document to verify the theme. |
| Accessibility | The scan caught mismatched names for Poetry and Continue tour. The corrected 22-state axe run reported zero violations. Nineteen states still need manual contrast review over illustrations or variable backgrounds. Keyboard, visible focus, Escape, focus restoration, narrow layout, reduced motion and alternative list access were exercised. This is not a WCAG certification. |

The local review package contains 99 Chrome frames, including before-and-after pairs, every project, six routes, desktop and mobile, and both themes. Its WebM records the guided walks. The gallery and recording were checked locally and are outside the public Git history.

## Performance and remaining work

We profiled the local production home page in headless Chrome with Lighthouse’s desktop and mobile presets and GPU acceleration disabled. The browser reported a slower CPU than its expected baseline. The timings are lab observations on this machine. They cannot predict a visitor’s experience on a specific phone.

The first revision measured 97 on desktop. Three mobile runs scored 69, with a 3.0 s LCP, 1,310–1,340 ms total blocking time and 461 KiB transferred. A CPU trace showed time in React startup, rendering the guide and sampling the SVG tram route. The follow-up loads exhibit modules on demand, caches parsed colors, avoids redundant canvas resizes and reduces the tram’s path from 401 geometry queries per mount to 97 on first use. Interpolation stayed within 0.30 map units across 801 comparison points. The desktop assistant also reserves space on the standalone recruiter page.

| Final local run | Performance | LCP | CLS | Total blocking time | Transfer |
| --- | ---: | ---: | ---: | ---: | ---: |
| Mobile, run 1 | 73 | 2.9 s | 0 | 1,000 ms | 443 KiB |
| Mobile, run 2 | 71 | 3.0 s | 0.025 | 1,200 ms | 443 KiB |
| Mobile, run 3 | 93 | 2.8 s | 0.067 | 160 ms | 443 KiB |
| Desktop | 99 | 0.9 s | 0.010 | 0 ms | 867 KiB |

The final mobile median was 73 with 2.9 s LCP, below the 90 score goal and above the 2.5 s LCP goal. The third mobile run had a much faster reported CPU benchmark than the first two. Do not interpret the highest result as representative, or attribute all changes to the code. The transfer dropped by 18 KiB on mobile and 17 KiB on desktop. The final Lighthouse runs scored 100 each for automated accessibility, best practices and SEO.

A separate 1440 × 900 headless Chrome profile sampled eight seconds per scene after load. The values below distinguish animation-frame callbacks from the actual drawing of a canvas. A motion-adaptive scene can skip paints when idle. A short heap sample cannot establish the absence of leaks.

| Scene | Callbacks per second | Median / p95 frame interval | Guide or city paints | Approximate JS heap, start → end | Startup / steady long tasks |
| --- | ---: | ---: | ---: | ---: | ---: |
| Island | 31.94 | 17 / 67 ms | 62 | 5.4 → 6.7 MiB | 3 / 0 |
| Project City | 50.94 | 17 / 50 ms | 149 | 17.0 → 12.7 MiB | 5 / 0 |

With reduced motion the first observed interval from clicking the Terrapin Events label to the first sampled frame with the exhibit open took 448 ms. KickOff26 and healthcare followed at 137 and 121 ms. Repeat visits took 69, 64 and 77 ms. These measurements include browser automation overhead and loading the exhibit bundle on demand. They are not field INP. Earlier, the first visit in the same sequence measured 313 ms. The smaller initial download has a first-open cost. On normal-motion visits the approach to the door starts the import early.

### Follow-up

- Prioritize real-phone startup, first exhibit latency, image decoding during travel and frames over 34 ms on lower-power hardware. Check reduced motion separately from normal walking.
- Complete contrast testing over moving scenery, screen-reader tests with actual assistive technology, large text, phone keyboards and a physical iOS and Android pass. No complete WCAG conformance claim.
- Evaluate the optional provider only with spending approval. Recheck external demos when their hosting changes. Use a new approved PDF to change content inside the original document.
- The private Terrapin Events repository cannot be independently reviewed by public visitors. The portfolio deliberately publishes an explanation and simulation only. The case can gain a root link when the source is public. There are no outstanding requests for event post URLs.

## Hosted verification

The GitHub integration reported a successful automatic Vercel deployment for `f985082`. Fresh GET requests returned 200 for [Akash World](https://www.akashsvora.dev/), the [Terrapin Events case](https://www.akashsvora.dev/projects/terrapin-events), [Recruiter View](https://www.akashsvora.dev/recruiter) and the [Resume](https://www.akashsvora.dev/resume.pdf). The case contained the waitlist interaction heading. The public PDF’s digest matched the local approved file. The browser acceptance suite ran against the local production server. The hosted checks did not send a contact message or spend live-provider credits.
