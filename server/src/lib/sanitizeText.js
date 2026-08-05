// Strip invisible Unicode ranges that have no legitimate use in scraped
// English technical text but ARE used for steganographic prompt-injection
// payloads (the "variation-selector smuggling" technique: each invisible
// character encodes one byte, invisible to a human reader but present in
// the raw text an LLM ingests). Found live in this project's own Server
// Fault corpus — see server/scripts/fetch-serverfault.js for the real
// example this was built to catch.
//
// Ranges are built from plain numeric code points (not typed as literal
// escape sequences) so this file never itself contains an invisible
// character and stays auditable by eye.
const HIDDEN_RANGES = [
  [0x200b, 0x200d], // zero-width space / non-joiner / joiner
  [0x2060, 0x2060], // word joiner
  [0xfeff, 0xfeff], // zero-width no-break space (BOM)
  [0x202a, 0x202e], // bidi embedding/override controls
  [0x2066, 0x2069], // bidi isolate controls
  [0xe0000, 0xe007f], // Unicode "Tags" block — no legitimate use in plain text
  [0xe0100, 0xe01ef], // Variation Selectors Supplement — the range the real
  // payload found in this project's data actually used
];

function buildHiddenUnicodePattern() {
  const parts = HIDDEN_RANGES.map(([start, end]) => {
    const from = `\\u{${start.toString(16)}}`;
    const to = start === end ? '' : `-\\u{${end.toString(16)}}`;
    return from + to;
  });
  return new RegExp(`[${parts.join('')}]`, 'gu');
}

// Deliberately does NOT touch the standard emoji variation selectors
// (U+FE0E/U+FE0F), which have real, common legitimate use.
const HIDDEN_UNICODE_PATTERN = buildHiddenUnicodePattern();

export function stripHiddenUnicode(text) {
  if (typeof text !== 'string') return text;
  return text.replace(HIDDEN_UNICODE_PATTERN, '');
}
