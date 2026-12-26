import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "../hook/useAuth";
import { PageLoader } from "../../shared/components/States";

/** Sends people who are signed in back to wherever they were heading. */
const AuthRoute = () => {
  const { user, isLoading } = useAuth();
  const { state } = useLocation();

  if (isLoading) return <PageLoader />;
  if (user) return <Navigate to={state?.from || "/"} replace />;

  return <Outlet />;
};

export default AuthRoute;
