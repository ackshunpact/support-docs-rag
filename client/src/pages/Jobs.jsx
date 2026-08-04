import { useEffect, useState } from "react";
import { fetchJobs } from "../api.js";
import JobCard from "../components/JobCard.jsx";
import "./Jobs.css";

export default function Jobs() {
  const [jobs, setJobs] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchJobs()
      .then(setJobs)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="container-wide jobs-page">
      <p className="eyebrow">Browse</p>
      <h1>Job descriptions</h1>
      {!loading && !error ? (
        <p>
          {jobs.length} indexed job description{jobs.length === 1 ? "" : "s"}.
        </p>
      ) : null}

      {loading ? <p>Loading…</p> : null}
      {error ? <p className="search-error">{error}</p> : null}

      <div className="job-grid">
        {jobs.map((job) => (
          <JobCard key={job.id} job={job} />
        ))}
      </div>
    </div>
  );
}
