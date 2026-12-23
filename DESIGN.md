# The Vora Atlas

Use the skyline to describe the person. City Hall faces the fountain in the middle. Every project has its own address one level down. Keep professional facts readable independently of the artwork.

## Composition decisions

| Direction explored | Strength | Cost |
| --- | --- | --- |
| Centered board with a floating project card, built and captured | Compact, tactile, one click to a project | The stadium and card dominated. The name and professional context receded. |
| Multiple islands joined by bridges, evaluated as a layout concept | Clear visual clusters, natural route for a tour | Dividing an already small phone screen between islands makes the targets tiny. Camera travel would slow a recruiter down. |
| Continuous coastal panorama with City Hall, built and selected | The shoreline leaves room for the name. The seven destinations and the Intelligence Lab share a single frame. A dedicated second level gives the projects equal space. | Requires two matched paintings and careful registration. Use a separate stacked phone layout and text directory. |

## System

- DM Sans carries all readable content. Use Jersey 10 only for ASV. DM Mono handles short timeline metadata. Use 4–8 px increments, 4.1vw desktop gutters, 5vw phone gutters and 20–36px inspector padding.
- Navy #071836 type and #094fd1 actions over a warm coastal sky in daylight. Cool white and #8cdeff over ink at night. Dark labels keep strong contrast over either painting. The inspector uses the shared text, background and border tokens from globals.css.
- Use the 1200 × 675 view box in lib/world.ts for every region. Match the shared transform for imagery and polygons. Inverse-scale labels. Recheck contact and campus targets near the edges. Compact labels collapse to pictograms on phones with a labeled two-column directory below.
- Camera transitions use a 620 ms ease-out, inspector entrances 320 ms, and theme crossfades 290 ms. Canvas traffic, reflections and lights pause on document hide, offscreen, manual pause and reduced motion. Do not animate the buildings.
- Day and night project sheets contain four columns and three rows. Use the explicit tile order in lib/world.ts, independent of editorial order. The preview should show real interface evidence when available, along with the role, contribution and links. Preserve a dedicated HTML route for every case.
- Keep illustrated controls subordinate to the work. Do not introduce scores, simulated metrics, fabricated comparisons or ranking badges.

## Living environment

The sky, open water, shore and roads share a single camera. Draw water effects only inside the sea path, with foam handled by its own coast samples. Keep the temporal phases independent, with one shared clock. Place highlights at front doors. A slow device should lose secondary animation detail before it loses interaction fidelity.

Keep tour controls in the reading surface on both wide and narrow screens. At the Project District move the same controls to the directory and into any selected preview. The guide accompanies voluntary stops and should never seize the camera. The evidence view puts genuine product screens first and explicitly identifies conceptual art. See [living island review](docs/living-island.md).
