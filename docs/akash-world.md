# Akash World · production review

December 14, 2026 · Windows · Next.js 16.2.2 · production server on loopback. All changes are local. The [design system](../DESIGN.md) records the three directions and why the shoreline composition won. The [source audit](github-audit.md) documents projects and unresolved evidence.

## Where to go

| Place | Address | What it contains |
| --- | --- | --- |
| Island | / | Introduction, direct links, guide, maps, tours and search |
| Central Plaza | /#about | Engineering background, career direction and résumé |
| Project District | /#projects | Buildings, editorial list, filters, search and related work |
| Career Towers | /#experience | Work branch, résumé-backed additions, recommendations and academic branch |
| Technology District | /#skills | Skills directory, tool-specific case links, relevant experience |
| AI Observatory | /#automation | The AI and automation part of Skills |
| University | /#education | Graduate and undergraduate timelines |
| Hall of Distinction | /#honors | Awards and credentials |
| Collaboration Harbour | /#contact | Professional profiles, email, résumé and form |
| Recruiter | /#recruiter and /recruiter | Summary, selected work, full portfolio with readable section anchors |
| Engineering stories | /projects/{slug} | Twelve independently generated pages with source links and interactive architecture steps |

The root accepts a place query or fragment, including /?place=omnipitch. A fragment takes priority. The optional guided routes are Meet Akash, AI & automation, and Backend systems. Search opens from the header or the slash key. The assistant signals landmarks and offers explicit navigation. It cannot send a contact message on its own.

## Review and refinements

The existing wave was easy to scan but communicated little about what lived behind each marker. The first board made the stadium look like the whole product. It also placed a project card over the sea before anyone made a choice. The shipped panorama restores Akash and his role to the first reading position. The architecture gives each professional topic a visual address, and projects share a single district with equally sized buildings. The text list and continuous recruiter route avoid camera interaction.

The first render revealed a CSS collision with the old introduction and incorrect mobile rule ordering. The next render exposed panel overflow, a guide overlapping the mobile list and low-contrast daytime tiles on a night surface. The final pass separated the style sheets, reflowed the narrow inspector, moved the mobile launcher into its own space and added a separate illuminated building sheet. A keyboard test uncovered Escape clearing search text while leaving the dialog open. Escape now dismisses the search. Missing accessible names were aligned with visible copy. Filters and project layouts were retested.

## Verification

- Production build succeeded, including 21 static page generation tasks and the server chat handler. ESLint, TypeScript no-emit and git diff whitespace checks passed. Git reported newline conversion warnings on Windows. No test command was defined in package.json.
- Chrome automation covered 320, 390, 768, 1024, 1440 and 1920 CSS pixels in daylight and at night, plus 720px reflow. The overview check found no colliding marker labels. Native 200% browser zoom in a clean profile yielded 711 CSS pixels, document width 711 on both home and the project directory, and all 12 projects. Device emulation also tested 720 × 450 at 2×.
- Verified all 12 static case URLs and 30 fragment destinations including aliases, five career records and all project previews. The résumé, sitemap and both social preview endpoints responded with the expected content types. The published PDF is byte-identical to the approved November 17 file, SHA-256 09C40FDDD3B9A5F45A27BA3ED73DBD4340A4ABD9F44012FCB42B9AB526BBF5A1.
- Exercised mouse selection, drag, keyboard landmark activation, zoom limit and reset, pause, reduced motion, back and forward, theme persistence, search, project list and category filters, tour navigation, a diagram step, skill links, recruiter mode and a legacy OmniPitch query. A touch-emulated phone opened About, scrolled vertically over the map and entered Projects.
- Exercised the local Cisco answer. Simulated HTTP 503 responses for both the guide and contact form to check their fallback states. No real contact message was sent. No live model request, paid feature, authenticated demo workflow or deployment was tested.
- axe-core scans using WCAG A and AA tags through 2.2 reported zero violations in the sampled home, night, small, 2× reflow, skills, honors, projects, OmniPitch preview and case, guide and full recruiter screens. The scans and keyboard tests check semantics but cannot establish full conformance. No physical assistive-device or screen-reader listening session was performed.

## Lighthouse 13.8.0

Local Chrome lab measurements with the mobile and desktop presets. These are individual runs, subject to machine load and rounding.

| Profile | Performance | Accessibility | Best practices | SEO | FCP | LCP | TBT | CLS |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| First island mobile | 86 | 100 | 100 | 100 | 1.0 s | 2.7 s | 420 ms | 0 |
| Final mobile | 97 | 100 | 100 | 100 | 0.9 s | 2.501 s | 33 ms | 0 |
| Final desktop | 99 | 100 | 100 | 100 | 0.3 s | 0.901 s | 27 ms | 0 |

The first run identified the scene as a late-discovered CSS background. The final build preloads the visitor’s correct theme and viewport asset, splits the directory and detail modules, drops unnecessary initial font work and defers ambient SVG activity until idle. The last mobile run transferred about 384 KiB. Its exact LCP was 2500.52 ms, on the edge of the 2.5 s goal. No field Core Web Vitals or production traffic data was available.

## Evidence boundaries

The earlier résumé audit covers 44 owner repositories, including three private entries whose details remain unpublished. Keep unverified individual contributions, earlier ranking claims and imagined before-state deletions out of the site. Résumé metrics and prototype evaluations have not been independently replicated. The TerpPlanner date discrepancy is represented at year precision. Confirm older team ownership, current certification status and any finer dates before adding claims. Five live demo landing screens and three repository visuals support case studies. Four use conceptual artwork only. Illustrations represent destinations, never product evidence.

World navigation is an illustrated 2.5D experience with calibrated regions, bounded desktop camera and touch-friendly phone directory. Mobile uses normal scrolling and native browser zoom. Live AI replies depend on the optional server provider, and general model answers cannot be guaranteed correct. The site uses the pre-existing www.akashsvora.dev canonical origin. Confirm it before a deployment on another domain.
