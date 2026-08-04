import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { fetchJob } from "../api.js";
import "./JobDetail.css";

export default function JobDetail() {
  const { id } = useParams();
  const [job, setJob] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    setError(null);
    fetchJob(id)
      .then(setJob)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="container job-detail-page">
        <p>Loading…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container job-detail-page">
        <p className="search-error">{error}</p>
      </div>
    );
  }

  if (!job) return null;

  return (
    <div className="container job-detail-page">
      <Link to="/jobs" className="job-detail-back">
        ← Back to all jobs
      </Link>
      <p className="eyebrow">{job.company}</p>
      <h1>{job.title}</h1>
      <p className="job-detail-meta">
        {[job.location, job.employmentType, job.postedDate].filter(Boolean).join(" · ")}
      </p>
      {job.tags?.length ? (
        <ul className="job-card-tags">
          {job.tags.map((tag) => (
            <li key={tag}>{tag}</li>
          ))}
        </ul>
      ) : null}
      <div className="job-detail-body">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{job.markdown}</ReactMarkdown>
      </div>
    </div>
  );
}
