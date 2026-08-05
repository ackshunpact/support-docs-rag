import { Link } from "react-router-dom";
import "./SourceList.css";

// idPrefix scopes anchor ids per conversation turn so citation links from
// one turn's answer can't accidentally jump to another turn's sources.
export default function SourceList({ sources, idPrefix }) {
  if (!sources?.length) return null;

  return (
    <div className="source-list">
      <p className="eyebrow">Sources</p>
      <ul>
        {sources.map((source, i) => (
          <li
            key={`${source.docId}-${source.section}-${i}`}
            id={`${idPrefix}-source-${i + 1}`}
            className="source-item"
          >
            <span className="source-number">[{i + 1}]</span>
            <div className="source-body">
              <Link to={`/docs/${source.docId}`} className="source-title">
                {source.title}
              </Link>
              <p className="source-section">{source.section}</p>
              <p className="source-snippet">{source.snippet}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
