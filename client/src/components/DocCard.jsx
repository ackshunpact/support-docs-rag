import { Link } from "react-router-dom";
import "./DocCard.css";

function formatCount(n) {
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return String(n);
}

export default function DocCard({ doc }) {
  return (
    <Link to={`/docs/${doc.id}`} className="doc-card">
      <h3 className="doc-card-title">{doc.title}</h3>
      <p className="doc-card-meta">
        {formatCount(doc.score)} score · {formatCount(doc.viewCount)} views · {doc.answerCount}{" "}
        answer{doc.answerCount === 1 ? "" : "s"}
        {doc.askedDate ? ` · asked ${doc.askedDate}` : ""}
      </p>
      {doc.tags?.length ? (
        <ul className="doc-card-tags">
          {doc.tags.map((tag) => (
            <li key={tag}>{tag}</li>
          ))}
        </ul>
      ) : null}
    </Link>
  );
}
