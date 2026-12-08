import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useOnlineStatus } from '../../shared/hooks/useOnlineStatus';
import { Badge } from '../../ui/Badge';
import './AuthLayout.css';

interface AuthLayoutProps {
  panelTitle: string;
  panelText: string;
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

const BRAND_STEPS = [
  { number: '01', name: 'Learn', note: 'Low-data lessons built for mobile' },
  { number: '02', name: 'Practise', note: 'Guided workshop exercises' },
  { number: '03', name: 'Prove', note: 'Human-reviewed project (Coming soon)' },
  { number: '04', name: 'Earn', note: 'Verified certificate (Coming soon)' },
];

export function AuthLayout({ panelTitle, panelText, children }: AuthLayoutProps) {
  const isOnline = useOnlineStatus();

  return (
    <div className="auth-shell">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {!isOnline && (
        <div className="offline-strip" role="status" aria-live="polite">
          <div className="container offline-strip__inner">
            <svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path d="M10 2L1 18h18L10 2zm-1 6h2v4H9V8zm0 6h2v2H9v-2z" />
            </svg>
            <span>You are offline. Reconnect to continue.</span>
          </div>
        </div>
      )}

      <div className="auth-split">
        {/* Phone header */}
        <header className="auth-mobile-header">
          <Link to="/" className="auth-brand-link">
            <BrandMark />
            <span>SkillSync</span>
          </Link>
          <Link to="/" className="auth-back-link">
            Back to home
          </Link>
        </header>

        {/* Desktop left brand panel */}
        <aside className="auth-brand-panel" aria-label="SkillSync overview">
          <Link to="/" className="auth-brand-panel__logo">
            <BrandMark />
            <span>SkillSync</span>
          </Link>

          <div className="auth-brand-panel__body">
            <Badge tone="amber">Clear path to practical skills</Badge>
            <h2 className="auth-brand-panel__heading">{panelTitle}</h2>
            <p className="auth-brand-panel__copy">{panelText}</p>

            <ol className="auth-path" aria-label="The SkillSync Path">
              {BRAND_STEPS.map((step) => (
                <li key={step.number} className="auth-path__step">
                  <span className="auth-path__dot" aria-hidden="true">
                    {step.number}
                  </span>
                  <span className="auth-path__text">
                    <strong>{step.name}:</strong> {step.note}
                  </span>
                </li>
              ))}
            </ol>
          </div>

          <p className="auth-brand-panel__footer">
            Need help? Return to the{' '}
            <Link to="/" className="auth-brand-panel__footer-link">
              home page
            </Link>
            .
          </p>
        </aside>

        {/* Form column */}
        <main id="main-content" className="auth-form-area" tabIndex={-1}>
          <div className="auth-card">{children}</div>
        </main>
      </div>
    </div>
  );
}
