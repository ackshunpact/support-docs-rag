import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const JOBS_DIR = path.join(__dirname, '..', '..', 'data', 'jobs');

function slugFromFilename(filename) {
  return path.basename(filename, '.md');
}

// gray-matter auto-parses unquoted YAML dates (postedDate: 2026-06-01) into
// JS Date objects, which would otherwise serialize as a full ISO timestamp.
// Normalize back to a plain YYYY-MM-DD string.
function normalizeDate(value) {
  if (!value) return '';
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value);
}

// Split a markdown body into sections by level-2 (##) headings. Anything
// before the first heading is kept under a synthetic "Overview" section so
// nothing gets silently dropped from indexing.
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

/** Read every *.md file in JOBS_DIR and parse it into a job object. */
export function parseJobs() {
  const files = fs
    .readdirSync(JOBS_DIR)
    .filter((f) => f.toLowerCase().endsWith('.md'));

  return files.map((filename) => {
    const filePath = path.join(JOBS_DIR, filename);
    const raw = fs.readFileSync(filePath, 'utf-8');
    const { data, content } = matter(raw);
    const sections = splitIntoSections(content);

    return {
      id: slugFromFilename(filename),
      title: data.title ?? filename,
      company: data.company ?? 'Unknown',
      location: data.location ?? '',
      employmentType: data.employmentType ?? '',
      postedDate: normalizeDate(data.postedDate),
      tags: Array.isArray(data.tags) ? data.tags : [],
      sections,
      markdown: content.trim(),
    };
  });
}
