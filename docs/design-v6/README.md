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

## Second round

| Finding | Change |
| --- | --- |
| The contact form, job history, recommendations and awards sat behind a dropdown on six district pages, often repeating content above it. | Every district shows its content once, with no dropdowns. A test enforces it. Landmarks in the painting lead to the matching section. |
| Certifications appeared one at a time. | All four are visible with their issue dates, including AWS Certified AI Practitioner (December 2026). |
| The Skills page had a cropped banner and half-empty rows. | It opens like every other district and uses two balanced columns. Recruiter View shares them. |
| "Explore the island" pushed the AI & automation label under the header and cut labels off on phones. | The camera frames every landmark. Phones get a taller map. |
| The island painting was requested only after the stylesheets. | It is preloaded from the HTML (`PreloadIsland.tsx`). The phone versions are 80 KB instead of 131 KB. |

## Comparisons

- [OmniPitch before and after](omnipitch-before-after.jpg)
- [Projects side by side, day and night](projects-aligned.jpg)
- [Case studies side by side](case-studies.jpg)
- [Recruiter View on a phone, before and after](recruiter-phone-before-after.jpg)
- [Contact, before and after](contact-before-after.jpg)
- [Achievements, before and after](achievements-before-after.jpg)
- [Island framing, before and after](island-before-after.jpg)
- [Districts at night](districts-night.jpg)
- [Skills in both themes](skills-day-night.jpg)
- [Assistant beside the guide, and the studio at night](assistant.jpg)

## Verification

The production build, ESLint, TypeScript, 87 unit and integration tests, 3 smoke tests and 23 browser tests passed. The browser tests include the axe scan. 156 views (13 pages, six widths, both themes) had no horizontal overflow, page errors or failed requests. All six tours ran from start to finish.

| Mobile home page, local | Before | After |
| --- | --- | --- |
| Main content visible, throttled connection | 3.8 s | 2.2 s |
| Main content visible, Lighthouse simulation | 3.6 s | 3.4 s |
| Lighthouse performance score | 88 | 90 |

The throttled "before" already included the smaller artwork. These are single local runs, apart from the simulated "before", which was the same in three runs. Desktop scored 98 before the second round and was not measured again.

The five live demos and the listed Cisco Credly and LinkedIn pages returned HTTP 200, and the AWS badge page opened. GitHub search lists all 12 public project repositories as public. Not verified: message delivery from the contact form (no delivery key in this environment), the live model provider, physical phones and screen readers.
