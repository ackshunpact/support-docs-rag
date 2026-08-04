// Ingestion pipeline: parse the seed markdown files, chunk each job by its
// ## sections, embed every chunk locally, and (re)build the vector index.
// Runs once at server startup, and can also be run standalone via
// `npm run ingest`.
import { parseJobs } from './parseJobs.js';
import { embedBatch } from './embeddings.js';
import { rebuildIndex } from './vectorStore.js';

let cachedJobs = [];

/** All parsed jobs from the last ingestion run, most recent metadata + markdown. */
export function getJobs() {
  return cachedJobs;
}

export function getJobById(id) {
  return cachedJobs.find((job) => job.id === id);
}

export async function runIngestion({ verbose = true } = {}) {
  const jobs = parseJobs();
  cachedJobs = jobs;

  const chunkInputs = [];
  for (const job of jobs) {
    for (const section of job.sections) {
      if (!section.text) continue;
      chunkInputs.push({
        jobId: job.id,
        title: job.title,
        company: job.company,
        section: section.heading,
        text: section.text,
      });
    }
  }

  if (verbose) {
    console.log(
      `[ingest] Parsed ${jobs.length} job(s) into ${chunkInputs.length} chunk(s). Embedding locally...`
    );
  }

  // Prefix each chunk with its section heading so short sections (e.g. a
  // one-line "Overview") still carry some context into the embedding.
  const texts = chunkInputs.map((c) => `${c.section}: ${c.text}`);
  const vectors = await embedBatch(texts);
  const chunks = chunkInputs.map((c, i) => ({ ...c, vector: vectors[i] }));

  await rebuildIndex(chunks);

  if (verbose) {
    console.log(`[ingest] Indexed ${chunks.length} chunk(s) from ${jobs.length} job(s).`);
  }

  return { jobs, chunkCount: chunks.length };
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
