# First walk and design review

The [December 16 verification report](results.md) records the implementation, test outcomes and limits. The [development handover](../DEVELOPMENT_HANDOVER.md) describes the code and commands. This page preserves the initial findings.

15 December 2026 • main-g6b362 • c23ab88e4f674249de8787d53fe7fc3081f4da07

The working tree had no staged, unstaged or untracked changes before this pass. This existing commit is the checkpoint. No push or deployment.

## Live observation before application edits

In the built-in browser, I opened http://localhost:3000/ in a fresh tab, chose Take a tour, then Island tour, and advanced at every stop through Contact without skipping. I finished, refreshed and checked the hydrated controls on the Contact page. A separate fresh Chrome context at 1440 × 900 repeated the complete tour with screenshots and measured click to exploring state. A second run entered all seven district interiors by their labels and all twelve buildings with focus and Enter. The baseline screenshots, timing log and extracted exhibit text live in the before and beforeTour folders of the local review pack.

| Priority | Reproduction and evidence | Design response |
|---|---|---|
| P0 | Finish on Contact, refresh and wait for hydration. Zero replay actions. Even the conclusion only offers Explore freely. See beforeTour/return.jpg. | Keep a header action on every route. Separate resume, restart, completion and introductory copy. |
| P0 | Time the six legs. About 9.72s, Career 10.79s, City 12.74s, Skills 11.24s, Education 9.02s, Harbour 11.06s. Instrumentation includes one screenshot per leg. | Establish direction, edit the middle out of long walks, then show the last approach. Preserve pause, recenter and instant arrival. |
| P0 | Watch the first walk out of the harbour. The guide crosses the trees behind the retaining wall. The lighthouse can hide it. The tablet camera can leave the small map outside the scrolled viewport after a stop. | Trace the actual paths, relocate the arrival point, follow a protected central zone and reset scroll on scene changes. |
| P0 | At tablet width, progress through the third stop. The city can occupy only the very top of a deep flat blue area. A sliver of the previous view remains at arrival. | Unify CSS and camera framing. Eliminate old sheet geometry at compact widths. |
| P1 | Inspect About at night. Wall text loses contrast, white heading text disappears on cream placards, adjacent signs collide and the guide covers the start of the text. See before/about.jpg and beforeTour/stop0.jpg. The AI observatory's section title is Technical skills. | Retire the checkerboard rooms. Build site-specific, legible exhibits. Reserve space for dialogue. |
| P1 | Compare before/city.jpg and beforeTour/day.jpg. Repeating ocean grain, bare tile edges, isolated buildings and an empty square break the relationship with the main island. | Prefer a hand-planned headland with bays, terraces, streets and a coherent light field. Keep real building hit regions. |
| P1 | In Project City at small widths, labels obscure unlabelled roofs. On the island at 1440 × 900, Education is clipped at right. | Prioritize visible signposts and a complete street index, give keyboard targets their own camera framing. |
| P2 | The real studio screen and clickable rundown are worth retaining. Case-study text and reviewed technical diagrams are more informative than a wall of tiny simulated signs. | Focus the studio, use its actual interface evidence, preserve separate engineering pages and direct recruiter access. |
| P3 | Existing assistant tests missed a second-project reference and contextual navigation. See assistant.md. | Evaluate full conversations independently from mocked provider calls. |

## Design decisions

The original welcome screen repeats the tour and résumé calls to action. Use a single permanent Tours control and let the introductory editorial block lead to exploration and recruiter reading. Keep the harbour and skyline visible. Pair the guide’s warm jacket with the gold domes and use an ink navigation surface during travel. The guest should see the character before the next door and the location before a long paragraph.

A generic 3D blockout would sacrifice the supplied architecture, window detail and the existing lighting pairs. An equally spaced flat archipelago would multiply open water and increase pan distance. The chosen concept keeps a single coast per scene and combines a pre-rendered relief with live actors and interactive buildings. This keeps geographic coordinates stable on keyboard, touch and low-powered devices. The rendered boards are design proposals, not QA screenshots. No paid image service was used.
