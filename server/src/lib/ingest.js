// Ingestion pipeline: parse the seed markdown files, chunk each doc by its
// ## sections, embed every chunk locally, and (re)build the vector index.
// Runs once at server startup, and can also be run standalone via
// `npm run ingest`.
import { parseDocs } from './parseDocs.js';
import { embedBatch } from './embeddings.js';
import { rebuildIndex } from './vectorStore.js';

let cachedDocs = [];

/** All parsed docs from the last ingestion run, most recent metadata + markdown. */
export function getDocs() {
  return cachedDocs;
}

export function getDocById(id) {
  return cachedDocs.find((doc) => doc.id === id);
}

export async function runIngestion({ verbose = true } = {}) {
  const docs = parseDocs();
  cachedDocs = docs;

  const chunkInputs = [];
  for (const doc of docs) {
    for (const section of doc.sections) {
      if (!section.text) continue;
      chunkInputs.push({
        docId: doc.id,
        title: doc.title,
        section: section.heading,
        text: section.text,
      });
    }
  }

  if (verbose) {
    console.log(
      `[ingest] Parsed ${docs.length} doc(s) into ${chunkInputs.length} chunk(s). Embedding locally...`
    );
  }

  // Prefix each chunk with its section heading so short sections still
  // carry some context into the embedding.
  const texts = chunkInputs.map((c) => `${c.section}: ${c.text}`);
  const vectors = await embedBatch(texts);
  const chunks = chunkInputs.map((c, i) => ({ ...c, vector: vectors[i] }));

  await rebuildIndex(chunks);

  if (verbose) {
    console.log(`[ingest] Indexed ${chunks.length} chunk(s) from ${docs.length} doc(s).`);
  }

  return { docs, chunkCount: chunks.length };
}

// Allow `node src/lib/ingest.js` (or `npm run ingest`) to run this standalone.
const isMain = process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('lib/ingest.js');
if (isMain) {
  runIngestion()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[ingest] Failed:', err);
      process.exit(1);
    });
}
