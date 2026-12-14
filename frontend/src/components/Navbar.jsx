import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "../styles/navbar.css";

export default function Navbar() {
  const { user, isLoggedIn, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const displayName = user?.name || user?.email || "";

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="logo" aria-label="MovieBook home">
          <span className="logo-mark" aria-hidden="true">🎬</span>
          MOVIE<span>BOOK</span>
        </Link>

        <nav className="nav-links" aria-label="Main navigation">
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/movies">Movies</NavLink>
          {isLoggedIn && !isAdmin && <NavLink to="/my-bookings">My Bookings</NavLink>}
          {isAdmin && <NavLink to="/admin">Admin Panel</NavLink>}
        </nav>

        <div className="nav-actions">
          {isLoggedIn ? (
            <>
              <div className="nav-user">
                <span className="avatar" aria-hidden="true">
                  {displayName.charAt(0).toUpperCase()}
                </span>
                <span className="nav-user-text">
                  {displayName}
                  {isAdmin && <div className="role-tag">ADMIN</div>}
                </span>
              </div>
              <button className="btn btn-outline btn-sm" onClick={handleLogout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm">Login</Link>
              <Link to="/register" className="btn btn-primary btn-sm">Sign up</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
