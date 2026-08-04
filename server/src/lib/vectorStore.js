// Embedded, in-process vector index (vectra) rebuilt from the source
// markdown files on every server start. No external database or service.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LocalIndex } from 'vectra';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const INDEX_PATH = path.join(__dirname, '..', '..', 'data', 'index');

let indexPromise;

async function getIndex() {
  if (!indexPromise) {
    indexPromise = Promise.resolve(new LocalIndex(INDEX_PATH));
  }
  return indexPromise;
}

/** Drop and rebuild the index from a flat list of embedded chunks. */
export async function rebuildIndex(chunks) {
  const index = await getIndex();

  if (await index.isIndexCreated()) {
    await index.deleteIndex();
  }
  await index.createIndex();

  for (const chunk of chunks) {
    await index.insertItem({
      vector: chunk.vector,
      metadata: {
        jobId: chunk.jobId,
        title: chunk.title,
        company: chunk.company,
        section: chunk.section,
        text: chunk.text,
      },
    });
  }

  return chunks.length;
}

/** Return the top-k chunks (by cosine similarity) for a query vector. */
export async function queryIndex(vector, topK = 5) {
  const index = await getIndex();
  const results = await index.queryItems(vector, topK);
  return results.map((r) => ({ score: r.score, ...r.item.metadata }));
}
