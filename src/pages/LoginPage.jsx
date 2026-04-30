import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import GearNxtLogo from "../components/GearNxtLogo";
import { useAuth } from "../hooks/useAuth";

const roleHome = {
  admin: "/admin",
  staff: "/staff",
  customer: "/customer",
};

function LoginPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { login } = useAuth();
  const [form, setForm] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function handleChange(field, value) {
    setForm((previous) => ({ ...previous, [field]: value }));
  }

  function handleQuickFill(role) {
    const presets = {
      admin: { email: "admin@gearnxt.com", password: "admin123" },
      staff: { email: "staff@gearnxt.com", password: "staff123" },
      customer: { email: "customer@gearnxt.com", password: "customer123" },
    };

    setForm(presets[role]);
    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    const result = await login(form.email, form.password);
    if (!result.ok) {
      setError(result.message);
      setSubmitting(false);
      return;
    }

    const redirectedPath = location.state?.from?.pathname;
    const defaultPath = roleHome[result.user.role] || "/";
    navigate(redirectedPath || defaultPath, { replace: true });
    setSubmitting(false);
  }

  return (
    <section className="auth-layout">
      <article className="surface-card auth-card">
        <div className="auth-brand">
          <GearNxtLogo size={40} />
          <div>
            <p className="auth-brand-title">GearNXT</p>
            <p className="auth-brand-subtitle">Vehicle Parts Suite</p>
          </div>
        </div>
        <p className="eyebrow-text">Access Portal</p>
        <h1>Sign in to GearNXT</h1>
        <p className="muted-text auth-subtitle">
          Sign in with your GearNXT account to access your dashboard.
        </p>

        <form className="auth-form" onSubmit={handleSubmit}>
          <label className="field-wrap">
            Email
            <input
              className="field-input"
              type="email"
              value={form.email}
              onChange={(event) => handleChange("email", event.target.value)}
              placeholder="name@gearnxt.com"
              required
            />
          </label>
          <label className="field-wrap">
            Password
            <div className="auth-password-wrap">
              <input
                className="field-input auth-password-input"
                type={showPassword ? "text" : "password"}
                value={form.password}
                onChange={(event) =>
                  handleChange("password", event.target.value)
                }
                placeholder="Enter password"
                required
              />
              <button
                type="button"
                className="auth-password-toggle"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((previous) => !previous)}
              >
                {showPassword ? (
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M3 3l18 18" />
                    <path d="M10.6 10.6a3 3 0 0 0 4.2 4.2" />
                    <path d="M9.9 4.2A10.4 10.4 0 0 1 12 4c6.5 0 10 8 10 8a16.8 16.8 0 0 1-4 5.3" />
                    <path d="M6.6 6.6A16.6 16.6 0 0 0 2 12s3.5 8 10 8a10.4 10.4 0 0 0 2.1-.2" />
                  </svg>
                ) : (
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M2 12s3.5-8 10-8 10 8 10 8-3.5 8-10 8-10-8-10-8Z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            </div>
          </label>

          {error && <p className="auth-error">{error}</p>}

          <button type="submit" className="app-button auth-submit">
            {submitting ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <div className="auth-quick-fill">
          <p className="muted-text">Quick demo login:</p>
          <div className="segment-control">
            <button
              type="button"
              className="segment-button"
              onClick={() => handleQuickFill("admin")}
            >
              Admin
            </button>
            <button
              type="button"
              className="segment-button"
              onClick={() => handleQuickFill("staff")}
            >
              Staff
            </button>
            <button
              type="button"
              className="segment-button"
              onClick={() => handleQuickFill("customer")}
            >
              Customer
            </button>
          </div>
        </div>

        <p className="muted-text auth-link-row">
          New user? <Link to="/register">Create account</Link>
        </p>
      </article>
    </section>
  );
}

export default LoginPage;
