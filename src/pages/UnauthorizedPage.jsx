import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

const roleHome = {
  admin: "/admin",
  staff: "/staff",
  customer: "/customer",
};

function UnauthorizedPage() {
  const location = useLocation();
  const { currentUser } = useAuth();
  const fromPath = location.state?.from?.pathname || "/";
  const requiredRole = location.state?.requiredRole || "this area";
  const homePath = roleHome[currentUser?.role] || "/";

  return (
    <section className="auth-layout">
      <article className="surface-card auth-card access-card">
        <p className="eyebrow-text">Access Restricted</p>
        <h1>That area is not available for your role.</h1>
        <p className="muted-text auth-subtitle">
          Your account is signed in as {currentUser?.role || "guest"}. The page
          at {fromPath} requires access for {requiredRole}.
        </p>

        <div className="access-actions">
          <Link to={homePath} className="app-button access-button">
            Go to My Workspace
          </Link>
          <Link
            to="/login"
            className="app-button app-button-secondary access-button"
          >
            Switch Account
          </Link>
        </div>
      </article>
    </section>
  );
}

export default UnauthorizedPage;
