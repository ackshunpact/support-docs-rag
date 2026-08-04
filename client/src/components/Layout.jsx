import { NavLink, Outlet } from "react-router-dom";
import "./Layout.css";

const NAV_ITEMS = [
  { to: "/", label: "Search", end: true },
  { to: "/jobs", label: "Browse Jobs" },
];

export default function Layout() {
  return (
    <div className="site-shell">
      <header className="site-header">
        <div className="container-wide site-header-inner">
          <NavLink to="/" className="site-wordmark">
            Job RAG Search
          </NavLink>
          <nav aria-label="Primary">
            <ul className="site-nav">
              {NAV_ITEMS.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      isActive ? "site-nav-link is-active" : "site-nav-link"
                    }
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>

      <main>
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="container-wide site-footer-inner">
          <p>A full-stack RAG / semantic-search demo over job-description markdown files.</p>
          {/* TODO: point this at your actual repo once it's pushed to GitHub */}
          <a href="https://github.com/ackshunpact/job-rag-search" target="_blank" rel="noreferrer">
            View source on GitHub
          </a>
        </div>
      </footer>
    </div>
  );
}
