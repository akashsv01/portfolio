# Critique of the v2 interiors (rejected)

`v2-interiors-rejected.png` shows all nine interiors as shipped in the first v2 pass. The owner rejected them, and this review agrees.

## Why they read as prototypes

| Failure | Evidence | Root cause |
| --- | --- | --- |
| Primitive geometry | Every room is two flat wall polygons plus a floor diamond (`Room.tsx`). | Rooms were generated procedurally in SVG with a few dozen shapes; the island has thousands of hand-painted details. |
| Empty space | 60–70 % of each stage is bare wall or bare floor. | No furniture, props or architecture. "Dressing" means four rectangles at most. |
| One composition repeated nine times | Same camera, same corner, same proportions in every room. | One shared geometry with recoloured fills. |
| No light | Flat fills, one radial glow, no cast or contact shadows. | SVG flat colour; nothing models a light source. |
| Two art styles | Painted pixel-art island and buildings next to flat-vector interiors. | Interiors were never drawn in the island's medium. |
| Floating text boxes | White cards skewed onto walls; the text is hard to read at an angle. | Content was pasted into the scene instead of being designed into it. |
| Generic sections below | The old portfolio sections repeat underneath each stage. | The scene was decoration on top of an unchanged page. |
| Nothing alive | No people, no equipment running, no screens changing. | No ambient layer for interiors. |
| Nothing to explore | The only interactions are the cards. | Objects were not interactive because there were no objects. |

## What the correction must do

1. Interiors are drawn in the **same medium as the island**: a richly detailed, painted isometric pixel-art diorama, with the same light direction (warm key light from the upper left), outline weight and pixel density.
2. Content lives in **objects**: monitors, cabinets and display walls are hotspots. Selecting one opens a readable, unskewed inspector beside the scene. No perspective text.
3. A small **ambient layer** animates the parts of the painting that would move: screens, lights, people.
4. Build **one vertical slice** first (Island → walk → Project City → OmniPitch → interior → case study → back). Judge it against the island. Only then extend it.
5. If the art cannot be produced with the tools available, say so. Do not ship placeholder geometry as final work.
