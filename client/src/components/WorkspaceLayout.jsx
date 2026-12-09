import { useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { Icon } from "./Icons";
import { getSessionTitle } from "../lib/storage";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", icon: "layout-dashboard" },
  { to: "/projects", label: "My Projects", icon: "folder" },
  { to: "/new", label: "New Analysis", icon: "file-plus" },
  { to: "/brief", label: "Project Brief", icon: "file" },
  { to: "/assistant", label: "AI Assistant", icon: "mic" },
  { to: "/readiness", label: "Readiness Insights", icon: "gauge" },
  { to: "/settings", label: "Settings", icon: "settings" },
];

function getBreadcrumbs(pathname, activeSession) {
  const crumbs = [{ label: "Dashboard", to: "/dashboard" }];
  if (pathname === "/dashboard") return [{ label: "Dashboard", to: null }];
  if (pathname === "/projects") return [...crumbs, { label: "My Projects", to: null }];
  if (pathname === "/new") return [...crumbs, { label: "New Analysis", to: null }];
  if (pathname === "/assistant") return [...crumbs, { label: "AI Assistant", to: null }];
  if (pathname === "/readiness") return [...crumbs, { label: "Readiness Insights", to: null }];
  if (pathname === "/settings") return [...crumbs, { label: "Settings", to: null }];
  if (pathname === "/brief") {
    if (activeSession) {
      return [
        ...crumbs,
        { label: "My Projects", to: "/projects" },
        { label: getSessionTitle(activeSession), to: `/workspace/${activeSession.id}` },
        { label: "Project Brief", to: null },
      ];
    }
    return [...crumbs, { label: "Project Brief", to: null }];
  }
  if (pathname.startsWith("/workspace")) {
    return [
      ...crumbs,
      { label: "My Projects", to: "/projects" },
      { label: activeSession ? getSessionTitle(activeSession) : "Workspace", to: null },
    ];
  }
  return crumbs;
}

export default function WorkspaceLayout({ children, theme, onToggleTheme, activeSession }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const breadcrumbs = getBreadcrumbs(location.pathname, activeSession);
  const showBack = location.pathname !== "/dashboard";

  return (
    <div className={`ws-shell ${collapsed ? "is-collapsed" : ""}`}>
      {mobileOpen && (
        <div
          className="ws-backdrop"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`ws-sidebar ${mobileOpen ? "is-mobile-open" : ""}`} aria-label="Workspace navigation">
        <div className="ws-sidebar-top">
          <Link className="ws-brand" to="/" onClick={() => setMobileOpen(false)} title="Back to Landing Page">
            <span className="logo-mark" aria-hidden="true">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
                <rect x="4" y="3" width="16" height="18" rx="3" fill="currentColor" opacity="0.22" />
                <path d="M8 9h8M8 13h5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                <path d="m14 17 2 2 4-5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            {!collapsed && (
              <span className="ws-brand-text">
                <strong>BriefReady</strong>
                <small>Workspace</small>
              </span>
            )}
          </Link>

          <button
            type="button"
            className="btn btn-icon ws-collapse-btn"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            <Icon name={collapsed ? "chevron-right" : "chevron-left"} size={17} />
          </button>

          <button
            type="button"
            className="btn btn-icon ws-mobile-close"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
          >
            <Icon name="x" size={18} />
          </button>
        </div>

        <nav className="ws-nav">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) => `ws-nav-item ${isActive ? "is-active" : ""}`}
              title={collapsed ? item.label : undefined}
            >
              <Icon name={item.icon} size={18} />
              {!collapsed && <span>{item.label}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="ws-sidebar-bottom">
          {!collapsed && activeSession && (
            <Link
              to={`/workspace/${activeSession.id}`}
              onClick={() => setMobileOpen(false)}
              className="ws-active-project"
            >
              <span className="detail-label">Active Project</span>
              <strong>{getSessionTitle(activeSession)}</strong>
            </Link>
          )}
          <Link to="/" className="ws-nav-item ws-nav-subtle" onClick={() => setMobileOpen(false)} title={collapsed ? "Landing Page" : undefined}>
            <Icon name="arrow-left" size={17} />
            {!collapsed && <span>Landing Page</span>}
          </Link>
        </div>
      </aside>

      <div className="ws-main">
        <header className="ws-topbar">
          <div className="ws-topbar-left">
            <button
              type="button"
              className="btn btn-icon ws-mobile-menu"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
            >
              <Icon name="menu" size={20} />
            </button>

            {showBack && (
              <button
                type="button"
                className="btn btn-ghost btn-sm ws-back-btn"
                onClick={() => navigate(-1)}
                aria-label="Go back"
              >
                <Icon name="arrow-left" size={15} /> Back
              </button>
            )}

            <nav className="ws-breadcrumbs" aria-label="Breadcrumb">
              <ol>
                {breadcrumbs.map((c, idx) => (
                  <li key={`${c.label}-${idx}`}>
                    {idx > 0 && <Icon name="chevron-right" size={14} />}
                    {c.to ? <Link to={c.to}>{c.label}</Link> : <span aria-current="page">{c.label}</span>}
                  </li>
                ))}
              </ol>
            </nav>
          </div>

          <div className="ws-topbar-right">
            <button
              type="button"
              className="btn btn-icon"
              onClick={onToggleTheme}
              aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              title={theme === "dark" ? "Light theme" : "Dark theme"}
            >
              <Icon name={theme === "dark" ? "sun" : "moon"} size={18} />
            </button>
            <Link className="btn btn-primary btn-sm" to="/new">
              <Icon name="plus" size={15} /> New Analysis
            </Link>
          </div>
        </header>

        <main className="ws-content">{children}</main>
      </div>
    </div>
  );
}
