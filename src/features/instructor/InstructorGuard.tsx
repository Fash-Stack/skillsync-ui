import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../app/useAuth';
import { LinkButton } from '../../ui/Button';
import './InstructorPages.css';

interface AccessPanelProps {
  title: string;
  children: ReactNode;
  actions: ReactNode;
}

function AccessPanel({ title, children, actions }: AccessPanelProps) {
  return (
    <section className="instructor-access" aria-labelledby="instructor-access-title">
      <div className="container reading-container">
        <div className="instructor-access__card">
          <h1 id="instructor-access-title" className="instructor-access__title">
            {title}
          </h1>
          <div className="instructor-access__text">{children}</div>
          <div className="instructor-access__actions">{actions}</div>
        </div>
      </div>
    </section>
  );
}

export function InstructorGuard({ children }: { children: ReactNode }) {
  const { isAuthenticated, meRoles } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    const returnTo = `${location.pathname}${location.search}`;
    const loginHref = `/login?returnTo=${encodeURIComponent(returnTo)}`;

    return (
      <AccessPanel
        title="Sign in to manage your courses"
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
          The instructor area is only available to signed-in instructor
          accounts.
        </p>
      </AccessPanel>
    );
  }

  if (!meRoles.includes('Instructor')) {
    return (
      <AccessPanel
        title="You don't have access to the instructor area"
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
          This area is for instructor accounts. Your account is signed in, but it
          does not have the Instructor role.
        </p>
        <p>
          If you teach on SkillSync, sign in with your instructor account or
          contact support to ask about your role.
        </p>
      </AccessPanel>
    );
  }

  return <>{children}</>;
}
