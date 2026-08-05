import { Router } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getDocs } from '../lib/ingest.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const GAPS_PATH = path.join(__dirname, '..', '..', 'data', 'content-gaps.json');

const router = Router();

// The content-gap list (top-viewed unanswered questions) is generated
// offline by scripts/fetch-serverfault.js, not part of the searchable/
// embedded corpus — there's no accepted-answer content to retrieve for them.
function loadContentGaps() {
  try {
    return JSON.parse(fs.readFileSync(GAPS_PATH, 'utf-8'));
  } catch {
    return [];
  }
}

function average(numbers) {
  if (!numbers.length) return 0;
  return numbers.reduce((sum, n) => sum + n, 0) / numbers.length;
}

router.get('/', (req, res) => {
  const docs = getDocs();

  const tagCounts = new Map();
  for (const doc of docs) {
    for (const tag of doc.tags) {
      tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
    }
  }
  const topTags = [...tagCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([tag, count]) => ({ tag, count }));

  const askedYearCounts = new Map();
  for (const doc of docs) {
    const year = doc.askedDate ? Number(doc.askedDate.slice(0, 4)) : null;
    if (!year) continue;
    askedYearCounts.set(year, (askedYearCounts.get(year) || 0) + 1);
  }
  const byYear = [...askedYearCounts.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([year, count]) => ({ year, count }));

  const scores = docs.map((d) => d.score);
  const views = docs.map((d) => d.viewCount);

  res.json({
    corpusSize: docs.length,
    topTags,
    byYear,
    stats: {
      avgScore: Math.round(average(scores)),
      avgViews: Math.round(average(views)),
      totalViews: views.reduce((sum, v) => sum + v, 0),
    },
    contentGaps: loadContentGaps(),
  });
});

export default router;
