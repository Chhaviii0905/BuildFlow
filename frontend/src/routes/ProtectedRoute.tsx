import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import SessionLoading from "../components/common/SessionLoading";
import SessionError from "../components/common/SessionError";

function ProtectedRoute() {
  const {
    isAuthenticated,
    isInitializing,
    initializationError,
    retrySessionRestore
  } = useAuth();

  if (isInitializing) {
    return <SessionLoading />;
  }

  if (initializationError) {
    return (
      <SessionError
        message={initializationError}
        onRetry={() => void retrySessionRestore()}
      />
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;