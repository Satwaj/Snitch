import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "../hook/useAuth";
import { PageLoader } from "../../shared/components/States";

const Protected = ({ roles }) => {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) return <PageLoader />;
  if (!user) return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;

  return <Outlet />;
};

export default Protected;
