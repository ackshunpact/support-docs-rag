import { Link } from "react-router-dom";
import "./SourceList.css";

// idPrefix scopes anchor ids per conversation turn so citation links from
// one turn's answer can't accidentally jump to another turn's sources.
// Rendered as compact footnote chips — [1] [2] [3] — with the actual detail
// (title, section, snippet) in a hover/focus tooltip. Clicking opens the doc.
export default function SourceList({ sources, idPrefix }) {
  if (!sources?.length) return null;

  return (
    <div className="source-list">
      <p className="eyebrow">Sources</p>
      <ul className="source-chips">
        {sources.map((source, i) => (
          <li
            key={`${source.docId}-${source.section}-${i}`}
            id={`${idPrefix}-source-${i + 1}`}
            className="source-chip-item"
          >
            <Link
              to={`/docs/${source.docId}`}
              className="source-chip"
              aria-label={`Source ${i + 1}: ${source.title} — ${source.section}`}
            >
              [{i + 1}]
              <span className="source-chip-tooltip" role="tooltip">
                <strong>{source.title}</strong>
                <span className="source-chip-tooltip-meta">{source.section}</span>
                <span className="source-chip-tooltip-snippet">{source.snippet}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
