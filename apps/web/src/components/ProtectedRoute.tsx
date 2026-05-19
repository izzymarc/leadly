import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, business, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
        <p>Loading Leadly…</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const onOnboarding = location.pathname.startsWith("/onboarding");
  if (!onOnboarding && business && !business.onboardingComplete) {
    return <Navigate to="/onboarding" replace />;
  }
  if (!onOnboarding && !business) {
    return <Navigate to="/onboarding" replace />;
  }

  return <>{children}</>;
}
