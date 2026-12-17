# Akash S Vora — Portfolio

The [development handover](docs/DEVELOPMENT_HANDOVER.md) covers the two maps, twelve buildings, professional exhibits, tour state, local assistant, artwork tools and production checks. See the [design review](docs/design-v4/README.md) for the original audit and [verification report](docs/design-v4/results.md) for the current limits. For a preview without external model calls, set `ASV_OFFLINE=1` in the server environment.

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

- Edit the résumé-backed employment and education records in `lib/data.ts`, skill groups in `lib/skills.ts`, and certifications and honors in their respective files in `lib`. Replace `public/resume.pdf` with the approved PDF.
- Add each project once in `lib/projects/featured.ts` or `lib/projects/archive.ts`. `lib/studies.ts` derives source links and art paths and combines the entries for static case pages, the gallery and chat. Keep the slug stable, update the source revision, specify the role, and include a demo only after checking the deployed page. Use a matching 3:2 WebP and a `-small.webp` in `public/projects`.
- [Engineering audit](docs/github-audit.md) and [illustration prompts and credits](docs/artwork.md). No database is required.
- The layout loads local DM Sans, DM Mono and Jersey 10. The theme follows the system until a visitor sets a preference, stored under `asv-theme`.
- The contact form uses `NEXT_PUBLIC_WEB3FORMS_ACCESS_KEY`. Configure this public client key in the local environment and your deployment before building. Direct email works independently.
- The home route uses paired WebP scenes, a separately animated Canvas 2D environment, registered SVG regions and HTML labels. Update `lib/world.ts` with each new building, tile location and skill relationship. The map camera, search, tours and project panels live in `components/world`. [Design notes](DESIGN.md) and [living island verification](docs/living-island.md) cover layout, interaction and checks.
- Use `/#projects`, `/?place=omnipitch`, `/#experience` or `/projects/omnipitch` for direct navigation. On desktop, press / to search, Escape to return, and use +/- and the arrow keys on the map. The phone layout scrolls normally.

### Portfolio assistant (optional chat)

The guide answers common hiring and project questions locally using curated portfolio data. Questions it cannot match are sent to the optional chat API. The API calls **Groq** on the server using the [OpenAI-compatible API](https://console.groq.com/) (`openai` SDK, `baseURL` `https://api.groq.com/openai/v1`) with **retrieval from your own data** (`lib/data.ts`, optional `content/portfolio-knowledge.md`, and cached GitHub public-repo metadata). Lexical matching only — no separate vector DB or embedding API in this repo.

1. Create an API key in the [Groq console](https://console.groq.com/keys).
2. Add to `.env.local` (never commit real keys):

   ```bash
   GROQ_API_KEY=your_key_here
   ```

   Optional: `GROQ_MODEL=llama-3.1-8b-instant` to override the default in `lib/chat/constants.ts`.

3. Restart `npm run dev`. Without `GROQ_API_KEY`, curated answers, document downloads and section links still work. The guide offers a contact link for questions requiring the model.

Rate limits are applied per IP in `lib/chat/rateLimit.ts`. To **reduce LLM calls**, the route serves **static replies** for common greetings/thanks and uses an **in-memory response cache** (exact + semantic keys, 24h TTL, LRU cap) for repeat questions; README-backed answers are not cached. Retrieval uses **fewer lexical chunks** by default; identity/experience paths still pull enough context.

Groq applies its own **rate and usage limits**; see the [Groq docs](https://console.groq.com/docs/rate-limits) and your dashboard if you see **429** errors.

The assistant also pulls **public repository metadata** from GitHub (name, description, topics, language) for the username in `lib/data.ts`, cached for several minutes. For “how it was implemented” or “main purpose” style questions, it may fetch the repo **README** (extra GitHub API call). Optional **`GITHUB_TOKEN`** in `.env.local` raises the [GitHub REST rate limit](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api) for those calls.

### Portfolio checks

With the production server running, run `node --test tests/world.test.mjs`. Set `$env:PORT='3042'` in PowerShell if previewing on 3042. The smoke tests are read-only and local. They verify semantic links, the PDF signature, project routes, architecture controls, the sitemap and scene assets.

The ambient engine is in `components/world/scene`. Add a destination in `lib/world.ts` and match its entrance point in `scene/coordinates.ts`. Edit routes and stop narration alongside the destination metadata. The tour chooser stores only the last unfinished route and stop in session storage.

### Other scripts

| Command        | Description                |
| -------------- | -------------------------- |
| `npm run build` | Production build           |
| `npm run start` | Run production server (after `build`) |
| `npm run lint`  | Run ESLint                 |

---

## Deploy

This app is a standard Next.js project and is designed for [Vercel](https://vercel.com) or any host that supports Node. Add **`GROQ_API_KEY`** (and optional **`GROQ_MODEL`**) in the host’s environment variables — **never** as `NEXT_PUBLIC_*`. See the [Next.js deployment docs](https://nextjs.org/docs/app/building-your-application/deploying) for details.
