import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { searchDocs, getStoredAccessCode, setStoredAccessCode } from "../api.js";
import SearchBar from "../components/SearchBar.jsx";
import AnswerCard from "../components/AnswerCard.jsx";
import SourceList from "../components/SourceList.jsx";
import "./Search.css";

const EXAMPLE_QUERIES = [
  "How do I check if a port is open on a Linux server?",
  "What's the difference between rsync and cp for copying directories?",
  "How do I automatically add a new host to known_hosts?",
  "How can I check my Apache configuration for errors?",
];

export default function Search() {
  const [query, setQuery] = useState("");
  // Each turn: { id, question, answer, sources }. Sent back to the server
  // (as plain question/answer pairs) so follow-ups keep context — see
  // server/src/routes/search.js.
  const [turns, setTurns] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const [accessCodeInput, setAccessCodeInput] = useState(getStoredAccessCode());
  const [showAccessGate, setShowAccessGate] = useState(!getStoredAccessCode());

  // Scroll the results area into view as soon as a search starts — without
  // this, submitting a search from the top of the page (where the form and
  // example chips already fill the screen) gives no visible sign anything
  // happened until the reader manually scrolls down.
  const resultsRef = useRef(null);
  useEffect(() => {
    if (loading) {
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [loading]);

  function handleUnlock(e) {
    e.preventDefault();
    setStoredAccessCode(accessCodeInput.trim());
    setShowAccessGate(false);
    setError(null);
  }

  async function runSearch(q) {
    const trimmed = q.trim();
    if (!trimmed) return;
    setLoading(true);
    setError(null);
    try {
      const history = turns.map((t) => ({ question: t.question, answer: t.answer }));
      const data = await searchDocs(trimmed, history);
      setTurns((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          question: trimmed,
          answer: data.answer,
          sources: data.sources,
        },
      ]);
      setQuery("");
    } catch (err) {
      if (err.status === 401) {
        setError("That access code isn't valid — enter the demo code to run a search.");
        setShowAccessGate(true);
      } else {
        setError(err.message);
      }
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

  function handleClearConversation() {
    setTurns([]);
    setError(null);
  }

  return (
    <div className="container search-page">
      <p className="eyebrow">Semantic search</p>
      <h1>Ask about real Server Fault threads</h1>
      <p className="search-intro">
        This searches a small vector index built locally from 60 real, top-voted Server Fault
        Q&amp;A threads (CC BY-SA licensed), then asks Claude to answer using only what it
        retrieves. Follow-up questions ("what about the Windows version?") keep the
        conversation's context. Curious which topics get lots of traffic but never get a good
        answer? See the <Link to="/report">Report</Link> page.
      </p>

      {showAccessGate ? (
        <form onSubmit={handleUnlock} className="access-gate">
          <label htmlFor="access-code">Demo access code</label>
          <div className="access-gate-row">
            <input
              id="access-code"
              type="password"
              autoComplete="off"
              value={accessCodeInput}
              onChange={(e) => setAccessCodeInput(e.target.value)}
              placeholder="Ask whoever shared this link with you"
            />
            <button type="submit">Unlock search</button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          className="access-gate-toggle"
          onClick={() => setShowAccessGate(true)}
        >
          Change access code
        </button>
      )}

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

      <div ref={resultsRef}>
        {error ? <p className="search-error">{error}</p> : null}

        {loading ? <p className="search-pending">Searching the corpus and asking Claude…</p> : null}

        {turns.length ? (
          <div className="conversation">
            <button type="button" className="clear-conversation" onClick={handleClearConversation}>
              Clear conversation
            </button>
            {turns.map((turn) => (
              <div key={turn.id} className="conversation-turn">
                <p className="conversation-question">You asked: “{turn.question}”</p>
                <AnswerCard answer={turn.answer} idPrefix={`turn-${turn.id}`} />
                <SourceList sources={turn.sources} idPrefix={`turn-${turn.id}`} />
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
