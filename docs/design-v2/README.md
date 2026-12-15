# Akash World v2 — design pack

December 15, 2026. This pack sets the direction for the corrective redesign. Rendered prototype frames appear in `frames/` as each environment is built, and they are the reference for implementation. Baseline captures of the shipped v1 are in `baseline/`.

## 1. What v1 got wrong (measured, not guessed)

| Problem the owner reported | Root cause found in code or in the browser |
| --- | --- |
| "I can't move during the tour" | `useCamera.ts` ignores pointer-down at base zoom (`camera.z === 1`), has **no wheel handler**, drops `+`/`-` while any panel is open, and `World.tsx` removes the zoom buttons when `open`. Every tour step changes the hash, and `fly()` re-centres, so any manual pan is thrown away. Reproduced with Playwright (`baseline/05-tour-panel.png`): wheel and `=` had no effect during the tour, and **Next** reset the view. |
| The tour is a slideshow | `Journey.tsx` is a text bar with a `<select>` and prev/next links. Nothing travels, and camera moves are instant CSS transform swaps. |
| Projects are a grid of tiles | `Directory.tsx` renders `Tile` divs that crop a 4 × 3 sprite sheet. `/#projects` hides the map completely (`hidden={district}`). |
| Every building opens the same popup | `World.tsx` renders one `citySheet` aside for every destination, with section components pasted inside. |
| Navigation and rendering are tangled | Hash = page = camera target = tour stop. One `useEffect` drives all four, so changing any one moves the camera. |
| Assistant gives canned answers | `lib/chat/guide.ts` matches regexes first. Retrieval sees only the latest message. Cache keys ignore conversation context (audited in §9). |

## 2. Three directions explored

| | A. Living painted archipelago (2.5D + actors) | B. Full real-time 3D miniature (R3F) | C. Parallax diorama cards |
| --- | --- | --- | --- |
| Idea | Keep the hand-painted island as the world's face. Add a depth-sorted **actor layer** (guide, people, vehicles, boats) that walks on a traced navigation graph, with per-building occluders cut from the painting. Projects get their **own isometric city** built from transparent building sprites on a procedurally drawn tile terrain with roads, a canal, parks and a harbour. Destinations become cutaway **interiors**. | Rebuild the island and the project city as low-poly 3D in Three.js with an orthographic isometric camera, real lights, shadows and a water shader. | Slice the painting into 4–6 depth planes and move them with CSS 3D on pointer and scroll. Destinations open as stacked parallax cards. |
| Originality | High: a hand-painted city that is actually inhabited | High in theory, but generic low-poly unless heavily art-directed | Low: a familiar parallax trick |
| Composition | Keeps the strongest asset (the painting) and adds a second, distinct environment | Would discard the painting; 20+ buildings to model to match | Same composition as v1 |
| Immersion | Characters, traffic and boats on real paths; walk-in entrances | Highest ceiling | Shallow; nothing really moves through space |
| Usability | Same camera and hit-testing model in both cities | Gizmo-like controls, harder on phones | Easy |
| Feasibility | Uses assets already in the repo (`world/day|night`, `world/city/day|night` sprite strips with alpha) | Weeks of modelling before parity | Quick |
| Accessibility | DOM hit targets stay real links; canvas is decorative | Needs a parallel DOM layer anyway | Good |
| Performance | One Canvas 2D per scene, adaptive frame rate, suspends offscreen | Heaviest on mobile GPUs | Light |
| Honest depth | Real depth sorting and occlusion between actors and buildings, not CSS perspective | Real 3D | Fake depth (ruled out by the brief) |

**Selected: A.** It is the only direction that ships a coherent, original world without throwing away the painted art. It also gives real spatial behaviour: occlusion, path-following and two distinct environments. Three.js is not used for the city itself because mixing generic low-poly meshes with the painted pixel style would break the art direction. It stays in the repository for the existing TechSphere only.

## 3. World architecture (geography = information architecture)

The island keeps v1's geography, because the painting already encodes it:

| Destination | Building on the island | Why it sits there |
| --- | --- | --- |
| About me | City Hall + fountain plaza (centre) | The owner is the centre of the world |
| Projects | The arcade quarter (west) → **gateway to Project City** | Work lives one level down; no single project dominates the island |
| Experience | Glass Career Towers (north-east) | The professional skyline |
| Education | Red-brick University Campus (east) | Next to the towers: study led to work |
| Skills | Teal Technology District (south-east) | Next to campus and harbour: tools connect learning and delivery |
| AI & automation | Observatory (north-west hill) | Looks outward; AI is a lens over everything |
| Achievements | Hall of Distinction (west) | Faces the main promenade |
| Contact | Lighthouse + harbour (south) | Where visitors arrive and leave |

**Navigation graph.** 36 nodes traced on the 1200 × 675 painting over zoomed, gridded crops, so they follow roads, crossings, stairs and promenades and never cross water or buildings (`island-nav-graph.png`). It routes around the fountain and climbs the observatory hill road. The lighthouse is an occluder, so the guide passes behind its lantern correctly.

**Arrival point:** the harbour promenade next to the pier (`arrival`). The guide waits there.

## 4. Project City (independent environment)

An isometric island city, 26 × 22 tiles (TW 110 × TH 55), drawn procedurally: extruded land slab, grass with dithered texture, cobbled plazas, asphalt roads with lane marks and kerbs, a north–south canal with two bridges, a harbour with a pier and boats, parks with trees and streetlights. All 12 projects use the transparent building cutouts already in `public/world/city/{day,night}.webp`. They share one projection, one scale (3 × 3 tile footprints), one light direction (top-left) and one shadow direction.

| Neighbourhood | Buildings | Reasoning |
| --- | --- | --- |
| Match Day Quarter (north-west) | KickOff26 stadium, OmniPitch broadcast studio | Both football products. The broadcast studio overlooks the stadium. |
| Campus Row (north) | TerpPlanner planning office | UMD course planning, facing the main avenue |
| Waterfront (east of the canal) | TideWell marine station, Delightful Drips greenhouse | Water, wellbeing and plants belong on the shore |
| Main Street (west) | Movie Mania cinema, BiteRight restaurant | Everyday consumer apps along a high street |
| Workshop Lane (centre-east) | SnapTask capture studio, Traffic-sign lab | Computer vision tools side by side |
| Research Row (south) | Healthcare hospital, phishing security lab, poetry library | Data and research projects |
| Commit Square (centre) | Fountain plaza | The gate from the island arrives here |

Roads: two avenues (rows 6 and 14) and two streets (columns 6 and 12). The canal at column 17 is crossed by bridges on both avenues. Each building's entrance is joined to the street grid by a carved path, so the guide uses A* over walkable tiles and can reach every door.

Depth: everything (tiles' extrusion, buildings, trees, lamps, people, vehicles, the guide) is drawn in one pass sorted by isometric depth (`i + j` of the footprint's front corner), so a character walking behind a building is hidden by it.

Fallback: the old tile grid stays as **List view** inside Project City and in Recruiter view.

## 5. The guide

A stylised explorer, deliberately not a robot and not a likeness of a real person. Drawn procedurally as pixel art on a 14 × 22 grid and scaled with nearest-neighbour so it matches the sprite style.

- **Palette:** navy field jacket `#14315f` (brand navy), cream trousers `#efe3c4`, teal scarf `#2fc6d6` (brand accent), terracotta backpack `#c8553d`, dark boots `#2b2236`, warm skin `#c98b62`, dark hair `#2a1d17`, cap in the same navy.
- **Scale:** about 1.3 painted-resident heights on the island and about 0.22 storeys of a project building in Project City, so it reads as the protagonist without being a giant.
- **Directions:** four isometric facings (SE, SW, NE, NW). Back views show the backpack.
- **Animation:** 8-frame walk (legs ±2 px, counter-swinging arms, 1 px head bob), idle breathing (a 1 px torso rise over 2.4 s), wave on greeting, point toward the entrance on arrival, and a turn that resolves facing before moving.
- **Speed:** a constant 46 world units per second on the island and 2.2 tiles per second in Project City, with ease-in and ease-out of about 250 ms at each end of a trip. Never teleports while visible.
- **Readability:** a soft contact shadow, plus a thin ring in light mode or a lantern glow at night, so it reads on busy art.
- **The AI companion (ASV.ai)** stays as a separate small helper drone in the chat button: the guide walks, the companion answers.

## 6. Storyboards

**Guided tour (state machine):** `inactive → intro → awaiting → travelling → arriving → exploring → (awaiting next) … → completed`, plus `paused` and `cancelled` from any state.

1. *Intro.* The guide waves at the harbour. A caption says "I'll walk you through Akash's work. Move the map any time." with **Start** and **Explore on my own**.
2. *Travelling.* The guide walks the graph route. The camera eases to keep the guide in the central 40 % of the frame (dead-zone follow). The environment keeps moving, and the caption shows the next stop and its distance in steps.
3. *Manual override.* Any drag, wheel or key **suspends follow, never the walk**, and a **Recenter on guide** chip appears.
4. *Arriving.* The guide slows, turns to the door and points. The entrance gets a ring pulse, and the caption offers **Enter**, or entry starts automatically after 1.2 s if auto-enter is on.
5. *Exploring.* The destination interior opens (§7). The tour bar docks at its bottom with **Previous**, **Next stop**, **Pause**, **Skip walking** and **Exit**.
6. *Skip walking* jumps the guide to the next entrance, shown as a short fade on the guide only, never a camera cut.

**Camera:** pan with inertia (velocity decays with a 280 ms time constant). Wheel and pinch zoom around the pointer. Arrow keys and WASD pan while the map has focus. `+`/`-` zoom, `0`/Home resets. The zoom range is 1–2.6 (island) and 0.5–1.6 (Project City). Bounds are soft, with a 48 px rubber-band. Selecting a building never resets the camera. A landmark focus is a 650 ms critically damped move.

**Building entrance (≈700 ms, skippable by any key or click):** the door ring pulses (0–150 ms), the camera eases 18 % closer toward the door (0–350 ms), the building's silhouette lifts and brightens while the world dims to 30 % (150–450 ms), and the interior's cutaway room wipes open from the door outwards through a circular mask (350–700 ms). Content enters in two staggered groups (headline, then exhibits). Under reduced motion it becomes a 120 ms cross-fade.

## 7. Destination interiors (one per destination, each composed differently)

Each interior is an isometric cutaway room (back walls and floor slab) drawn in SVG in the building's own palette. The professional content is arranged as exhibits *inside* the room rather than in a side panel.

| Destination | Space | Composition |
| --- | --- | --- |
| About — City Hall rotunda | Cream marble, arched windows, a warm desk lamp | Headline carved on the back wall. Three pillars: *What I build*, *How I work*, *Where I'm headed*. The résumé sits on the desk. |
| Experience — Career Towers archive | Glass curtain wall over the bay, steel floor | A horizontal track along the wall with one bay per role (Cisco ×2, S&P Global). Each bay opens its verified bullets. Recommendations are framed letters. |
| Skills — Control Centre | Dark teal consoles, a cable tray across the floor | Technology groups as console banks. Selecting a tool lights its cables to the projects and roles that used it. No proficiency bars. |
| AI & automation — Observatory | Violet dome, telescope slit | A star chart of AI projects. The telescope focuses on the selected project. |
| Education — Campus library | Red brick, green lamps, timber shelves | Two reading tables, one for the M.S. at UMD and one for the B.E., each with its own coursework shelf. |
| Achievements — Hall of Distinction | White gallery, plinths, spot lighting | Certificates and awards as lit exhibits, each opening its real image. |
| Contact — Harbour at dusk | Pier boards, lanterns, moored boat | A noticeboard with email, résumé, GitHub and LinkedIn. The form is the "harbour master's ledger". |
| Each project | Its own building's palette and motif (stadium operations room, broadcast gallery, marine lab, hospital records room, security operations centre, literary archive…) | The building sprite is the doorway. The real screenshot sits on the room's main display, with architecture steps and links on the side wall. |

## 8. Motion system

| Token | Value | Use |
| --- | --- | --- |
| `--ease-out-soft` | `cubic-bezier(.16,1,.3,1)` | Reveals, camera focus |
| `--ease-standard` | `cubic-bezier(.4,0,.2,1)` | UI state changes |
| Camera focus | 650 ms, critically damped spring (ζ = 1) | Landmark focus, recenter |
| Inertia | τ = 280 ms | Drag release |
| Entrance | 700 ms total | See §6 |
| Content stagger | 60 ms per group, at most 3 groups | Interiors |
| Guide walk | 46 u/s and 2.2 tiles/s; 8 frames at 9 fps | Locomotion |
| Theme crossfade | 290 ms | Kept from v1 |

Ambient loops use co-prime periods (29 s, 38 s, 47 s…) so nothing pulses in sync. Under reduced motion: no inertia, no walking (the guide appears at each stop with a 120 ms fade), and ambient activity is frozen.

## 9. Assistant concepts

- Conversation memory: the last 6 turns go to the server, and a **focus resolver** carries forward the active project, role or technology so "it", "that project", "the previous one" and "compare both" resolve.
- Retrieval: BM25 over a structured corpus (projects, roles, education, skills, certifications) plus alias and entity boosts, with query expansion from the conversation focus.
- Cache identity: normalised question + resolved focus entities + knowledge version + model. Context-dependent questions with unresolved references bypass the cache.
- Structured output: `{answer, sources[], projects[], destinations[], actions[], followUps[]}`, validated against the world registry. Actions render as buttons the visitor presses; nothing moves on its own.
- States for the companion: greeting, idle, listening (input focused), thinking, responding, guiding, error.

## 10. Component and visual system

Readable UI uses DM Sans; DM Mono is for metadata; Jersey 10 is only for the ASV mark and the pixel-art signage inside the cities. Controls are squared-off 10 px radius (no pills), on a single surface token per theme. Tour and camera controls form one dock at the bottom centre, with the minimap on the right. The world carries the colour and the chrome stays neutral.

## 11. Asset inventory

| Asset | Source | Use |
| --- | --- | --- |
| `world/day.webp`, `night.webp` (+ `-small`) | Existing painted island | Island scene |
| `world/city/day.webp`, `night.webp` | Existing 12 building cutouts with alpha, 354 px cells | Project City buildings |
| Guide sprite | Procedural pixel art, generated at runtime | Both cities |
| Terrain, roads, water, trees, lamps, vehicles, boats | Procedural Canvas 2D | Project City |
| Interior rooms | Procedural SVG per destination | Interiors |
| `projects/*-screen.webp` | Real product captures | Main display in each project interior |

## 12. Visual acceptance criteria

1. The guide never overlaps a building it is walking behind and never stands on water.
2. Camera drag, wheel, pinch and keys work in every state, including during a tour and with an interior open.
3. `/#projects` shows Project City first. All 12 buildings are visible, clickable and keyboard-reachable.
4. Every interior is visually distinguishable from the others in a 200 px thumbnail.
5. Day and night share identical geometry; only the lighting changes.
6. Under reduced motion all content is reachable without waiting.
7. axe reports no WCAG 2.2 AA violations on any destination.
