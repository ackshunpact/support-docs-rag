import "./StatTile.css";

function formatCompact(n) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  return String(n);
}

// Figure contract: label (sentence case, no colon) + value (compact for big
// numbers). One number, no chart — the right form for a single headline stat.
export default function StatTile({ label, value }) {
  const display = typeof value === "number" ? formatCompact(value) : value;
  return (
    <div className="stat-tile">
      <p className="stat-tile-value">{display}</p>
      <p className="stat-tile-label">{label}</p>
    </div>
  );
}
