import { forwardRef, type ReactNode } from 'react';
import './Alert.css';

export type AlertTone = 'error' | 'warning' | 'info' | 'success';

interface AlertProps {
  tone: AlertTone;
  title?: string;
  children: ReactNode;
  urgent?: boolean;
  tabIndex?: number;
  className?: string;
}

function AlertIcon({ tone }: { tone: AlertTone }) {
  if (tone === 'success') {
    return (
      <svg className="ui-alert__icon" width="18" height="18" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path d="M10 18a8 8 0 1 1 0-16 8 8 0 0 1 0 16zm-1.2-5.2L14.4 7.2 13 5.8 8.8 10 7 8.2 5.6 9.6l3.2 3.2z" />
      </svg>
    );
  }
  if (tone === 'info') {
    return (
      <svg className="ui-alert__icon" width="18" height="18" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path d="M10 18a8 8 0 1 1 0-16 8 8 0 0 1 0 16zm-1-9v5h2V9H9zm0-3v2h2V6H9z" />
      </svg>
    );
  }
  return (
    <svg className="ui-alert__icon" width="18" height="18" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path d="M10 2L1 18h18L10 2zm-1 6h2v4H9V8zm0 6h2v2H9v-2z" />
    </svg>
  );
}

export const Alert = forwardRef<HTMLDivElement, AlertProps>(function Alert(
  { tone, title, children, urgent = tone === 'error', tabIndex, className = '' },
  ref
) {
  return (
    <div
      ref={ref}
      className={`ui-alert ui-alert--${tone} ${className}`.trim()}
      role={urgent ? 'alert' : 'status'}
      aria-live={urgent ? 'assertive' : 'polite'}
      tabIndex={tabIndex}
    >
      <AlertIcon tone={tone} />
      <div className="ui-alert__body">
        {title && <span className="ui-alert__title">{title}</span>}
        <div className="ui-alert__text">{children}</div>
      </div>
    </div>
  );
});
