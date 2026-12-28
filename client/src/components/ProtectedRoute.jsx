import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/**
 * Returns the default home route for each role.
 */
export const getHomeRoute = (user) => {
  if (!user) return "/login";
  if (!user.isProfileComplete || user.role === "pending") return "/complete-profile";
  switch (user.role) {
    case "owner":
      return "/owner/profile";
    case "supplier":
      return "/supplier/profile";
    case "worker":
      return "/worker/profile";
    case "customer":
      return "/customer/profile";
    default:
      return "/login";
  }
};

/**
 * Frontend RBAC route guard.
 * Note: The REAL security is on the backend middleware — this keeps the UI clean.
 */
const ProtectedRoute = ({ allowedRoles }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="loading-screen">Loading Deep Sales Agency...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Force brand-new Google users to complete their profile before visiting any other page
  if (!user.isProfileComplete || user.role === "pending") {
    return <Navigate to="/complete-profile" replace />;
  }

  // Block access to pages belonging to other roles
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getHomeRoute(user)} replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
