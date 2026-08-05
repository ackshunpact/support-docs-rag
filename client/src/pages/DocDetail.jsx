import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { fetchDoc } from "../api.js";
import "./DocDetail.css";

export default function DocDetail() {
  const { id } = useParams();
  const [doc, setDoc] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    setError(null);
    fetchDoc(id)
      .then(setDoc)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="container doc-detail-page">
        <p>Loading…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container doc-detail-page">
        <p className="search-error">{error}</p>
      </div>
    );
  }

  if (!doc) return null;

  return (
    <div className="container doc-detail-page">
      <Link to="/docs" className="doc-detail-back">
        ← Back to all threads
      </Link>
      <p className="eyebrow">Server Fault</p>
      <h1>{doc.title}</h1>
      <p className="doc-detail-meta">
        {doc.score} score · {doc.viewCount} views · {doc.answerCount} answer
        {doc.answerCount === 1 ? "" : "s"}
        {doc.askedDate ? ` · asked ${doc.askedDate}` : ""}
      </p>
      {doc.tags?.length ? (
        <ul className="doc-card-tags">
          {doc.tags.map((tag) => (
            <li key={tag}>{tag}</li>
          ))}
        </ul>
      ) : null}
      <div className="doc-detail-body">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{doc.markdown}</ReactMarkdown>
      </div>
      {doc.link ? (
        <p className="doc-detail-source">
          <a href={doc.link} target="_blank" rel="noreferrer">
            View original on Server Fault ↗
          </a>
        </p>
      ) : null}
    </div>
  );
}
