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

// Below this cosine-similarity score, a retrieved chunk is treated as noise
// rather than a real match, so an off-topic question gets an honest "not in
// this corpus" instead of a forced answer. Calibrated against this corpus:
// unrelated queries (e.g. "capital of France") topped out around 0.19, and
// genuinely relevant ones started around 0.42+. Re-tune if the corpus
// changes shape a lot.
const RELEVANCE_THRESHOLD = Number(process.env.SEARCH_RELEVANCE_THRESHOLD || 0.3);

// How much prior conversation to carry forward — bounds both the token cost
// of long conversations and abuse via an artificially huge history payload.
const MAX_HISTORY_TURNS = 4;
const MAX_HISTORY_CHARS = 500;

function sanitizeHistory(rawHistory) {
  if (!Array.isArray(rawHistory)) return [];
  return rawHistory
    .filter((t) => t && typeof t.question === 'string' && typeof t.answer === 'string')
    .slice(-MAX_HISTORY_TURNS)
    .map((t) => ({
      question: t.question.slice(0, MAX_HISTORY_CHARS),
      answer: t.answer.slice(0, MAX_HISTORY_CHARS),
    }));
}

router.post('/', searchLimiter, requireAccessCode, underGlobalCap, async (req, res) => {
  const { query } = req.body ?? {};
  const history = sanitizeHistory(req.body?.history);

  if (!query || typeof query !== 'string' || !query.trim()) {
    return res.status(400).json({ error: 'Missing "query" in request body.' });
  }

  try {
    // Fold the previous question into the retrieval query so a short
    // follow-up ("what about the Windows version?") still retrieves chunks
    // about the right thread, not just any chunk that happens to match.
    const previousQuestion = history.length ? history[history.length - 1].question : '';
    const retrievalQuery = previousQuestion ? `${previousQuestion} ${query}` : query;

    const vector = await embedText(retrievalQuery);
    const rawChunks = await queryIndex(vector, 5);
    const chunks = rawChunks.filter((c) => c.score >= RELEVANCE_THRESHOLD);

    if (chunks.length === 0) {
      return res.json({
        answer: "I couldn't find anything relevant to that in these Server Fault threads.",
        sources: [],
      });
    }

    const answer = await generateAnswer(query, chunks, history);

    const sources = chunks.map((c) => ({
      docId: c.docId,
      title: c.title,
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
