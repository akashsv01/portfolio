# Portfolio design review · December 14, 2026

These are editorial assessments of the earlier build. They describe the baseline at local port 3042. The captures are labeled by CSS viewport width. Scores are judgments, separate from the automated checks.

| Priority | Area | Before / 10 | Evidence and corrective direction |
| --- | --- | ---: | --- |
| P0 | Technical credibility | 5 | The earlier page overstated academic rank and assigned a specific retrieval architecture to the Cisco troubleshooting work. Neither appears on the approved résumé. Role and project records needed reconciliation with chat. |
| P0 | Projects | 4 | Six case studies used schematic plots with an index-based join to another array. Recent systems were missing, forks lacked attribution and the reader could not inspect a specific implementation. |
| P1 | First impression | 7 | The centered name reads immediately but the one-line pitch could describe many engineers. Connect the first visible actions with products, automation and production responsibility. |
| P1 | Storytelling | 5 | Multiple sections repeated academic status. The strongest story is what changed for other engineers working with network logs. |
| P1 | Recruiter appeal | 5 | A recruiter had to infer graduation timing and available roles. The old download and displayed skills did not present a consistent current record. |
| P1 | Navigation | 7 | The landscape offered only three links and no previews. The mobile menu came before the buttons to its left in keyboard order. Project routes had no theme control. |
| P1 | Mobile | 6 | At 390px the chat button occupied a corner needed for reading and form input. The tiny network buttons and stacked links made exploration harder. |
| P1 | Accessibility | 7 | Labeled controls still left gaps in practical use. The guide needed a live log, clearer field outline and reliable keyboard return. Some landscape labels were only 10px. |
| P1 | Performance | 5 | Earlier mobile Lighthouse lab run scored 69 with about 3.1s total blocking time. This machine showed CPU contention, so the score does not represent field data. |
| P1 | Animation fluidity | 5 | A short desktop requestAnimationFrame sample was about 275ms per callback during the initial inspection. Filling a large canvas for every single contour was wasteful. |
| P1 | Motion design | 6 | Hero labels stayed fixed while the terrain moved. Pages and testimonials lacked consistent entrance timing. Transitions should confirm a selection or help track an object. |
| P2 | Visual identity | 7 | ASV and the terrain gave the site a voice. Case pages and the generic bubble did not carry it forward. |
| P2 | Originality | 6 | A centered greeting flanked by two hills was predictable. Build a navigable ridge, keep contact and proof close to the story. |
| P2 | Typography | 7 | Body copy and headings were legible. Oversized central type and small monospaced annotations left too few intermediate levels. |
| P2 | Color | 7 | Icy panels and cool white had limited separation. Rebalance daylight warmth, navy contrast, horizon haze and midnight highlights separately. |
| P2 | Layout | 6 | The mobile project rows hid discipline labels and omitted previews. Repeated split sections created an overly uniform pace. |
| P2 | Micro-interactions | 6 | Hover scaled the abstract artwork without explaining it. The architecture list was static. Give each step an inspectable consequence. |
| P2 | Light mode | 7 | Thin blue dots on pale grey lost depth at phone widths. The hero needs a more substantial foreground. |
| P2 | Dark mode | 8 | Dark surfaces held up well, but broad use of cyan made the assistant, controls and accent art compete. |
| P2 | Overall craftsmanship | 6 | The site felt split between a polished hero and placeholder-like project treatment. The résumé, project data, guide and responsive behavior needed to agree. |
| P3 | Optional follow-up | — | Add measured field vital reporting after deployment if analytics consent and hosting are decided. No analytics were installed. |

## Follow-up

The project review is in [github-audit.md](github-audit.md). Existing verified recommendations, credentials and award images remain available. The final landscape uses a live height field, multiple depth layers, navigation anchors derived from the rendered heights, and a motion switch. The guide uses local evidence for common questions and the existing optional server route for open-ended questions. Visual captures should be interpreted as snapshots of a moving surface.

## Final local checks

Next.js generated all 12 case routes and passed TypeScript. The layout sweep used 390, 768, 1024, 1440 and 1920 CSS pixels with both color schemes. Additional short-screen checks included 320 and 701 px. The frame sequence exposed button wrapping on small phones and label crowding at tablet widths. The refined version trims small-screen controls and gives the labels additional clearance. The assistant shows its answer beside or above the landscape when space permits, and switches to a full-height panel further down the page.

A worker draws the landscape using OffscreenCanvas when supported. In a separate test the worker was disabled, the Canvas fallback appeared and the motion control paused both implementations. All eight navigation destinations were exercised by keyboard. The local guide was tested with résumé, projects, skills, experience, AI and hiring questions. No real Web3Forms submission or live model completion was made.

| Mobile Lighthouse | Local production run |
|---|---:|
| Performance | 71 |
| Accessibility | 100 |
| Best practices | 100 |
| SEO | 100 |
| Largest contentful paint | 1.1 s |
| Cumulative layout shift | 0 |
| Total blocking time | 1,820 ms |
| Speed index | 3.9 s |

The 95 performance goal remains unmet. Schedule and hardware variability were significant across headless Chrome tests. A 100-frame sample averaged roughly 43 ms per browser callback at 1440 px and 41 ms at 390 px. These intervals measure the main browser animation clock, not GPU presentation times. A 60 FPS claim would be unsupported. No field INP was measured. A high-priority follow-up is to profile React startup, layout and raster costs on representative hardware and a deployed origin. The accessibility scores are automated checks, not a complete accessibility certification.
