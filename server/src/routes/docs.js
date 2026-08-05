import { Router } from 'express';
import { getDocs, getDocById } from '../lib/ingest.js';

const router = Router();

// GET /api/docs — list view metadata only (no full markdown body).
router.get('/', (req, res) => {
  const docs = getDocs().map((doc) => ({
    id: doc.id,
    title: doc.title,
    tags: doc.tags,
    score: doc.score,
    viewCount: doc.viewCount,
    answerCount: doc.answerCount,
    askedDate: doc.askedDate,
  }));
  res.json({ docs });
});

// GET /api/docs/:id — full metadata + raw markdown for the detail view.
router.get('/:id', (req, res) => {
  const doc = getDocById(req.params.id);
  if (!doc) {
    return res.status(404).json({ error: 'Doc not found' });
  }
  res.json({ doc });
});

export default router;
