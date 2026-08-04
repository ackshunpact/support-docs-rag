import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import jobsRouter from './routes/jobs.js';
import searchRouter from './routes/search.js';
import { runIngestion } from './lib/ingest.js';

const PORT = process.env.PORT ? Number(process.env.PORT) : 8787;
const CLIENT_ORIGINS = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

async function main() {
  console.log('[server] Running ingestion (parsing + embedding job descriptions)...');
  const { jobs, chunkCount } = await runIngestion();
  console.log(`[server] Ready: ${jobs.length} job(s), ${chunkCount} indexed chunk(s).`);

  const app = express();
  app.use(cors({ origin: CLIENT_ORIGINS }));
  app.use(express.json());

  app.get('/api/health', (req, res) => res.json({ ok: true }));
  app.use('/api/jobs', jobsRouter);
  app.use('/api/search', searchRouter);

  app.listen(PORT, () => {
    console.log(`[server] Listening on http://localhost:${PORT}`);
  });
}

main().catch((err) => {
  console.error('[server] Failed to start:', err);
  process.exit(1);
});
