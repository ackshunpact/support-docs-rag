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

router.post('/', searchLimiter, async (req, res) => {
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
