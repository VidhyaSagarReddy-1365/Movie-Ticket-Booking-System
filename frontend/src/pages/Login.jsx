import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { login as loginRequest } from "../services/authService";
import { getErrorMessage, USE_MOCK } from "../services/api";
import { useAuth } from "../context/AuthContext";
import AuthSide from "../components/AuthSide";
import "../styles/auth.css";

/** Where to send a customer after login: the page they came from, or /movies. */
function redirectTarget(from) {
  if (!from) return "/movies";
  if (typeof from === "string") return from;
  return `${from.pathname}${from.search || ""}`;
}

export default function Login() {
  const { login, isLoggedIn, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const justRegistered = location.state?.registered;

  const [form, setForm] = useState({ email: location.state?.email || "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Already logged in? Do not show the form again.
  if (isLoggedIn && !loading) {
    return <Navigate to={isAdmin ? "/admin" : redirectTarget(location.state?.from)} replace />;
  }

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.email.trim() || !form.password) {
      setError("Please enter your email and password.");
      return;
    }
    setLoading(true);
    try {
      const data = await loginRequest({ email: form.email.trim(), password: form.password });
      login(data); // store the whole auth response in context
      const target = data.role === "ADMIN" ? "/admin" : redirectTarget(location.state?.from);
      navigate(target, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, "Invalid email or password."));
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <AuthSide
        title="Lights down,"
        highlight="welcome back."
        text="Log in to pick your seat, confirm in one click and see all your tickets in one place."
      />

      <form className="auth-card" onSubmit={handleSubmit} noValidate>
        <h1>Log in</h1>
        <p className="page-subtitle">Good to see you again.</p>

        {justRegistered && !error && (
          <div className="alert alert-success" role="status">
            Account created successfully. Please log in.
          </div>
        )}
        {location.state?.from && !justRegistered && !error && (
          <div className="alert alert-success" role="status">Please log in to continue booking.</div>
        )}
        {error && <div className="alert alert-error" role="alert">{error}</div>}

        <div className="form-group">
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" className="input" placeholder="you@example.com"
            value={form.email} onChange={handleChange} autoComplete="email" autoFocus />
        </div>
        <div className="form-group">
          <label htmlFor="password">Password</label>
          <input id="password" name="password" type="password" className="input" placeholder="Your password"
            value={form.password} onChange={handleChange} autoComplete="current-password" />
        </div>

        <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={loading}>
          {loading && <span className="spinner" aria-hidden="true" />}
          {loading ? "Logging in..." : "Log in"}
        </button>

        <p className="auth-footer">
          New to MovieBook? <Link to="/register">Create an account</Link>
        </p>

        {USE_MOCK && (
          <div className="auth-hint">
            <strong>Demo mode:</strong> any password works. Use <strong>rahul@test.com</strong> as a
            customer or <strong>admin@test.com</strong> as an admin.
          </div>
        )}
      </form>
    </div>
  );
}
