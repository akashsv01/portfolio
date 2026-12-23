# The Vora Atlas · 23 December 2026

A refinement of the deployed version `3fc2635`. The island, city and project art are kept.

## Comparisons

Each pair is the deployed version and this one at the same size.

- [Home and Project City](home-and-city.jpg)
- [Intelligence Lab and a project](lab-and-project.jpg)
- [Experience, Achievements, Education and Recruiter View](professional.jpg)
- [Night](night.jpg)
- [Phone](phone.jpg)

## Checks

| Check | Result |
| --- | --- |
| TypeScript, ESLint, production build | Pass |
| Unit and integration tests | 94 pass |
| Browser tests, including the automated accessibility scan | 29 pass |
| Smoke tests | 3 pass |
| Six guided tours, start to finish | Every stop arrives, no page errors |
| Contact form | Empty, invalid, sending, sent, rejected and offline states work. Delivery was stubbed |
| Lighthouse desktop | 98 |
| Lighthouse mobile, simulated slow phone | 84 to 86. The deployed version scored 87 to 91 on the same machine |

## Not tested

Real phones, screen readers, Safari and Firefox, the optional live model behind ASV.ai, and a real contact form delivery from this version.
