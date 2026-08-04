import { useState } from "react";
import { searchJobs } from "../api.js";
import SearchBar from "../components/SearchBar.jsx";
import AnswerCard from "../components/AnswerCard.jsx";
import SourceList from "../components/SourceList.jsx";
import "./Search.css";

const EXAMPLE_QUERIES = [
  "What kind of company is SIGMA?",
  "Which roles are fully remote?",
  "Is there anything in healthcare?",
  "Which job involves the most regulatory compliance?",
];

export default function Search() {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function runSearch(q) {
    const trimmed = q.trim();
    if (!trimmed) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await searchJobs(trimmed);
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    runSearch(query);
  }

  function handleExampleClick(example) {
    setQuery(example);
    runSearch(example);
  }

  return (
    <div className="container search-page">
      <p className="eyebrow">Semantic search</p>
      <h1>Ask about the job descriptions</h1>
      <p className="search-intro">
        This searches a small vector index built locally from a handful of job-description
        markdown files, then asks Claude to answer using only what it retrieves.
      </p>

      <form onSubmit={handleSubmit} className="search-form">
        <SearchBar value={query} onChange={setQuery} disabled={loading} />
        <button type="submit" className="search-submit" disabled={loading || !query.trim()}>
          {loading ? "Searching…" : "Search"}
        </button>
      </form>

      <ul className="example-chips">
        {EXAMPLE_QUERIES.map((example) => (
          <li key={example}>
            <button type="button" onClick={() => handleExampleClick(example)} disabled={loading}>
              {example}
            </button>
          </li>
        ))}
      </ul>

      {error ? <p className="search-error">{error}</p> : null}

      {result ? (
        <div className="search-results">
          <AnswerCard answer={result.answer} />
          <SourceList sources={result.sources} />
        </div>
      ) : null}
    </div>
  );
}
