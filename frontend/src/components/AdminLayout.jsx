import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "../styles/admin.css";

const LINKS = [
  { to: "/admin", label: "Dashboard", icon: "📊", end: true },
  { to: "/admin/movies", label: "Movies", icon: "🎬" },
  { to: "/admin/theatres", label: "Theatres", icon: "🏛️" },
  { to: "/admin/shows", label: "Shows", icon: "🕖" },
  { to: "/admin/bookings", label: "Bookings", icon: "🎟️" },
];

/** Shared shell for every admin page: left sidebar + content area. */
export default function AdminLayout({ title, subtitle, actions, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <span className="eyebrow">Admin</span>
          <strong>{user?.name || "Administrator"}</strong>
        </div>
        <nav className="admin-nav" aria-label="Admin navigation">
          {LINKS.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end}>
              <span aria-hidden="true">{link.icon}</span> {link.label}
            </NavLink>
          ))}
          <button className="admin-logout" onClick={handleLogout}>
            <span aria-hidden="true">🚪</span> Logout
          </button>
        </nav>
      </aside>

      <section className="admin-content">
        <header className="admin-header">
          <div>
            <h1 className="page-title">{title}</h1>
            {subtitle && <p className="page-subtitle">{subtitle}</p>}
          </div>
          {actions && <div className="admin-actions">{actions}</div>}
        </header>
        {children}
      </section>
    </div>
  );
}
