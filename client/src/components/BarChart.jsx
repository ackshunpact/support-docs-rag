import "./BarChart.css";

const PLOT_HEIGHT_PX = 140;

function formatCompact(n) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  return String(n);
}

// A single-series bar chart (magnitude by category) — one accent hue, no
// legend needed (a single series' identity is the chart's own title). Value
// labels ride the bar's open end; hovering a bar lifts it slightly and shows
// the exact figure, same info the label already carries.
export default function BarChart({ data, orientation = "horizontal", title }) {
  const max = Math.max(1, ...data.map((d) => d.value));

  if (orientation === "vertical") {
    return (
      <div className="bar-chart bar-chart-vertical" role="img" aria-label={title}>
        {data.map((d) => (
          <div className="bar-chart-col" key={d.label}>
            <span className="bar-chart-value">{formatCompact(d.value)}</span>
            <div
              className="bar-chart-bar-v"
              style={{ height: `${Math.max(2, (d.value / max) * PLOT_HEIGHT_PX)}px` }}
              title={`${d.label}: ${d.value.toLocaleString()}`}
              tabIndex={0}
            />
            <span className="bar-chart-tick">{d.label}</span>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="bar-chart bar-chart-horizontal" role="img" aria-label={title}>
      {data.map((d) => (
        <div className="bar-chart-row" key={d.label}>
          <span className="bar-chart-label">{d.label}</span>
          <div className="bar-chart-track">
            <div
              className="bar-chart-bar-h"
              style={{ width: `${Math.max(1, (d.value / max) * 100)}%` }}
              title={`${d.label}: ${d.value.toLocaleString()}`}
              tabIndex={0}
            />
          </div>
          <span className="bar-chart-value">{d.value.toLocaleString()}</span>
        </div>
      ))}
    </div>
  );
}
