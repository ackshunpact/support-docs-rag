import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { embedText } from '../lib/embeddings.js';
import { queryIndex } from '../lib/vectorStore.js';
import { generateAnswer } from '../lib/claude.js';

const router = Router();

// This is a public demo making paid Claude calls, so cap requests per IP.
const searchLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many searches — please wait a bit before trying again.' },
});

// Not real authentication — a shared passphrase you hand out (or type in
// yourself right before a live demo) so a public link doesn't let random
// visitors burn through your Claude quota. Set DEMO_ACCESS_CODE on the
// server; the real Anthropic key never goes near the browser. If
// DEMO_ACCESS_CODE isn't set, the gate is disabled (handy for local dev).
function requireAccessCode(req, res, next) {
  const required = process.env.DEMO_ACCESS_CODE;
  if (!required) return next();

  const provided = req.get('x-demo-access-code');
  if (provided !== required) {
    return res.status(401).json({ error: 'Missing or incorrect access code.' });
  }
  next();
}

// A second safety net, independent of who's asking: hard-cap total Claude
// calls per hour across everyone, in case the access code ever leaks.
const HOURLY_CAP = Number(process.env.SEARCH_HOURLY_CAP || 60);
let windowStart = Date.now();
let windowCount = 0;

function underGlobalCap(req, res, next) {
  const now = Date.now();
  if (now - windowStart > 60 * 60 * 1000) {
    windowStart = now;
    windowCount = 0;
  }
  if (windowCount >= HOURLY_CAP) {
    return res
      .status(429)
      .json({ error: 'This demo has hit its hourly usage cap — try again later.' });
  }
  windowCount += 1;
  next();
}

router.post('/', searchLimiter, requireAccessCode, underGlobalCap, async (req, res) => {
  const { query } = req.body ?? {};

  if (!query || typeof query !== 'string' || !query.trim()) {
    return res.status(400).json({ error: 'Missing "query" in request body.' });
  }

  try {
    const vector = await embedText(query);
    const chunks = await queryIndex(vector, 5);

    if (chunks.length === 0) {
      return res.json({
        answer: "I couldn't find anything relevant to that in the job descriptions.",
        sources: [],
      });
    }

    const answer = await generateAnswer(query, chunks);

    const sources = chunks.map((c) => ({
      jobId: c.jobId,
      title: c.title,
      company: c.company,
      section: c.section,
      snippet: c.text.length > 220 ? `${c.text.slice(0, 220)}…` : c.text,
      score: c.score,
    }));

    res.json({ answer, sources });
  } catch (err) {
    console.error('[search] Failed:', err);
    res.status(500).json({ error: 'Search failed. Check server logs.' });
  }
});

export default router;
