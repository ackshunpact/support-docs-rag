import { useEffect, useState } from "react";
import { fetchDocs } from "../api.js";
import DocCard from "../components/DocCard.jsx";
import "./Docs.css";

export default function Docs() {
  const [docs, setDocs] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDocs()
      .then(setDocs)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="container-wide docs-page">
      <p className="eyebrow">Browse</p>
      <h1>Server Fault threads</h1>
      {!loading && !error ? (
        <p>
          {docs.length} indexed question{docs.length === 1 ? "" : "s"}, each with its accepted
          answer.
        </p>
      ) : null}

      {loading ? <p>Loading…</p> : null}
      {error ? <p className="search-error">{error}</p> : null}

      <div className="doc-grid">
        {docs.map((doc) => (
          <DocCard key={doc.id} doc={doc} />
        ))}
      </div>
    </div>
  );
}
