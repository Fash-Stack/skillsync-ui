import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from './useAuth';
import { useOnlineStatus } from '../shared/hooks/useOnlineStatus';
import { Badge } from '../ui/Badge';
import { Button, LinkButton } from '../ui/Button';
import './PublicLayout.css';

interface PublicLayoutProps {
  children: ReactNode;
}

function BrandMark() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <rect width="28" height="28" rx="6" fill="#0B5E57" />
      <path
        d="M7 19L12 14L16 17L21 9"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="21" cy="9" r="2.5" fill="#F2B33D" />
    </svg>
  );
}

export function PublicLayout({ children }: PublicLayoutProps) {
  const { isAuthenticated, meRoles, logout } = useAuth();
  const isInstructor = isAuthenticated && meRoles.includes('Instructor');
  const isAdmin = isAuthenticated && meRoles.includes('Admin');
  const isOnline = useOnlineStatus();

  return (
    <div className="public-shell">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {!isOnline && (
        <div className="offline-strip" role="status" aria-live="polite">
          <div className="container offline-strip__inner">
            <svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path d="M10 2L1 18h18L10 2zm-1 6h2v4H9V8zm0 6h2v2H9v-2z" />
            </svg>
            <span>You are offline. Reconnect to sign in or create an account.</span>
          </div>
        </div>
      )}

      <header className="public-header">
        <div className="container public-header__inner">
          <Link to="/" className="brand-link">
            <BrandMark />
            <span>SkillSync</span>
          </Link>

          <nav className="public-nav" aria-label="Main navigation">
            <div className="public-nav__anchors">
              <Link to="/courses" className="public-nav__link">
                Browse courses
              </Link>
              <a href="/#how-it-works" className="public-nav__link">
                How the Path works
              </a>
              <a href="/#payment-in-parts" className="public-nav__link">
                Pay in parts
              </a>
              <a href="/#for-tutors" className="public-nav__link">
                For tutors
              </a>
              <a href="/#questions" className="public-nav__link">
                Questions
              </a>
            </div>

            {isAuthenticated ? (
              <div className="public-nav__session">
                {isAdmin && (
                  <Link to="/admin/reviews" className="public-nav__link">
                    Review queue
                  </Link>
                )}
                {isInstructor && (
                  <Link
                    to="/instructor/courses"
                    className="public-nav__link public-nav__instructor"
                  >
                    My courses
                  </Link>
                )}
                <Badge tone="teal" className="public-nav__badge">
                  Signed in
                </Badge>
                <LinkButton to="/dashboard" size="small" className="public-nav__cta">
                  Dashboard
                </LinkButton>
                <Button variant="outline" size="small" onClick={() => void logout()}>
                  Log out
                </Button>
              </div>
            ) : (
              <>
                <Link to="/login" className="public-nav__link">
                  Log in
                </Link>
                <LinkButton to="/register" size="small" className="public-nav__cta">
                  Create account
                </LinkButton>
              </>
            )}
          </nav>
        </div>
      </header>

      <main id="main-content" className="public-main" tabIndex={-1}>
        {children}
      </main>

      <footer className="public-footer">
        <div className="container public-footer__grid">
          <div className="public-footer__brand-col">
            <div className="public-footer__brand">
              <BrandMark />
              <span>SkillSync</span>
            </div>
            <p className="public-footer__desc">
              A clear path for practical learning: short lessons, real practice, human project review, and verifiable certificates.
            </p>
            <p className="public-footer__meta">
              Built for Nigeria. Designed to work on low data and small screens.
            </p>
          </div>

          <nav className="public-footer__col" aria-label="Explore">
            <h2 className="public-footer__col-title">Explore</h2>
            <Link to="/courses">Browse courses</Link>
            <a href="/#how-it-works">How the Path works</a>
            <a href="/#payment-in-parts">Pay in parts</a>
            <a href="/#for-tutors">Teach on SkillSync</a>
            <a href="/#questions">Questions &amp; answers</a>
          </nav>

          <nav className="public-footer__col" aria-label="Account">
            <h2 className="public-footer__col-title">Account</h2>
            {isInstructor && (
              <Link to="/instructor/courses">My courses</Link>
            )}
            <Link to="/register">Create account</Link>
            <Link to="/login">Log in</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
