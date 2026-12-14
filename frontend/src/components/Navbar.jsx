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

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="logo">
          Movie<span>Book</span>
        </Link>

        <nav className="nav-links">
          <NavLink to="/movies">Movies</NavLink>
          {isLoggedIn && !isAdmin && <NavLink to="/my-bookings">My Bookings</NavLink>}
          {isAdmin && <NavLink to="/admin">Admin Panel</NavLink>}
        </nav>

        <div className="nav-actions">
          {isLoggedIn ? (
            <>
              <span className="nav-user">Hi, {user.name || user.email}</span>
              <button className="btn btn-outline" onClick={handleLogout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-outline">Login</Link>
              <Link to="/register" className="btn btn-primary">Register</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}