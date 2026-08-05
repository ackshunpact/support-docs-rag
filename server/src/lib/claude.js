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

const SYSTEM_PROMPT = `You answer questions about a set of real Server Fault (sysadmin
troubleshooting Q&A) threads using ONLY the excerpts provided as context alongside the
current question. Cite excerpts individually, right after the claim they support, like [1]
or [2] — never combine them like [1, 2]. Keep answers concise (a few sentences). If the
context doesn't actually answer the question, say so plainly instead of guessing or using
outside knowledge.

You may be continuing an earlier conversation. Use prior turns to resolve references like
"that one" or "what about the accepted answer" — but every factual claim must still be
grounded in the context excerpts given with the CURRENT question, not in memory of earlier
excerpts (those aren't repeated here to save tokens).`;

export async function generateAnswer(query, chunks, history = []) {
  if (process.env.MOCK_CLAUDE === '1') {
    // Dev/testing convenience: exercise retrieval, multi-turn history, and
    // the citation UI without spending a real API call or needing
    // ANTHROPIC_API_KEY set. Never enabled unless you explicitly set this.
    return chunks
      .map((c, i) => `"${c.title}" — ${c.section} is relevant here [${i + 1}].`)
      .join(' ');
  }

  const anthropic = getClient();

  const context = chunks
    .map((c, i) => `[${i + 1}] ${c.title} — ${c.section}\n${c.text}`)
    .join('\n\n');

  const priorMessages = history.flatMap((turn) => [
    { role: 'user', content: turn.question },
    { role: 'assistant', content: turn.answer },
  ]);

  const message = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 500,
    system: SYSTEM_PROMPT,
    messages: [
      ...priorMessages,
      {
        role: 'user',
        content: `Context:\n${context}\n\nQuestion: ${query}`,
      },
    ],
  });

  const textBlock = message.content.find((block) => block.type === 'text');
  return textBlock ? textBlock.text : '';
}
