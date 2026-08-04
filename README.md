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

## Deployment

- **Backend**: any Node host (Render, Railway, Fly.io). Set `ANTHROPIC_API_KEY`
  and `CLIENT_ORIGIN` (the deployed frontend's URL) as environment variables.
  The vector index and embedding model are rebuilt at boot from the committed
  markdown files, so there's no persistent volume to manage.
- **Frontend**: Vercel or Netlify, same as the main portfolio site. Set
  `VITE_API_BASE_URL` to the deployed backend's URL.
- Once deployed, add a project card to `portfolio-site/src/data/projects.js`
  linking to the live demo and this repo.

## Notes

- `/api/search` is rate-limited (10 requests/minute/IP) since it's a public
  demo making a paid Claude call per search.
- The seed job descriptions (SIGMA, Northwind Health, Voltage Games, etc.) are
  fictional, written for this demo.
