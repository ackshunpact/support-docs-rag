import "./SearchBar.css";

export default function SearchBar({ value, onChange, disabled }) {
  return (
    <input
      type="text"
      className="search-bar"
      placeholder='Try "how do I check if a port is open?"'
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
      aria-label="Search Server Fault threads"
    />
  );
}
