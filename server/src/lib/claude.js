// Answer generation: Claude synthesizes a natural-language answer from the
// chunks retrieved from the vector index. This is the one paid API call per
// search — embeddings and retrieval are entirely local/free.
import Anthropic from '@anthropic-ai/sdk';

const MODEL = 'claude-sonnet-5';

let client;

function getClient() {
  if (!client) {
    if (!process.env.ANTHROPIC_API_KEY) {
      throw new Error('ANTHROPIC_API_KEY is not set. Add it to server/.env (see .env.example).');
    }
    client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  }
  return client;
}

const SYSTEM_PROMPT = `You answer questions about a set of job descriptions using ONLY the
excerpts provided in the context below. Refer to excerpts by their [number] when it's
useful. Keep answers concise (a few sentences). If the context doesn't actually answer the
question, say so plainly instead of guessing or using outside knowledge.`;

export async function generateAnswer(query, chunks) {
  const anthropic = getClient();

  const context = chunks
    .map((c, i) => `[${i + 1}] ${c.title} at ${c.company} — ${c.section}\n${c.text}`)
    .join('\n\n');

  const message = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 500,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: `Context:\n${context}\n\nQuestion: ${query}`,
      },
    ],
  });

  const textBlock = message.content.find((block) => block.type === 'text');
  return textBlock ? textBlock.text : '';
}
