#!/usr/bin/env node
// One-time data prep script: pull a curated set of real Q&A from Server
// Fault (a Stack Exchange site) via the public Stack Exchange API, and turn
// it into the two data sources this app uses:
//
//   1. server/data/docs/*.md  — top-voted, accepted-answer Q&A pairs. This
//      is the RAG corpus (semantic search + browse).
//   2. server/data/content-gaps.json — top-viewed questions WITHOUT an
//      accepted answer. Not searchable content (there's no answer to
//      retrieve), but real "documentation gap" data for the report page.
//
// Stack Exchange content is CC BY-SA licensed — free to reuse and adapt
// with attribution, which is why this (rather than scraped job postings)
// is safe to ship in a public demo. See https://stackoverflow.com/help/licensing
//
// Usage: npm run fetch:serverfault   (from server/)
// Uses the anonymous Stack Exchange API quota (300 requests/day/IP) — this
// script only makes 3 calls total.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import TurndownService from 'turndown';
import { stripHiddenUnicode } from '../src/lib/sanitizeText.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DOCS_DIR = path.join(__dirname, '..', 'data', 'docs');
const GAPS_PATH = path.join(__dirname, '..', 'data', 'content-gaps.json');

const SITE = 'serverfault';
const ANSWERED_COUNT = 60; // corpus size for search/browse
const GAP_COUNT = 20; // "content gap" list size for the report page

const turndown = new TurndownService({ headingStyle: 'atx', codeBlockStyle: 'fenced' });

async function seApi(pathAndQuery) {
  const res = await fetch(`https://api.stackexchange.com/2.3/${pathAndQuery}`);
  if (!res.ok) {
    throw new Error(`Stack Exchange API request failed: ${res.status} ${res.statusText}`);
  }
  const data = await res.json();
  if (data.error_message) {
    throw new Error(`Stack Exchange API error: ${data.error_message}`);
  }
  return data.items ?? [];
}

function slugify(title) {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 80);
}

function toYamlList(strings) {
  return `[${strings.map((s) => JSON.stringify(s)).join(', ')}]`;
}

// Real Stack Exchange content has been found (in this project's own data —
// see stripHiddenUnicode's header comment) carrying steganographically
// hidden prompt-injection text. Strip it, but also surface when it happens
// so a hidden payload never passes through silently.
function sanitize(label, text) {
  const cleaned = stripHiddenUnicode(text);
  if (cleaned.length !== text.length) {
    console.warn(
      `[fetch-serverfault] WARNING: stripped ${text.length - cleaned.length} hidden Unicode char(s) from ${label}`
    );
  }
  return cleaned;
}

// Stack Exchange returns titles as HTML-escaped text (e.g. `&quot;`, `&amp;`)
// even though they're plain strings, not markup — turndown only handles the
// body HTML, so titles need their own entity decode.
const HTML_ENTITIES = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  '#39': "'",
};
function decodeEntities(str) {
  return str.replace(/&(#\d+|#x[0-9a-f]+|[a-z]+);/gi, (match, code) => {
    if (code[0] === '#') {
      const codePoint = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isNaN(codePoint) ? match : String.fromCodePoint(codePoint);
    }
    return HTML_ENTITIES[code.toLowerCase()] ?? match;
  });
}

async function main() {
  console.log(`[fetch-serverfault] Fetching top ${ANSWERED_COUNT} answered questions...`);
  const topQuestions = await seApi(
    `questions?site=${SITE}&sort=votes&order=desc&pagesize=100&filter=withbody`
  );
  const answered = topQuestions.filter((q) => q.accepted_answer_id).slice(0, ANSWERED_COUNT);

  console.log(`[fetch-serverfault] Fetching accepted answer bodies for ${answered.length} questions...`);
  const answerIds = answered.map((q) => q.accepted_answer_id).join(';');
  // pagesize must be explicit — the API defaults to 30 and silently
  // truncates a batch of 60 answer ids otherwise.
  const answers = await seApi(`answers/${answerIds}?site=${SITE}&pagesize=100&filter=withbody`);
  const answerById = new Map(answers.map((a) => [a.answer_id, a]));

  fs.mkdirSync(DOCS_DIR, { recursive: true });
  let written = 0;
  for (const q of answered) {
    const answer = answerById.get(q.accepted_answer_id);
    if (!answer) continue;

    const title = sanitize(`question ${q.question_id} title`, decodeEntities(q.title));
    const questionMd = sanitize(`question ${q.question_id} body`, turndown.turndown(q.body));
    const answerMd = sanitize(`question ${q.question_id} answer`, turndown.turndown(answer.body));
    const askedDate = new Date(q.creation_date * 1000).toISOString().slice(0, 10);

    const frontmatter = [
      '---',
      `title: ${JSON.stringify(title)}`,
      `tags: ${toYamlList(q.tags)}`,
      `score: ${q.score}`,
      `viewCount: ${q.view_count}`,
      `answerCount: ${q.answer_count}`,
      `askedDate: ${askedDate}`,
      `link: ${q.link}`,
      '---',
      '',
    ].join('\n');

    const body = [`## Question`, '', questionMd, '', `## Accepted Answer`, '', answerMd, ''].join(
      '\n'
    );

    const filename = `${slugify(title)}-${q.question_id}.md`;
    fs.writeFileSync(path.join(DOCS_DIR, filename), frontmatter + body, 'utf-8');
    written += 1;
  }
  console.log(`[fetch-serverfault] Wrote ${written} Q&A doc(s) to ${DOCS_DIR}`);

  console.log(`[fetch-serverfault] Fetching a broader pool to find unanswered (high-view) questions...`);
  // The /questions endpoint has no "sort=views" (only activity/creation/votes/
  // hot/week/month), so pull a second pool sorted by recent activity, merge
  // it with the votes-sorted pool we already have, and rank the unanswered
  // subset by view_count ourselves.
  const activityPool = await seApi(
    `questions?site=${SITE}&sort=activity&order=desc&pagesize=100&filter=withbody`
  );
  const pool = new Map([...topQuestions, ...activityPool].map((q) => [q.question_id, q]));
  const gaps = [...pool.values()]
    .filter((q) => !q.is_answered)
    .sort((a, b) => b.view_count - a.view_count)
    .slice(0, GAP_COUNT)
    .map((q) => ({
      title: sanitize(`gap question ${q.question_id} title`, decodeEntities(q.title)),
      tags: q.tags,
      score: q.score,
      viewCount: q.view_count,
      answerCount: q.answer_count,
      askedDate: new Date(q.creation_date * 1000).toISOString().slice(0, 10),
      link: q.link,
    }));

  fs.writeFileSync(GAPS_PATH, JSON.stringify(gaps, null, 2), 'utf-8');
  console.log(`[fetch-serverfault] Wrote ${gaps.length} content-gap entries to ${GAPS_PATH}`);

  console.log('[fetch-serverfault] Done. Run "npm run ingest" to (re)build the search index.');
}

main().catch((err) => {
  console.error('[fetch-serverfault] Failed:', err);
  process.exit(1);
});
