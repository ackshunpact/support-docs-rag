# Support Docs RAG + Reporting

A full-stack demo built on real, public data: 60 top-voted Server Fault (the
sysadmin Stack Exchange site) Q&A threads, embedded locally and stored in an
in-process vector index, searchable with natural language through Claude —
plus a reporting dashboard over the same corpus.

- **Search**: ask a natural-language question ("how do I check if a port is
  open?"), get a synthesized answer with inline `[1]` citations linking to
  the specific threads it was drawn from. Supports follow-up questions in the
  same conversation.
- **Browse**: list and read the source Q&A threads in the browser.
- **Report**: tag frequency, score/view stats, and a **content-gap list** —
  real high-traffic Server Fault questions that never got an accepted answer,
  the kind of coverage gap a support/docs team would actually track.

## Why Server Fault

Stack Exchange content is **CC BY-SA licensed** — free to reuse and adapt
with attribution. That's a meaningfully different footing than scraping
copyrighted job postings or product docs: there's no ambiguity about whether
this is safe to host in a public demo.

## How it works

- **Data**: [`server/scripts/fetch-serverfault.js`](server/scripts/fetch-serverfault.js)
  pulls real Q&A from the public [Stack Exchange API](https://api.stackexchange.com/)
  — top-voted answered questions become the searchable corpus
  (`server/data/docs/*.md`), and top-viewed *unanswered* questions become the
  report's content-gap list (`server/data/content-gaps.json`). No bulk XML
  dump needed — 3 API calls total, well under the anonymous rate limit.
- **Sanitization**: every piece of fetched text is run through
  [`stripHiddenUnicode`](server/src/lib/sanitizeText.js) before it's written
  anywhere. This exists because a real payload was found in this project's
  own data — see [Security note](#security-note-hidden-prompt-injection-found-in-real-data) below.
- **Chunking**: each doc is split by its `##` sections (Question / Accepted
  Answer).
- **Embeddings**: computed locally with [Transformers.js](https://huggingface.co/docs/transformers.js)
  (`Xenova/all-MiniLM-L6-v2`) — no API key, no per-query cost.
- **Vector index**: [`vectra`](https://www.npmjs.com/package/vectra), a
  pure-JS, file-backed local index, rebuilt from the markdown files every
  time the server starts — no external database to provision.
- **Relevance threshold**: retrieved chunks below a calibrated similarity
  score are discarded, so an off-topic question gets an honest "not found"
  instead of a forced answer (see `SEARCH_RELEVANCE_THRESHOLD` and the
  comment in `server/src/routes/search.js`).
- **Answer generation**: retrieved chunks + recent conversation history are
  sent to Claude (`@anthropic-ai/sdk`), which answers using only that context
  and cites excerpts by number.
- **Reporting**: `/api/report` aggregates tag frequency, score/view stats,
  and asked-date distribution from the indexed corpus, plus the content-gap
  list — all rendered as charts/tables on the Report page.

## Project layout

```
server/   Express API — data fetch, ingestion, vector search, Claude call, report
client/   React (Vite) frontend — search UI, browse, report dashboard
```

## Local development

### 1. Backend

```bash
cd server
npm install
cp .env.example .env       # then fill in ANTHROPIC_API_KEY
npm run fetch:serverfault  # one-time: pull the real Q&A dataset
npm run ingest              # one-time: parse + embed it, build the index
npm run dev                  # starts the API on http://localhost:8787
```

`npm run dev` re-runs ingestion automatically on startup, so `npm run ingest`
is really just for checking the pipeline works in isolation. The dataset
(`server/data/docs/` and `server/data/content-gaps.json`) is gitignored —
anyone cloning this repo runs `fetch:serverfault` themselves rather than
inheriting a stale copy.

### 2. Frontend

```bash
cd client
npm install
cp .env.example .env   # defaults to http://localhost:8787, change if needed
npm run dev              # http://localhost:5173
```

## Adding your own threads

Drop more `.md` files into `server/data/docs/`, following the existing
frontmatter (`title`, `tags`, `score`, `viewCount`, `answerCount`,
`askedDate`, `link`) + `## Question` / `## Accepted Answer` pattern, then
re-run `npm run ingest`. They go through the same hidden-Unicode sanitizer
automatically (`parseDocs.js`), regardless of source.

## Syncing from Google Drive (optional)

`server/scripts/sync-drive.js` pulls markdown files (or native Google Docs,
exported to markdown) from a Drive folder into `server/data/docs/` — useful
if you want to mix in your own curated docs alongside the Server Fault set.
See the comment header in that file for setup steps
(`GOOGLE_APPLICATION_CREDENTIALS` + `DRIVE_FOLDER_ID` in `server/.env`).

## Security note: hidden prompt injection found in real data

While building this, a real Server Fault question turned out to contain
**894 invisible Unicode characters** — steganographically encoded using the
"variation-selector smuggling" technique (each invisible character encodes
one byte, using code points that render as nothing but are fully present in
the raw text). Decoded, they spelled out a fake tech-support phone number
targeting AI systems that ingest the page's raw text — a live example of
indirect prompt injection planted in public web content.

`server/src/lib/sanitizeText.js` strips these ranges (Unicode Tags block,
Variation Selectors Supplement, zero-width and bidi-control characters) from
all fetched content, applied both at fetch time
(`fetch-serverfault.js`) and defensively at parse time (`parseDocs.js`) so
any future data source gets the same protection. Both layers log a warning
if they ever strip something, so a hidden payload never passes through
silently.

## Deployment (single service, for interview demos)

This app needs a **long-running process** rather than serverless — the
vector index is built once in memory at boot, not per-request. The simplest
setup is one persistent Node service — [`render.yaml`](render.yaml) sets
this up as a Render "Blueprint": it fetches the dataset, builds the React
app, and has the same Express process serve both the static build and the
`/api/*` routes. One URL, one dashboard, no CORS.

1. Push this repo to GitHub.
2. In Render: **New +** → **Blueprint** → point it at the repo (it reads
   `render.yaml` automatically).
3. Set the two secret env vars it asks for: `ANTHROPIC_API_KEY` and
   `DEMO_ACCESS_CODE` (pick your own passphrase, not your API key).
4. Deploy. Your demo is live at the `*.onrender.com` URL Render gives you.

**Cold starts / cost**: `render.yaml` uses Render's **free** plan, which
sleeps after ~15 minutes of no traffic. That's actually convenient for
interview use — you're not paying for or maintaining anything between demos.
The tradeoff is a ~30-60s wake-up (reloading the embedding model + rebuilding
the index) on the first request after it's been asleep. **Open the URL
yourself a couple of minutes before the interview starts** to warm it up. If
you'd rather it never sleep, change `plan: free` to `plan: starter` in
`render.yaml` (~$7/mo).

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
- **Relevance threshold + input sanitization**: reduce both wasted Claude
  calls and the surface area for injected content to reach the model.
- Browsing threads (`/api/docs`) and the report (`/api/report`) are
  intentionally left open — they're free and they're the point of the demo.
