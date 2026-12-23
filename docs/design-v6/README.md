# Final craftsmanship pass · 23 December 2026

Baseline: `a69d387` on `main`. Reviewed at 320, 390, 768, 1024, 1440 and 1920 px in both themes.

## Audit

| Priority | Finding | Change |
| --- | --- | --- |
| P0 | OmniPitch used a split screen with its own tabs, sidebar and footer. The other 12 projects shared one layout. | The studio is now the hero illustration of the shared layout. Its six objects lead to the matching sections of the page. |
| P0 | The Terrapin Events case study never showed its architecture or technology. The seat simulation replaced them. | Every case study has the same order: cover, problem, workflow beside architecture and technology, optional demonstration, contribution beside results, related projects. A test enforces it. |
| P0 | Descriptions opened in different ways and roles used different formats. | Each description starts with what the project is. Roles read as Solo, Pair or Team project, followed by a qualifier such as Course fork. |
| P0 | Workflows opened on step 2 or 3. | They open on step 1. |
| P1 | Dates, tour stops and metadata used monospace text. | They use DM Sans with tabular figures. |
| P1 | The Recruiter View header wrapped on phones and split the logo. | One line at 320 px and up. |
| P1 | The theme icon moved sideways between day and night. | Both icons share one position. |
| P1 | The open assistant covered the guide's welcome card on desktop. | The card moves beside the conversation. |
| P1 | A link to Certifications opened above the certifications. | It opens on them. |
| P2 | Java was hard to see at night and Next.js became a blank disc. | Both marks are legible. |
| P2 | The next arrow was missing from the location bar on tablets. | Restored. |
| P2 | City labels mixed title case and sentence case. | They match the project names. |

About 480 lines of studio CSS were retired with the split screen.

## Comparisons

- [OmniPitch before and after](omnipitch-before-after.jpg)
- [Projects side by side, day and night](projects-aligned.jpg)
- [Case studies side by side](case-studies.jpg)
- [Recruiter View on a phone, before and after](recruiter-phone-before-after.jpg)
- [Skills in both themes](skills-day-night.jpg)
- [Assistant beside the guide, and the studio at night](assistant.jpg)

## Verification

The production build, ESLint, TypeScript, 86 unit and integration tests, 3 smoke tests and 23 browser tests passed. The browser tests include the axe scan. The 84 captured views had no horizontal overflow, page errors or failed requests.

Local Lighthouse runs on the home page scored 88 on mobile in each of three runs (LCP 3.6 s, blocking time 120 to 140 ms) and 98 on desktop. These come from a different machine than the earlier log, so the two are not comparable. Mobile LCP is above the 2.5 s goal.

The five live demos and the listed Credly and LinkedIn pages returned HTTP 200. Not verified here: GitHub links (blocked by the review environment), the live model provider, physical phones and screen readers.
