# Master prompt: the portfolio island

Paste everything below the line into a coding agent opened at the root of the portfolio repository. Attach the five images from this folder. If the agent can read local files, the paths are enough.

---

You are the design engineer rebuilding the homepage of Akash S Vora's portfolio. Turn the hero into an illustrated pixel-art island where every landmark opens real work, and turn the experience section into a readable git diff. A recruiter must still be able to find the role, résumé and contact details within ten seconds.

## Reference images

All are in `docs/master-prompt/`.

| File | Use it for |
| --- | --- |
| `0-island-art.png` | The island artwork, 1586 × 992, with the water colour-corrected to `#3db1c1`. The original is `public/world/island.webp`. |
| `1-homepage-desktop.png` | Desktop composition, label style and project card. |
| `2-homepage-phone.png` | Phone composition. A separate layout, not a shrunken map. |
| `3-landmark-map.png` | Which landmark is which, with its clickable area. |
| `4-experience-diff.png` | The experience section. |

Match the composition, hierarchy and colour of 1, 2 and 4. They are static mockups, so refine spacing and collisions where real content needs it. Files 0 and 3 are working material. The boxes in 3 must never appear on the site.

## Before you write code

1. Read `AGENTS.md`, `PRODUCT.md`, `DESIGN.md`, `docs/design-audit.md`, and the relevant guides in `node_modules/next/dist/docs/`. This is Next.js 16.2 with React 19, and its APIs may differ from what you remember.
2. Run `git status`. The current redesign is largely uncommitted. Never discard, reset or overwrite it. Ask me before committing it, then work on a new branch named `island-home`.
3. Reply with a short plan and any conflict you found. Then build without waiting, unless something would lose work.

## Facts about this codebase

- `app/page.tsx` composes the sections. `components/sections/Hero.tsx` currently renders `components/3d/Terrain.tsx`, which the island replaces.
- Projects come from `studies` in `lib/studies.ts`. Each has `slug`, `name`, `desc`, `domain`, `skills`, `image`, `thumbnail` and sometimes `demo`. Case studies already exist at `/projects/[slug]`.
- Personal details, jobs and education come from `lib/data.ts`.
- Colour tokens are in `app/globals.css`, with light and dark themes set by `data-theme`. DM Sans and DM Mono are self-hosted in `app/fonts`.
- Keep everything else working: About, Projects, Skills, Certifications, Testimonials, Honors, Contact, the chat assistant, theme toggle, résumé link, metadata, and all existing section anchors.

## The island

### Landmarks

Create `lib/island.ts` as the single source for this table. Coordinates are pixels in the 1586 × 992 artwork: x, y, width, height. Convert them to percentages so the hit areas scale with the image. Look up names, descriptions and links by slug. Do not copy them.

| Landmark | Opens | x, y, w, h | District |
| --- | --- | --- | --- |
| Stadium | `kickoff` | 582, 295, 428, 235 | Stadium quarter |
| Lighthouse | `tidewell` | 730, 660, 130, 180 | Stadium quarter |
| Broadcast centre | `omnipitch` | 945, 510, 280, 180 | Stadium quarter |
| Cinema | `movie-mania` | 58, 280, 197, 165 | West bank |
| Diner | `biteright` | 300, 340, 145, 125 | West bank |
| Clock tower campus | `terp` | 230, 470, 250, 220 | West bank |
| Greenhouse | `delightful-drips` | 497, 555, 148, 150 | West bank |
| Observatory | AI lab: `phishing`, `snaptask`, `traffic-signs`, `poetry` | 280, 95, 305, 215 | The hill |
| Domed hall | `#education` | 655, 10, 290, 250 | The hill |
| Glass towers | `#experience` | 1075, 55, 265, 255 | The hill |
| Hospital | `healthcare` | 1235, 310, 225, 160 | East harbour |
| Container port | `#contact` | 1285, 445, 295, 205 | East harbour |

All 12 projects must be reachable. The observatory opens a card listing its four projects.

### How it behaves

- **Structure:** one optimised image with real HTML on top. Use `<button>` for landmarks that open a card and `<a>` for those that jump to a section. No WebGL, no canvas, no game engine.
- **Labels:** always visible on desktop, so nobody has to hunt. White for projects, violet for the AI lab, navy for career sections, red for the current selection.
- **Hover and focus:** the label lifts 4px and the landmark gets a soft light pool. Both states look the same.
- **Select:** the red label and the card update together. The card shows the thumbnail, name, description, "Read case study", and "Open demo" only when a demo exists. KickOff26 is selected on load.
- **Dismiss:** Escape closes the card and returns focus to its landmark.
- **Links:** selecting a project updates the URL to `?place=slug`, so a specific building can be shared. Back and forward work.
- **"View as a list":** goes to the existing project section. It is a first-class route, not a fallback.

### Motion

One entrance: labels drop in over 600ms in total, starting from the stadium. After that, only three quiet loops: one boat drifting, the lighthouse beam sweeping, and light ripples on the water. Use transforms and opacity only. Provide a visible pause control, stop when the island is off screen, and show a still scene under `prefers-reduced-motion`. Draw moving pieces as small separate sprites over empty water. Do not cut holes in the artwork or make a boat duplicate one already painted there.

### Phone, below 768px

Follow image 2. The résumé button stays in the top bar. The map window shows one district at a time, with previous and next buttons as well as swipe. Horizontal swipes must not block vertical scrolling. Project details sit under the map in normal page flow. Touch targets are at least 44 × 44px with no overlaps. Include "View all 12 projects as a list".

## The experience section

Follow image 4. Use a real tab pattern with arrow-key support: commits on the left, the selected diff on the right. On phones, each commit becomes an expandable row. Open on the full-time Cisco role.

- Green lines must come from `points` in `lib/data.ts`. Keep the numbers and qualifiers such as "estimated" exactly.
- Red lines describe how things worked before. The ones in the mockup are drafts I have not confirmed. Put them in one clearly named field, and list every one for my approval when you finish.
- Show `+` and `-` as text, so meaning never depends on colour alone. Use dates, not invented commit hashes.

## Visual system

- **Water** `#3db1c1`, **ink** `#0a1932`, **porcelain** `#fbf9f6`, **cobalt** `#124bce` for actions, **signal red** `#d4302c` for selection only, **lab violet** `#7b3fd0` for the AI lab only.
- **Pixelify Sans**, self-hosted under its open licence, for the name, the ASV mark, landmark labels and card titles. **DM Sans** for everything else. **DM Mono** only inside the diff.
- Keep the name in ink. White on this water is about 2.5:1 and fails contrast.
- The artwork carries the personality, so keep the interface plain: flat colour, 6 to 8px corners, no glass, gradients, glows or extra icons.
- **Dark theme is the island at night.** Use `public/world/island-night.webp` if it exists. Otherwise darken the day art with a navy multiply layer and add small warm lights on windows. Never invert it.
- Crisp pixels matter. Use `image-rendering: pixelated` only when scaling up, and compare it with normal smoothing when scaling down.
- Colour-correct the original water to `#3db1c1` so the image edge disappears into the page. Check every edge for a seam.

## Copy

Plain, specific, first person, sentence case. Use only facts already in `lib/`. Do not invent metrics, clients, users or awards. Do not refer to Akash with a gendered pronoun.

## Quality bar

- WCAG 2.2 AA, a logical tab order, visible focus, and useful landmark names such as "KickOff26, stadium".
- All landmarks, descriptions and links exist in the server-rendered HTML.
- Mobile Lighthouse: 90+ performance, 100 accessibility, under 200ms total blocking time. The last recorded run had a score of 71 and 1,820ms, so removing the terrain should help. Report real results, even if they miss.
- Serve responsive AVIF or WebP. Aim for under 250KB on phones. Reserve space so layout shift stays at 0.
- Remove the old terrain files only after confirming nothing imports them. Update `DESIGN.md` to describe the island.

## Verify, then report

Run lint, TypeScript and a production build. Inspect screenshots in both themes at 320, 390, 768, 1024, 1440 and 1920px. Test mouse, touch, keyboard only, reduced motion, 200% zoom and a direct `?place=tidewell` link. Compare your screenshots with the references, then fix what falls short.

Finish with: what you built, screenshots, measured results, the red diff lines awaiting my approval, and anything incomplete. Do not push or deploy.

---

## Optional: prompt for the night artwork

Use this in an image editor that accepts a reference image. Attach `0-island-art.png`, then save the result as `public/world/island-night.webp`.

> Edit this image into the same island at night. Keep the exact composition, camera angle, crop, dimensions and position of every building, road, tree, boat and rock. Keep the crisp 16-bit isometric pixel-art style. Use deep navy water, a flat and even #0b2a45 at all four edges. Add warm lit windows, glowing street lamps, bright stadium floodlights over a vivid green pitch, violet light inside the observatory laboratory, a lit cinema marquee and a glowing lighthouse lamp with no beam. Use cool moonlight on roofs and trees. Keep every building clearly recognisable. No text, letters, logos, people, borders or new objects.

Check that the landmarks still line up with `3-landmark-map.png` before using it.
