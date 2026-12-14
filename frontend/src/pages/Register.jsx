import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { register } from "../services/authService";
import { getErrorMessage } from "../services/api";
import AuthSide from "../components/AuthSide";
import "../styles/auth.css";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Returns an object of field -> error message (empty object = valid). */
function validate(form) {
  const errors = {};
  if (!form.name.trim()) errors.name = "Name is required.";
  if (!EMAIL_REGEX.test(form.email.trim())) errors.email = "Enter a valid email address.";
  if (form.password.length < 8) errors.password = "Password must be at least 8 characters.";
  if (form.confirmPassword !== form.password) errors.confirmPassword = "Passwords do not match.";
  return errors;
}

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirmPassword: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setLoading(true);
    setServerError("");
    try {
      // confirmPassword is only for the UI, it is never sent to the backend
      await register({ name: form.name.trim(), email: form.email.trim(), password: form.password });
      navigate("/login", { state: { registered: true, email: form.email.trim() } });
    } catch (err) {
      setServerError(getErrorMessage(err, "Registration failed. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  const field = (name, label, type, placeholder, autoComplete) => (
    <div className="form-group">
      <label htmlFor={name}>{label}</label>
      <input
        id={name}
        name={name}
        type={type}
        className={`input ${errors[name] ? "invalid" : ""}`}
        placeholder={placeholder}
        value={form[name]}
        onChange={handleChange}
        autoComplete={autoComplete}
        aria-invalid={!!errors[name]}
        aria-describedby={errors[name] ? `${name}-error` : undefined}
      />
      {errors[name] && <span id={`${name}-error`} className="field-error">{errors[name]}</span>}
    </div>
  );

  return (
    <div className="auth-page">
      <AuthSide
        title="Grab the"
        highlight="best seat."
        text="Create a free account to book tickets, keep track of your shows and cancel in a tap."
      />

      <form className="auth-card" onSubmit={handleSubmit} noValidate>
        <h1>Create account</h1>
        <p className="page-subtitle">It takes less than a minute.</p>

        {serverError && <div className="alert alert-error" role="alert">{serverError}</div>}

        {field("name", "Full name", "text", "Rahul Sharma", "name")}
        {field("email", "Email", "email", "you@example.com", "email")}

        <div className="form-group">
          <label htmlFor="password">Password</label>
          <div className="password-wrap">
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              className={`input ${errors.password ? "invalid" : ""}`}
              placeholder="At least 8 characters"
              value={form.password}
              onChange={handleChange}
              autoComplete="new-password"
              aria-invalid={!!errors.password}
            />
            <button type="button" className="password-toggle" onClick={() => setShowPassword((s) => !s)}>
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
          {errors.password && <span className="field-error">{errors.password}</span>}
        </div>

        {field("confirmPassword", "Confirm password", showPassword ? "text" : "password", "Repeat your password", "new-password")}

        <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={loading}>
          {loading && <span className="spinner" aria-hidden="true" />}
          {loading ? "Creating account..." : "Create account"}
        </button>

        <p className="auth-footer">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </form>
    </div>
  );
}
