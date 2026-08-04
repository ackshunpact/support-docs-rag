import { Link } from "react-router-dom";
import "./SourceList.css";

export default function SourceList({ sources }) {
  if (!sources?.length) return null;

  return (
    <div className="source-list">
      <p className="eyebrow">Sources</p>
      <ul>
        {sources.map((source, i) => (
          <li key={`${source.jobId}-${source.section}-${i}`} className="source-item">
            <Link to={`/jobs/${source.jobId}`} className="source-title">
              {source.title} · {source.company}
            </Link>
            <p className="source-section">{source.section}</p>
            <p className="source-snippet">{source.snippet}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
