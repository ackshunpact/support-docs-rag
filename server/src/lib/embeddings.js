// Local, free, no-API-key embeddings via Transformers.js. The model runs
// in-process (ONNX runtime under the hood) and its weights are downloaded
// once and cached on disk the first time this process runs.
import { pipeline } from '@xenova/transformers';

const MODEL_NAME = 'Xenova/all-MiniLM-L6-v2';

let embedderPromise;

function getEmbedder() {
  if (!embedderPromise) {
    embedderPromise = pipeline('feature-extraction', MODEL_NAME);
  }
  return embedderPromise;
}

/** Embed a single string, returning a plain array of floats. */
export async function embedText(text) {
  const extractor = await getEmbedder();
  const output = await extractor(text, { pooling: 'mean', normalize: true });
  return Array.from(output.data);
}

/** Embed many strings sequentially, reusing the same loaded model. */
export async function embedBatch(texts) {
  const extractor = await getEmbedder();
  const vectors = [];
  for (const text of texts) {
    const output = await extractor(text, { pooling: 'mean', normalize: true });
    vectors.push(Array.from(output.data));
  }
  return vectors;
}
