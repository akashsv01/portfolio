# Akash World — development handover

Last updated: December 15, 2026 (slice refinement round 2). Committed on branch `main-g6b362` at the owner's request; **not pushed or deployed**.

## Product vision

An original living isometric world. The visitor arrives on a painted island, meets a walking guide, explores freely or follows a tour, enters Project City (a separate isometric city with one building per project), and steps into art-directed interiors whose objects present verified professional content. A Recruiter view offers the same facts without the world.

## Recovered state before this work

v1 (Codex) shipped the painted island, hash navigation, a project tile grid, a text-bar tour and one shared side panel for all destinations. Root causes of the owner's complaints are documented in `docs/design-v2/README.md` §1 (the camera ignored drag at base zoom, had no wheel zoom and blocked keys while a panel was open; tour steps re-centred the camera).

## Architecture (v2/v3)

| Concern | File | Notes |
| --- | --- | --- |
| Scene controller | `components/world/World.tsx` | URL → route (`parseRoute`); scene, camera, tour and interior are separate state. Typed bus `lib/worldBus.ts` replaces DOM events. |
| Camera | `components/world/engine/camera.ts` | One hook per scene. Spring towards a target, drag with inertia, wheel and pinch zoom around the pointer, arrows/WASD/±/0, follow mode with a dead zone that manual input suspends, saved view per scene in sessionStorage. |
| Guide | `engine/guide.ts`, `engine/walker.ts` | Procedural pixel sprite (4 facings, walk, idle, wave, point) with cached outlined frames; a framework-free walker with ease in and out and arrival events. |
| Island | `components/world/island/IslandScene.tsx`, `lib/islandNav.ts` | Painting + ambient canvas + SVG hit regions + a viewport-sized actor canvas. 36-node path graph traced on the art; the lighthouse occludes the guide. |
| Project City | `lib/projectCity.ts`, `components/world/city/*` | 26 × 22 isometric tile city, A* over walkable tiles, depth-sorted buildings, trees, lamps, cars with signals, boats with wakes, residents, the guide. Alpha-exact hit-testing, accessible plate buttons. |
| Tour | `components/world/tour/useTour.ts`, `TourDock.tsx` | States: inactive, intro, travelling, arriving, exploring, paused, completed. Legs cross scenes through the gateway. Pause, resume, skip walk, previous, next, recenter, follow toggle, exit. |
| Painted interiors (v3) | `lib/destinations.ts`, `components/world/interiors/PaintedInterior.tsx` | Painting + hotspots + ambient layer + rundown panel. Only `omnipitch` exists. |
| Legacy v2 interiors | `interiors/Interior.tsx`, `Room.tsx` | **Rejected art**; still used for destinations without a painting. Replace, do not extend. |
| Styles | `app/world-v2.css` (imported last in `app/world.css`) | v1 sheets still load; v2 rules override them. |

## Assets

- `public/world/day|night(.small).webp`: island paintings (v1).
- `public/world/city/day|night.webp`: 12 building cutouts with alpha (top half) and outline masks (bottom half).
- `public/world/interiors/omnipitch-{day,night}(-small).webp`: v3 studio painting and relight.
- `docs/design-v3/refs/`: full-resolution PNG masters. `docs/design-v3/prompts.md`: generation prompts.

## Completed and verified

- **Camera:** works during tours and with panels open. Manual drag, wheel or keys suspend follow; "Follow the guide" resumes it. Two bugs were found by the e2e suite and fixed: links in the map started a native drag-and-drop, and the follow effect re-enabled itself on every render.
- **Guide:** 18 × 30 shaded pixel explorer with 4 facings, an 8-frame walk, idle breathing and look-around, wave and point (`docs/design-v3/guide-sheet.png`). It walks the island graph, Project City A* routes and the studio floor graph. The lighthouse occludes it on the island; depth sorting handles Project City.
- **Tour:** a narrative dialogue (guide portrait, one line, subtle progress, one primary action, advanced controls under "More"). State persists in sessionStorage and is restored after a case-study round trip (`asv-tour-v2`).
- **Project City:** continuous pixel-art ground (grass, pavers, asphalt with kerbs, lane marks and zebra crossings, rock cliffs with a grass lip), shaded and outlined trees in 5 kinds, a tiered fountain, contact shadows under buildings, contour-ripple water in two drifting layers, glints, breathing foam, harbour reflections at night, and label collision avoidance.
- **Entrance:** the camera frames the building, then the cutaway grows from the building's on-screen rectangle (FLIP shared-element transition) while the city fades. The painting's background is keyed to alpha, so no box appears.
- **OmniPitch studio:** six traced object regions (no markers), hover and focus glow with contextual labels, a focus ease toward the selected object, the guide walking the floor graph to each exhibit, an animated architecture diagram, the real product screen, and a broadcast "rundown" panel.
- **ASV.ai:** `lib/assistant/` (corpus, engine, serve). It resolves conversational focus, uses BM25 with topic keywords, validates structured actions, refuses security, injection and privacy requests, and keys its cache on question, focus, knowledge version and model. It answers locally without a key and never exposes configuration. The new UI has mood states, actions, follow-ups and cancellation.

### Test results (this build)

| Suite | Command | Result |
| --- | --- | --- |
| Assistant evaluation (129 cases, 13 areas) | `npm run test:assistant` | 129/129 |
| Provider and failure tests (mocked) | same | 10/10 |
| End-to-end acceptance A–K (Playwright) | `PORT=3042 node --test --test-concurrency=1 tests/e2e/slice.test.mjs` | 11/11 |
| Smoke tests | `PORT=3042 npm run test:smoke` | 3/3 |
| TypeScript, ESLint, production build | `npx tsc --noEmit`, `npm run lint`, `npm run build` | clean |
| axe WCAG 2.2 AA: studio day/night/phone, Project City, home, tours | Playwright + axe-core | 0 violations |

**Not run:** live model calls (no `GROQ_API_KEY` in the build environment), Lighthouse for this build, and physical-device or screen-reader sessions.

### Frame pacing (headless Chromium, 4 vCPU, software rendering, no GPU)

| Scene | Median frame | Average | p95 |
| --- | ---: | ---: | ---: |
| Island home | 16.7 ms | 48 fps | 33.4 ms |
| Project City | 16.7 ms | 45 fps | 33.4 ms |
| OmniPitch studio | 16.7 ms | 60 fps | 16.8 ms |

These are a worst-case lower bound; a GPU device should do better. No field data exists.

## Incomplete

1. Painted destinations for the other 18 places. Waiting on owner approval of the refined slice and on authorisation to spend Figma AI credits (one generation per destination). A concept sheet is required first.
2. Project City is still procedural pixel art around painted buildings. A fully painted city ground would need generated art (credits).
3. Island ambient activity (traffic, boats) is the v1 Canvas layer; the island sea was not upgraded in this round.
4. The legacy v2 rooms (`Interior.tsx`, `Room.tsx`) remain for destinations without paintings.

## Known issues

- v1 phone CSS still loads under the v2 rules.
- The entrance match cut is tuned for desktop; on phones the interior opens without the shared-element growth when the city frame is off-screen.

## Commands

```bash
npm install
npm run build && npx next start -p 3042   # open http://localhost:3042
npm run test:assistant
PORT=3042 npm run test:smoke
PORT=3042 node --test --test-concurrency=1 tests/e2e/slice.test.mjs
npx tsc --noEmit && npm run lint
```

## Next priorities

1. Owner review of the OmniPitch slice. If approved, generate and integrate the next paintings in this order: About (City Hall studio), Experience, Contact harbour, Skills, AI Observatory, Education, Hall of Distinction, then the projects.
2. ASV.ai engine and evaluation suite.
3. Commit in reviewable steps once the owner authorises it.
