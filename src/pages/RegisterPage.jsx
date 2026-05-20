import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import GearNxtLogo from "../components/GearNxtLogo";
import { useAuth } from "../hooks/useAuth";

const roleHome = {
  admin: "/admin",
  staff: "/staff",
  customer: "/customer",
};

function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  function handleChange(field, value) {
    setForm((previous) => ({ ...previous, [field]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (form.password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);

    const result = await register({
      fullName: form.fullName,
      email: form.email,
      phone: form.phone,
      password: form.password,
      confirmPassword: form.confirmPassword,
    });

    if (!result.ok) {
      setError(result.message);
      setSubmitting(false);
      return;
    }

    navigate(roleHome[result.user.role] || "/", { replace: true });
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
        <p className="eyebrow-text">Create Account</p>
        <h1>Register for GearNXT</h1>
        <p className="muted-text auth-subtitle">
          Customer self-registration only. Staff and admin accounts are managed
          from admin controls.
        </p>

        <form className="auth-form" onSubmit={handleSubmit}>
          <label className="field-wrap">
            Full Name
            <input
              className="field-input"
              value={form.fullName}
              onChange={(event) => handleChange("fullName", event.target.value)}
              placeholder="Your full name"
              required
            />
          </label>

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
            Phone
            <input
              className="field-input"
              value={form.phone}
              onChange={(event) => handleChange("phone", event.target.value)}
              placeholder="+9779800000000"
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
                placeholder="At least 8 characters"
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

          <label className="field-wrap">
            Confirm Password
            <div className="auth-password-wrap">
              <input
                className="field-input auth-password-input"
                type={showConfirmPassword ? "text" : "password"}
                value={form.confirmPassword}
                onChange={(event) =>
                  handleChange("confirmPassword", event.target.value)
                }
                placeholder="Re-enter password"
                required
              />
              <button
                type="button"
                className="auth-password-toggle"
                aria-label={
                  showConfirmPassword
                    ? "Hide confirm password"
                    : "Show confirm password"
                }
                onClick={() => setShowConfirmPassword((previous) => !previous)}
              >
                {showConfirmPassword ? (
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
            {submitting ? "Creating account..." : "Create Account"}
          </button>
        </form>

        <p className="muted-text auth-link-row">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </article>
    </section>
  );
}

export default RegisterPage;
