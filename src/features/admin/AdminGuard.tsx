import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../app/useAuth';
import { LinkButton } from '../../ui/Button';
import './AdminPages.css';

interface AccessPanelProps {
  title: string;
  children: ReactNode;
  actions: ReactNode;
}

function AccessPanel({ title, children, actions }: AccessPanelProps) {
  return (
    <section className="admin-access" aria-labelledby="admin-access-title">
      <div className="container reading-container">
        <div className="admin-access__card">
          <h1 id="admin-access-title" className="admin-access__title">
            {title}
          </h1>
          <div className="admin-access__text">{children}</div>
          <div className="admin-access__actions">{actions}</div>
        </div>
      </div>
    </section>
  );
}

export function AdminGuard({ children }: { children: ReactNode }) {
  const { isAuthenticated, meRoles } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    const returnTo = `${location.pathname}${location.search}`;
    const loginHref = `/login?returnTo=${encodeURIComponent(returnTo)}`;

    return (
      <AccessPanel
        title="Sign in to review courses"
        actions={
          <>
            <LinkButton to={loginHref}>Log in</LinkButton>
            <LinkButton to="/courses" variant="outline">
              Browse courses
            </LinkButton>
          </>
        }
      >
        <p>
          The admin review area is only available to signed-in administrator
          accounts.
        </p>
      </AccessPanel>
    );
  }

  if (!meRoles.includes('Admin')) {
    return (
      <AccessPanel
        title="You don't have access to the review area"
        actions={
          <>
            <LinkButton to="/" variant="outline">
              Back to home
            </LinkButton>
            <LinkButton to="/courses" variant="outline">
              Browse courses
            </LinkButton>
          </>
        }
      >
        <p>
          This area is for administrator accounts. Your account is signed in,
          but it does not have the Admin role.
        </p>
        <p>
          If you should have review access, sign in with an administrator
          account or contact support.
        </p>
      </AccessPanel>
    );
  }

  return <>{children}</>;
}
