import "./AnswerCard.css";

// Claude is prompted to cite excerpts like "[1]" right in the answer text.
// Turn those into links that jump to the matching card in SourceList, which
// uses the same idPrefix to generate matching anchor ids.
function renderWithCitations(text, idPrefix) {
  const parts = text.split(/(\[\d+\])/g);
  return parts.map((part, i) => {
    const match = part.match(/^\[(\d+)\]$/);
    if (!match) return <span key={i}>{part}</span>;
    return (
      <a key={i} href={`#${idPrefix}-source-${match[1]}`} className="citation-link">
        [{match[1]}]
      </a>
    );
  });
}

export default function AnswerCard({ answer, idPrefix }) {
  return (
    <div className="answer-card">
      <p className="eyebrow">Answer</p>
      <p className="answer-text">{renderWithCitations(answer, idPrefix)}</p>
    </div>
  );
}
