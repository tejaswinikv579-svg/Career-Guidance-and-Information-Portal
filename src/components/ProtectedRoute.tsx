import { Navigate, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth, getHomePathForRole } from '../context/AuthContext';
import type { UserRole } from '../types/models';
import { LoadingState } from './FeedbackStates';

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles: UserRole[];
  deniedNotice?: string;
}

/**
 * Protects routes by authentication status and user role (student / teacher / admin).
 * Unauthenticated visitors always redirect to the Sign In page ("/").
 * Authenticated users lacking the required role redirect to their own dashboard
 * with an optional explanatory notice message.
 */
export function ProtectedRoute({ children, allowedRoles, deniedNotice }: ProtectedRouteProps) {
  const { user, ready } = useAuth();
  const location = useLocation();

  if (!ready) {
    return (
      <div className="container py-5">
        <LoadingState message="Checking your session..." />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/" state={{ from: location.pathname }} replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return (
      <Navigate
        to={getHomePathForRole(user.role)}
        state={deniedNotice ? { notice: deniedNotice } : undefined}
        replace
      />
    );
  }

  return <>{children}</>;
}
