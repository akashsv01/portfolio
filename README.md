# Akash S Vora — Portfolio

The [development handover](docs/DEVELOPMENT_HANDOVER.md) covers the two maps, thirteen projects, professional exhibits, tour state, local assistant, artwork tools and production checks. See the [design review](docs/design-v5/README.md) for the original audit and [verification report](docs/design-v5/results.md) for the current limits. For a preview without external model calls, set `ASV_OFFLINE=1` in the server environment.

Personal portfolio site: Akash World is an illustrated island with a career archive, technology explorer, engineering case studies, a portfolio guide and a [direct recruiter view](http://localhost:3000/recruiter). Built with [Next.js](https://nextjs.org) (App Router), React, TypeScript, and Tailwind CSS.

## Run locally

**Requirements:** [Node.js](https://nodejs.org/) 20+ (LTS recommended) and npm.

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Start the dev server**

   ```bash
   npm run dev
   ```

3. **Open the site** in your browser at [http://localhost:3000](http://localhost:3000) (Next.js uses port **3000** by default; if that port is busy, the terminal will print the URL it actually uses).

If Windows reports a Turbopack file lock during development, stop the development server and run `npm run dev -- --webpack`.

### Content and themes

- Edit the resume-backed employment and education records in `lib/data.ts`, skill groups in `lib/skills.ts`, and certifications and honors in their respective files in `lib`. Replace `public/resume.pdf` with the approved PDF.
- Add each project once in `lib/projects/featured.ts` or `lib/projects/archive.ts`. `lib/studies.ts` derives source links and art paths and combines the entries for static case pages, the gallery and chat. Keep the slug stable, update the source revision, specify the role, and include a demo only after checking the deployed page. For a private team project set `privateRepo: true` and omit the demo unless a public build is available. Use a matching 3:2 WebP and a `-small.webp` in `public/projects`.
- [Engineering audit](docs/github-audit.md) and [illustration prompts and credits](docs/artwork.md). No database is required.
- The layout loads local DM Sans, DM Mono and Jersey 10. The theme follows the system until a visitor sets a preference, stored under `asv-theme`.
- The contact form uses `NEXT_PUBLIC_WEB3FORMS_ACCESS_KEY`. Configure this public client key in the local environment and your deployment before building. Direct email works independently.
- The home route uses paired WebP scenes, a separately animated Canvas 2D environment, registered SVG regions and HTML labels. Update `lib/projectCity.ts` for building placement, `lib/world.ts` for narration, and `lib/skills.ts` for skill relationships. Run `node scripts/art/pavilion.cjs` to rebuild the Terrapin Events artwork. The map camera, search, tours and project panels live in `components/world`. [Design notes](DESIGN.md) and [portfolio verification](docs/design-v5/results.md) cover layout, interaction and checks.
- Use `/#projects`, `/?place=omnipitch`, `/#experience` or `/projects/omnipitch` for direct navigation. On desktop, press / to search, Escape to return, and use +/- and the arrow keys on the map. The phone layout scrolls normally.

### Portfolio assistant (optional chat)

ASV.ai answers questions from the local portfolio records. It works without an account, a GitHub token or a database. A server route checks the question and current location, applies a per-IP rate limit and returns a grounded answer. If the route is unavailable the browser can still answer locally. On-page conversations stay in memory during client-side navigation. Refreshing clears them.

To guarantee an offline preview in PowerShell run `$env:ASV_OFFLINE="1"` before `npm run dev` or `npm run start`. The optional server-side provider chooses one supporting detail from public portfolio facts. It receives a list of options and cannot supply links, actions or free-form answers. The server caches valid choices in memory for up to 12 hours. See `app/api/chat/provider.ts` and `lib/assistant/serve.ts`. Provider access may incur costs. It requires `GROQ_API_KEY`, is opt-in in development with `ASV_ENABLE_PROVIDER=1` and is enabled with a key in production unless explicitly disabled. `ASV_OFFLINE=1` takes precedence. Keep keys server-side.

### Portfolio checks

With the production server running, run `node --test tests/world.test.mjs`. Set `$env:PORT='3042'` in PowerShell if previewing on 3042. The smoke tests are read-only and local. They verify semantic links, the PDF signature, project routes, architecture controls, the sitemap and scene assets.

The ambient engine is in `components/world/scene`. Add a destination in `lib/world.ts` and match its entrance point in `lib/islandNav.ts` or `lib/projectCity.ts`. Edit routes and stop narration alongside the destination metadata. Session storage records the current route and stop by ID, plus the completed routes available for replay.

### Other scripts

| Command        | Description                |
| -------------- | -------------------------- |
| `npm run build` | Production build           |
| `npm run start` | Run production server (after `build`) |
| `npm run lint`  | Run ESLint                 |
| `npm test` | Navigation, exhibits, tour and assistant tests |
| `npm run test:e2e` | Browser tests against the production server on port 3042 with Chromium installed. Set `BROWSER_CHANNEL=chrome` to use local Chrome. |

---

## Deploy

This app is a standard Next.js project and is designed for [Vercel](https://vercel.com) or any host that supports Node. The optional model key belongs in the host's server environment only. See the [Next.js deployment docs](https://nextjs.org/docs/app/building-your-application/deploying) for details.
