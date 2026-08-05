import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import { stripHiddenUnicode } from './sanitizeText.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DOCS_DIR = path.join(__dirname, '..', '..', 'data', 'docs');

function slugFromFilename(filename) {
  return path.basename(filename, '.md');
}

// gray-matter auto-parses unquoted YAML dates (askedDate: 2011-09-07) into
// JS Date objects, which would otherwise serialize as a full ISO timestamp.
// Normalize back to a plain YYYY-MM-DD string.
function normalizeDate(value) {
  if (!value) return '';
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value);
}

// Split a markdown body into sections by level-2 (##) headings — here that's
// "## Question" and "## Accepted Answer". Anything before the first heading
// is kept under a synthetic "Overview" section so nothing gets dropped.
function splitIntoSections(body) {
  const lines = body.split('\n');
  const sections = [];
  let current = { heading: 'Overview', text: [] };

  for (const line of lines) {
    const match = line.match(/^##\s+(.*)/);
    if (match) {
      if (current.text.some((l) => l.trim().length > 0)) {
        sections.push(current);
      }
      current = { heading: match[1].trim(), text: [] };
    } else {
      current.text.push(line);
    }
  }
  if (current.text.some((l) => l.trim().length > 0)) {
    sections.push(current);
  }

  return sections.map((s) => ({
    heading: s.heading,
    text: s.text.join('\n').trim(),
  }));
}

/** Read every *.md file in DOCS_DIR and parse it into a doc object. */
export function parseDocs() {
  const files = fs
    .readdirSync(DOCS_DIR)
    .filter((f) => f.toLowerCase().endsWith('.md'));

  return files.map((filename) => {
    const filePath = path.join(DOCS_DIR, filename);
    const raw = fs.readFileSync(filePath, 'utf-8');
    const { data, content } = matter(raw);

    // Defense in depth: scripts/fetch-serverfault.js already sanitizes at
    // fetch time, but any doc added another way (Drive sync, hand-written)
    // gets the same protection here before it's ever embedded or sent to
    // Claude. See sanitizeText.js for why this matters — a real hidden
    // prompt-injection payload was found in this project's own source data.
    const cleanTitle = stripHiddenUnicode(String(data.title ?? filename));
    const cleanContent = stripHiddenUnicode(content);
    if (cleanContent.length !== content.length || cleanTitle.length !== String(data.title ?? filename).length) {
      console.warn(`[parseDocs] WARNING: stripped hidden Unicode from ${filename}`);
    }
    const sections = splitIntoSections(cleanContent);

    return {
      id: slugFromFilename(filename),
      title: cleanTitle,
      tags: Array.isArray(data.tags) ? data.tags : [],
      score: typeof data.score === 'number' ? data.score : 0,
      viewCount: typeof data.viewCount === 'number' ? data.viewCount : 0,
      answerCount: typeof data.answerCount === 'number' ? data.answerCount : 0,
      askedDate: normalizeDate(data.askedDate),
      link: data.link ?? '',
      sections,
      markdown: cleanContent.trim(),
    };
  });
}
