import { NavLink, Outlet } from "react-router-dom";
import "./Layout.css";

const NAV_ITEMS = [
  { to: "/", label: "Search", end: true },
  { to: "/docs", label: "Browse Threads" },
  { to: "/report", label: "Report" },
];

export default function Layout() {
  return (
    <div className="site-shell">
      <header className="site-header">
        <div className="container-wide site-header-inner">
          <NavLink to="/" className="site-wordmark">
            Support Docs RAG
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
          <p>
            A full-stack RAG + reporting demo over real Server Fault Q&amp;A (CC BY-SA licensed).
          </p>
          {/* TODO: point this at your actual repo once it's pushed to GitHub */}
          <a
            href="https://github.com/ackshunpact/support-docs-rag"
            target="_blank"
            rel="noreferrer"
          >
            View source on GitHub
          </a>
        </div>
      </footer>
    </div>
  );
}
