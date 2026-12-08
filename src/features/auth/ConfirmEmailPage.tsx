import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ApiError } from '../../shared/api/apiClient';
import { confirmEmail, mapAuthError } from '../../shared/auth/authApi';
import { useOnlineStatus } from '../../shared/hooks/useOnlineStatus';
import { Alert } from '../../ui/Alert';
import { Button, LinkButton } from '../../ui/Button';
import { AuthLayout } from './AuthLayout';
import './AuthForms.css';

type ConfirmStatus = 'loading' | 'success' | 'invalid-link' | 'error';

const GUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function hasValidParams(userId: string, token: string): boolean {
  return GUID_REGEX.test(userId) && token.length > 0;
}

export function ConfirmEmailPage() {
  const [searchParams] = useSearchParams();
  const isOnline = useOnlineStatus();

  const [credentials] = useState(() => ({
    userId: searchParams.get('userId')?.trim() ?? '',
    token: searchParams.get('token')?.trim() ?? '',
  }));

  const [status, setStatus] = useState<ConfirmStatus>(() => {
    if (!hasValidParams(credentials.userId, credentials.token)) {
      return 'invalid-link';
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return 'error';
    }
    return 'loading';
  });

  const [errorMessage, setErrorMessage] = useState<string | null>(() => {
    if (
      hasValidParams(credentials.userId, credentials.token) &&
      typeof navigator !== 'undefined' &&
      !navigator.onLine
    ) {
      return 'You are offline. Reconnect and try again.';
    }
    return null;
  });

  const [rateLimitSeconds, setRateLimitSeconds] = useState(0);

  const hasStartedRef = useRef(false);
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const alertRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    document.title = 'Confirm email — SkillSync';
    // Remove token from the address bar once captured in state
    if (window.location.search) {
      window.history.replaceState({}, '', '/confirm-email');
    }
  }, []);

  useEffect(() => {
    if (rateLimitSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setRateLimitSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [rateLimitSeconds]);

  const submitConfirmation = useCallback(async () => {
    if (!hasValidParams(credentials.userId, credentials.token)) {
      setStatus('invalid-link');
      return;
    }

    try {
      await confirmEmail(credentials.userId, credentials.token);
      setStatus('success');
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 429) {
          setRateLimitSeconds(60);
          setStatus('error');
          setErrorMessage('Too many tries. Wait one minute before trying again.');
          return;
        }

        if (error.code === 'Identity.InvalidEmailConfirmationLink') {
          setStatus('invalid-link');
          return;
        }
      }

      setStatus('error');
      setErrorMessage(mapAuthError(error));
    }
  }, [credentials.token, credentials.userId]);

  const handleRetry = () => {
    setStatus('loading');
    setErrorMessage(null);
    void submitConfirmation();
  };

  useEffect(() => {
    if (hasStartedRef.current) return;
    hasStartedRef.current = true;

    if (!hasValidParams(credentials.userId, credentials.token)) {
      return;
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return;
    }

    confirmEmail(credentials.userId, credentials.token)
      .then(() => {
        setStatus('success');
      })
      .catch((error: unknown) => {
        if (error instanceof ApiError) {
          if (error.status === 429) {
            setRateLimitSeconds(60);
            setStatus('error');
            setErrorMessage('Too many tries. Wait one minute before trying again.');
            return;
          }

          if (error.code === 'Identity.InvalidEmailConfirmationLink') {
            setStatus('invalid-link');
            return;
          }
        }

        setStatus('error');
        setErrorMessage(mapAuthError(error));
      });
  }, [credentials.token, credentials.userId]);

  useEffect(() => {
    if (status === 'success') {
      headingRef.current?.focus();
    } else if (status === 'invalid-link' || status === 'error') {
      alertRef.current?.focus();
    }
  }, [status]);

  return (
    <AuthLayout
      panelTitle="Confirm your email"
      panelText="One quick check keeps your SkillSync account secure before you start learning."
    >
      {status === 'loading' && (
        <div role="status" aria-live="polite">
          <div className="auth-form__header">
            <h1 className="auth-form__title">Confirming your email</h1>
            <p className="auth-form__subtitle">
              Please wait a moment while we check your confirmation link.
            </p>
          </div>
        </div>
      )}

      {status === 'success' && (
        <div>
          <div className="auth-form__header">
            <h1 ref={headingRef} tabIndex={-1} className="auth-form__title">
              Email confirmed
            </h1>
            <p className="auth-form__subtitle">
              Your email address is confirmed. You can now log in to your SkillSync account.
            </p>
          </div>

          <Alert tone="success" className="auth-form__alert">
            Your account is active and ready.
          </Alert>

          <div className="auth-state-actions">
            <LinkButton to="/login" variant="primary" fullWidth>
              Log in
            </LinkButton>
          </div>
        </div>
      )}

      {status === 'invalid-link' && (
        <div>
          <div className="auth-form__header">
            <h1 className="auth-form__title">Confirmation link not valid</h1>
            <p className="auth-form__subtitle">
              This confirmation link may have expired or already been used.
            </p>
          </div>

          <Alert
            ref={alertRef}
            tone="error"
            tabIndex={-1}
            className="auth-form__alert"
          >
            This confirmation link is not valid or has already been used. Request a new email to confirm your account.
          </Alert>

          <div className="auth-state-actions">
            <LinkButton to="/resend-confirmation" variant="primary" fullWidth>
              Request a new confirmation email
            </LinkButton>
          </div>

          <div className="auth-form__switch">
            Already confirmed? <Link to="/login">Log in</Link>
          </div>
        </div>
      )}

      {status === 'error' && (
        <div>
          <div className="auth-form__header">
            <h1 className="auth-form__title">Could not confirm email</h1>
            <p className="auth-form__subtitle">
              We could not complete your confirmation right now.
            </p>
          </div>

          <Alert
            ref={alertRef}
            tone="error"
            tabIndex={-1}
            className="auth-form__alert"
          >
            <span>{errorMessage ?? 'Something went wrong on our side. Please try again.'}</span>
            {rateLimitSeconds > 0 && <span> ({rateLimitSeconds}s)</span>}
          </Alert>

          <div className="auth-state-actions">
            <Button
              type="button"
              variant="primary"
              fullWidth
              disabled={!isOnline || rateLimitSeconds > 0}
              onClick={handleRetry}
            >
              Try again
            </Button>
            <LinkButton to="/resend-confirmation" variant="outline" fullWidth>
              Request a new confirmation email
            </LinkButton>
          </div>
        </div>
      )}
    </AuthLayout>
  );
}
