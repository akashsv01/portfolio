# Akash World v3 — environmental art correction

December 15, 2026. This pack replaces the v2 interiors, which were rejected (see `../design-v2/critique/`). It records the art direction, the one reference produced so far, and the vertical slice built to the new standard.

## Art direction

- **Medium:** painted isometric pixel-art dioramas, the same medium as the island (`public/world/day.webp`) and the Project City building cutouts (`public/world/city/*.webp`). There are no procedural SVG rooms.
- **Camera:** an elevated three-quarter isometric cutaway with the front walls removed, so the building's architecture frames the room.
- **Light:** a warm key light from the upper left and soft contact shadows. Screens and lamps are the only emissive sources.
- **Night:** the **same image relit**, not a new painting. A moonlit grade, with glow kept only in measured emissive regions (screens, light strips, lamps). The geometry is identical by construction (`refs/` and the relight script described below).
- **Content:** objects are the navigation. Each meaningful object is a hotspot. Selecting it opens one readable, unskewed panel beside the scene (desktop) or below it (phone). For OmniPitch the panel is a broadcast **rundown**, because the room is a broadcast studio.
- **Life:** a canvas layer over the painting animates what would move: camera tally lights, the ON AIR lamp, players and a pass line on the tactical wall, monitor flicker, a live audio waveform, and the guide standing on the floor, turning and pointing at the selected object.
- **Entrance:** the building's own Project City sprite expands and dissolves while the cutaway scales into place (about 600 ms, skipped by a click, instant under reduced motion).

## Reference produced

| File | Source | Status |
| --- | --- | --- |
| `refs/omnipitch-studio-day.png` | Generated with Figma's image tool (gpt-image-2.5), 1536 × 864 | Approved by the agent as matching the island's quality; used in the site |
| `refs/omnipitch-studio-night.png` | Relit from the day image (Python, Pillow + NumPy) | Used in the site |

The prompt is kept in `prompts.md` so the remaining destinations can be generated in the same style.

## Vertical slice (built and verified)

`slice/` holds captures from the production build:

1. `1-island-guided-walk.png`: the guide walks the island path network on the AI & automation tour while the camera follows.
2. `2-project-city-walk.png`: the tour crosses the gateway into Project City; the camera re-frames on the guide and the guide walks to OmniPitch.
3. `3-entrance.png`: the building sprite opens into the cutaway.
4. `4-studio-day.png`: the OmniPitch broadcast studio with six object hotspots and the rundown.
5. `5-studio-night-wall.png`: night, with the tactical wall selected; the real product screen appears in the rundown.
6. `6-case-study.png`: the full case study page.
7. `7-returned.png`: browser Back restores the studio.
8. `8-phone.png`: the studio and Project City on an iPhone 13 profile.

Checks run: production build, TypeScript, ESLint, smoke tests (3 of 3), and axe WCAG 2.2 AA scans of the studio (day, night, phone), Project City, home and the tour chooser, all clean after one contrast fix. The journey script ran with no page errors.

## Not yet done (honest status)

- Only **OmniPitch** has a painted interior. The six district interiors and the other eleven projects still use the rejected v2 rooms until this slice is approved and their paintings are generated.
- Each new painting needs one generation call, a review against the island, a relight, and hotspot and ambient coordinates measured on the image (roughly 30–45 minutes per destination).
- The tour does not survive a round trip to a case study page (the interior and camera do).
