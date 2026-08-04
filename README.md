# Job Description RAG / Semantic Search

A small full-stack demo: a corpus of job-description markdown files, embedded
locally and stored in an in-process vector index, searchable with natural
language (e.g. "what kind of company is SIGMA?") through Claude.

- **Browse**: list and read the source job descriptions in the browser.
- **Search**: ask a natural-language question, get a synthesized answer plus
  the specific job-description excerpts it was drawn from.

## How it works

- **Data**: markdown files with frontmatter (`title`, `company`, `location`,
  ...) under [`server/data/jobs/`](server/data/jobs). Each file is split into
  chunks by its `##` sections (About the Company, Responsibilities, ...).
- **Embeddings**: computed locally with [Transformers.js](https://huggingface.co/docs/transformers.js)
  (`Xenova/all-MiniLM-L6-v2`) — no API key, no per-query cost.
- **Vector index**: [`vectra`](https://www.npmjs.com/package/vectra), a
  pure-JS, file-backed local index. It's rebuilt from the markdown files every
  time the server starts, so there's no external database to provision.
- **Answer generation**: the retrieved chunks are sent to Claude
  (`@anthropic-ai/sdk`), which synthesizes a short answer grounded in that
  context.

## Project layout

```
server/   Express API — ingestion, vector search, Claude call
client/   React (Vite) frontend — search UI, job list, job detail
```

## Local development

### 1. Backend

```bash
cd server
npm install
cp .env.example .env   # then fill in ANTHROPIC_API_KEY
npm run ingest          # one-time: parse + embed the seed jobs, build the index
npm run dev              # starts the API on http://localhost:8787
```

`npm run dev` re-runs ingestion automatically on startup, so `npm run ingest`
is really just for checking the pipeline works in isolation.

### 2. Frontend

```bash
cd client
npm install
cp .env.example .env   # defaults to http://localhost:8787, change if needed
npm run dev              # http://localhost:5173
```

## Adding your own job descriptions

Drop more `.md` files into `server/data/jobs/`, following the existing
frontmatter + `##`-section pattern, then re-run `npm run ingest` (or just
restart the server).

## Syncing from Google Drive (optional)

`server/scripts/sync-drive.js` pulls markdown files (or native Google Docs,
exported to markdown) from a Drive folder into `server/data/jobs/`. It's a
dev-time script — the deployed app never talks to Drive directly.

1. Create a Google Cloud service account and enable the Drive API.
2. Share the target Drive folder with the service account's email (Viewer is
   enough).
3. Download the service account's JSON key; set
   `GOOGLE_APPLICATION_CREDENTIALS` (path to the key) and `DRIVE_FOLDER_ID` in
   `server/.env`.
4. Run:

   ```bash
   cd server
   npm run sync:drive
   npm run ingest
   ```

## Deployment (single service, for interview demos)

This app needs one thing a plain serverless deploy doesn't give you cleanly:
a **long-running process**, because the vector index is built once in memory
at boot rather than per-request. So the simplest setup is one persistent Node
service — [`render.yaml`](render.yaml) sets this up as a Render "Blueprint":
it builds the React app and has the same Express process serve both the
static build and the `/api/*` routes. One URL, one dashboard, no CORS.

1. Push this repo to GitHub.
2. In Render: **New +** → **Blueprint** → point it at the repo (it reads
   `render.yaml` automatically).
3. Set the two secret env vars it asks for: `ANTHROPIC_API_KEY` and
   `DEMO_ACCESS_CODE` (see below — pick your own passphrase, not your API
   key).
4. Deploy. Your demo is live at the `*.onrender.com` URL Render gives you.

**Cold starts / cost**: `render.yaml` uses Render's **free** plan, which
sleeps after ~15 minutes of no traffic. That's actually convenient for
interview use — you're not paying for or maintaining anything between demos.
The tradeoff is a ~30-60s wake-up (reloading the embedding model + rebuilding
the index) on the first request after it's been asleep. **Open the URL
yourself a couple of minutes before the interview starts** to warm it up, and
it'll be snappy for the rest of the call. If you'd rather it never sleep,
change `plan: free` to `plan: starter` in `render.yaml` (~$7/mo).

Prefer two separate services instead (e.g. a static frontend on Vercel/Netlify
+ this backend elsewhere)? That still works — just don't run the client build
step, set `CLIENT_ORIGIN` on the server to the frontend's URL, and
`VITE_API_BASE_URL` on the frontend to the backend's URL.

Once deployed, add a project card to `portfolio-site/src/data/projects.js`
linking to the live demo and this repo.

## Keeping the demo safe to leave public

`/api/search` is the only endpoint that costs money (one Claude call per
search), so it's the only one gated:

- **Access code**: set `DEMO_ACCESS_CODE` on the server to a passphrase you
  make up (never your real Anthropic key — that must never reach the
  browser). The Search page has a small "unlock" field; whatever's typed
  there is stored in that tab's `sessionStorage` and sent as a header. The
  server checks it before calling Claude. This isn't real authentication —
  it's just enough friction that a public link doesn't get scraped. Leave the
  env var unset locally to skip the gate entirely.
- **Per-IP rate limit**: 10 searches/minute/IP, regardless of access code.
- **Global hourly cap**: `SEARCH_HOURLY_CAP` (default 60) hard-caps total
  Claude calls per hour across everyone, as a backstop if the access code
  ever leaks.
- Browsing job descriptions (`/api/jobs`) is intentionally left open — it's
  free and it's the point of the demo.
