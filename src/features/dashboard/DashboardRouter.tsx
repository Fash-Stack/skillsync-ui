import { useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../app/useAuth';

/** Decides which dashboard URL to send the user to based on their roles.
 *  Priority: Admin > Instructor > Student.
 *  Uses meRoles (from /auth/me) which falls back to token claims while loading.
 *  If the user is not authenticated, sends them to login with a returnTo. */
export function DashboardRouter() {
  const { isAuthenticated, meRoles } = useAuth();
  const location = useLocation();

  useEffect(() => {
    document.title = 'Dashboard — SkillSync';
  }, []);

  if (!isAuthenticated) {
    const returnTo = `${location.pathname}${location.search}`;
    return (
      <Navigate
        to={`/login?returnTo=${encodeURIComponent(returnTo)}`}
        replace
      />
    );
  }

  if (meRoles.includes('Admin')) {
    return <Navigate to="/dashboard/admin" replace />;
  }

  if (meRoles.includes('Instructor')) {
    return <Navigate to="/dashboard/instructor" replace />;
  }

  return <Navigate to="/dashboard/student" replace />;
}
