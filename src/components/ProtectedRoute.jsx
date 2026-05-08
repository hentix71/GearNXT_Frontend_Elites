import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

const roleHome = {
  admin: "/admin",
  staff: "/staff",
  customer: "/customer",
};

export function ProtectedRoute({ allowedRoles }) {
  const location = useLocation();
  const { isAuthenticated, currentUser } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (allowedRoles && !allowedRoles.includes(currentUser.role)) {
    return (
      <Navigate
        to="/unauthorized"
        replace
        state={{
          from: location,
          requiredRole: allowedRoles.join(" or "),
        }}
      />
    );
  }

  return <Outlet />;
}

export function PublicOnlyRoute() {
  const { isAuthenticated, currentUser } = useAuth();

  if (isAuthenticated) {
    return <Navigate to={roleHome[currentUser.role] || "/"} replace />;
  }

  return <Outlet />;
}
