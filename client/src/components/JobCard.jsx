import { Link } from "react-router-dom";
import "./JobCard.css";

export default function JobCard({ job }) {
  return (
    <Link to={`/jobs/${job.id}`} className="job-card">
      <p className="eyebrow">{job.company}</p>
      <h3 className="job-card-title">{job.title}</h3>
      <p className="job-card-meta">
        {[job.location, job.employmentType].filter(Boolean).join(" · ")}
      </p>
      {job.tags?.length ? (
        <ul className="job-card-tags">
          {job.tags.map((tag) => (
            <li key={tag}>{tag}</li>
          ))}
        </ul>
      ) : null}
    </Link>
  );
}
