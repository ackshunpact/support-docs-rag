import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import docsRouter from './routes/docs.js';
import searchRouter from './routes/search.js';
import reportRouter from './routes/report.js';
import { runIngestion } from './lib/ingest.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT ? Number(process.env.PORT) : 8787;
const CLIENT_ORIGINS = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

// If the client has been built (e.g. `npm run build --prefix client` as part
// of a combined deploy), serve it straight from this same Express process.
// That gives the whole demo one URL and no CORS to configure — see
// render.yaml. If it hasn't been built (local dev with `npm run dev` in
// client/), this is simply skipped and the two dev servers talk over CORS.
const CLIENT_DIST = path.join(__dirname, '..', '..', 'client', 'dist');

async function main() {
  console.log('[server] Running ingestion (parsing + embedding Server Fault threads)...');
  const { docs, chunkCount } = await runIngestion();
  console.log(`[server] Ready: ${docs.length} doc(s), ${chunkCount} indexed chunk(s).`);

  const app = express();
  app.use(cors({ origin: CLIENT_ORIGINS }));
  app.use(express.json());

  app.get('/api/health', (req, res) => res.json({ ok: true }));
  app.use('/api/docs', docsRouter);
  app.use('/api/search', searchRouter);
  app.use('/api/report', reportRouter);

  if (fs.existsSync(CLIENT_DIST)) {
    app.use(express.static(CLIENT_DIST));
    app.get('*', (req, res) => {
      res.sendFile(path.join(CLIENT_DIST, 'index.html'));
    });
    console.log(`[server] Serving built client from ${CLIENT_DIST}`);
  }

  app.listen(PORT, () => {
    console.log(`[server] Listening on http://localhost:${PORT}`);
  });
}

main().catch((err) => {
  console.error('[server] Failed to start:', err);
  process.exit(1);
});
