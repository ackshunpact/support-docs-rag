import "./SearchBar.css";

export default function SearchBar({ value, onChange, disabled }) {
  return (
    <input
      type="text"
      className="search-bar"
      placeholder='Try "what kind of company is SIGMA?"'
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
      aria-label="Search job descriptions"
    />
  );
}
