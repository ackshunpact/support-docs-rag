#!/usr/bin/env node
// Dev-time only: pull markdown files (or Google Docs exported to markdown)
// from a Google Drive folder into server/data/docs/ — useful if you want to
// mix in your own curated docs alongside the fetched Server Fault set. Not
// used by the deployed app at runtime — this demonstrates the Drive
// integration without adding a live OAuth dependency to the public demo.
//
// Setup:
//   1. In Google Cloud Console, create a service account and enable the
//      Google Drive API for the project.
//   2. Share the target Drive folder with the service account's email
//      address (Viewer access is enough).
//   3. Download the service account's JSON key and set
//      GOOGLE_APPLICATION_CREDENTIALS=/path/to/key.json in server/.env
//   4. Set DRIVE_FOLDER_ID in server/.env to the target folder's ID (the
//      long id in the folder's Drive URL).
//
// Usage (from server/):
//   npm run sync:drive
//   npm run ingest        # rebuild the search index with the new files

import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { google } from 'googleapis';
import { stripHiddenUnicode } from '../src/lib/sanitizeText.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DOCS_DIR = path.join(__dirname, '..', 'data', 'docs');

const MARKDOWN_MIME = 'text/markdown';
const GOOGLE_DOC_MIME = 'application/vnd.google-apps.document';

async function getDriveClient() {
  if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    throw new Error(
      'GOOGLE_APPLICATION_CREDENTIALS is not set. See the header of this file for setup steps.'
    );
  }
  const auth = new google.auth.GoogleAuth({
    scopes: ['https://www.googleapis.com/auth/drive.readonly'],
  });
  const authClient = await auth.getClient();
  return google.drive({ version: 'v3', auth: authClient });
}

function slugify(name) {
  return name
    .toLowerCase()
    .replace(/\.(md|markdown)$/i, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

// Google Docs get exported to markdown on the fly; plain .md/.txt files in
// the folder are downloaded as-is. This lets a non-technical editor write a
// doc as a normal Google Doc instead of hand-writing markdown.
async function downloadFile(drive, file) {
  if (file.mimeType === GOOGLE_DOC_MIME) {
    const res = await drive.files.export(
      { fileId: file.id, mimeType: MARKDOWN_MIME },
      { responseType: 'text' }
    );
    return res.data;
  }

  const res = await drive.files.get({ fileId: file.id, alt: 'media' }, { responseType: 'text' });
  return res.data;
}

async function main() {
  const folderId = process.env.DRIVE_FOLDER_ID;
  if (!folderId) {
    throw new Error('DRIVE_FOLDER_ID is not set. See the header of this file for setup steps.');
  }

  const drive = await getDriveClient();

  const { data } = await drive.files.list({
    q: `'${folderId}' in parents and trashed = false and (mimeType = '${MARKDOWN_MIME}' or mimeType = '${GOOGLE_DOC_MIME}' or name contains '.md')`,
    fields: 'files(id, name, mimeType, modifiedTime)',
    pageSize: 100,
  });

  const files = data.files ?? [];
  if (files.length === 0) {
    console.log('[sync-drive] No matching files found in the target folder.');
    return;
  }

  fs.mkdirSync(DOCS_DIR, { recursive: true });

  for (const file of files) {
    const content = stripHiddenUnicode(await downloadFile(drive, file));
    const outPath = path.join(DOCS_DIR, `${slugify(file.name)}.md`);
    fs.writeFileSync(outPath, content, 'utf-8');
    console.log(`[sync-drive] Wrote ${outPath} (from "${file.name}")`);
  }

  console.log(
    `[sync-drive] Synced ${files.length} file(s). Run "npm run ingest" to rebuild the search index.`
  );
}

main().catch((err) => {
  console.error('[sync-drive] Failed:', err);
  process.exit(1);
});
