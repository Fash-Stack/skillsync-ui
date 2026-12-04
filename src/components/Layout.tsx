import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';
import { FEATURED_COURSE_SLUG } from '../data/sampleData';
import './Layout.css';

interface LayoutProps {
  children: ReactNode;
  hasBottomBar?: boolean;
}

export function Layout({ children, hasBottomBar = false }: LayoutProps) {
  return (
    <div className={`app-shell ${hasBottomBar ? 'app-shell--with-bottom-bar' : ''}`}>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <div className="demo-banner" role="note" aria-label="Demo status">
        <div className="container demo-banner__inner">
          <span className="demo-banner__label">Demo: sample data</span>
          <span className="demo-banner__hint">
            Screen 1 of presentation: Course details
          </span>
        </div>
      </div>

      <header className="site-header">
        <div className="container site-header__inner">
          <Link to={`/courses/${FEATURED_COURSE_SLUG}`} className="brand-link">
            <svg
              className="brand-mark"
              width="28"
              height="28"
              viewBox="0 0 28 28"
              fill="none"
              aria-hidden="true"
            >
              <rect width="28" height="28" rx="6" fill="#0B5E57" />
              <path
                d="M7 18L12 13L16 16L21 9"
                stroke="#FFFFFF"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="21" cy="9" r="2.5" fill="#F2B33D" />
            </svg>
            <span className="brand-name">SkillSync</span>
          </Link>

          <nav className="site-nav" aria-label="Main navigation">
            <Link to={`/courses/${FEATURED_COURSE_SLUG}`} className="site-nav__link">
              Courses
            </Link>
            <Link to="/login" className="site-nav__link">
              Log in
            </Link>
          </nav>
        </div>
      </header>

      <main id="main-content" className="site-main" tabIndex={-1}>
        {children}
      </main>

      <footer className="site-footer">
        <div className="container site-footer__inner">
          <div className="site-footer__brand">
            <span className="site-footer__title">SkillSync</span>
            <p className="site-footer__desc">
              Practical courses with a clear path: lessons, a reviewed project, and a verified certificate.
            </p>
            <span className="demo-banner__label demo-banner__label--dark">
              Demo: sample data
            </span>
          </div>

          <nav className="site-footer__links" aria-label="Footer navigation">
            <Link to="/about">About</Link>
            <Link to="/help">Help</Link>
            <Link to="/terms">Terms</Link>
            <Link to="/privacy">Privacy</Link>
            <Link to="/refunds">Refunds</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
