import { useEffect, useState } from "react";
import { fetchReport } from "../api.js";
import StatTile from "../components/StatTile.jsx";
import BarChart from "../components/BarChart.jsx";
import "./Report.css";

export default function Report() {
  const [report, setReport] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReport()
      .then(setReport)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="container-wide report-page">
        <p>Loading…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container-wide report-page">
        <p className="search-error">{error}</p>
      </div>
    );
  }

  if (!report) return null;

  const tagData = report.topTags.map((t) => ({ label: t.tag, value: t.count }));
  const yearData = report.byYear.map((y) => ({ label: String(y.year), value: y.count }));

  return (
    <div className="container-wide report-page">
      <p className="eyebrow">Reporting</p>
      <h1>Corpus &amp; content-gap report</h1>
      <p className="report-intro">
        Aggregated stats over the {report.corpusSize} indexed Server Fault threads, plus a
        list of high-traffic questions on the site that never got a good answer — the kind of
        coverage gap a real support/docs team tracks.
      </p>

      <div className="stat-row">
        <StatTile label="Indexed threads" value={report.corpusSize} />
        <StatTile label="Avg. score" value={report.stats.avgScore} />
        <StatTile label="Avg. views" value={report.stats.avgViews} />
        <StatTile label="Total views" value={report.stats.totalViews} />
      </div>

      <section className="report-section">
        <h2>Most common topics</h2>
        <p className="report-caption">Tag frequency across the indexed threads.</p>
        <BarChart data={tagData} orientation="horizontal" title="Tag frequency" />
      </section>

      <section className="report-section">
        <h2>When these threads were asked</h2>
        <p className="report-caption">
          Server Fault's highest-voted content skews older — questions accumulate votes over
          years, so a "top voted" corpus is naturally weighted toward its oldest content.
        </p>
        <BarChart data={yearData} orientation="vertical" title="Threads by year asked" />
      </section>

      <section className="report-section">
        <h2>Content gaps</h2>
        <p className="report-caption">
          High-view questions with no accepted answer. These aren't part of the search index
          (there's no good answer to retrieve) — they're evidence of where the site's coverage
          is thin, sorted by how much traffic the gap is getting.
        </p>
        <div className="table-scroll">
          <table className="gap-table">
            <thead>
              <tr>
                <th>Question</th>
                <th>Views</th>
                <th>Score</th>
                <th>Answers</th>
                <th>Tags</th>
                <th>Asked</th>
              </tr>
            </thead>
            <tbody>
              {report.contentGaps.map((gap) => (
                <tr key={gap.link}>
                  <td>
                    <a href={gap.link} target="_blank" rel="noreferrer">
                      {gap.title}
                    </a>
                  </td>
                  <td className="num">{gap.viewCount.toLocaleString()}</td>
                  <td className="num">{gap.score}</td>
                  <td className="num">{gap.answerCount}</td>
                  <td>{gap.tags.join(", ")}</td>
                  <td>{gap.askedDate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
