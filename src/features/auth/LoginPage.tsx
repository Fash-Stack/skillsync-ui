import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../app/useAuth';
import { ApiError } from '../../shared/api/apiClient';
import { mapAuthError } from '../../shared/auth/authApi';
import { useOnlineStatus } from '../../shared/hooks/useOnlineStatus';
import { Alert } from '../../ui/Alert';
import { Button } from '../../ui/Button';
import { TextField } from '../../ui/TextField';
import { AuthLayout } from './AuthLayout';
import './AuthForms.css';

interface LoginLocationState {
  email?: string;
  infoMessage?: string;
  returnTo?: string;
}

function getSafeReturnTo(raw: string | null | undefined): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) {
    return '/dashboard';
  }
  return raw;
}

function isEmailShapeValid(value: string): boolean {
  const trimmed = value.trim();
  return trimmed.length > 0 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { isAuthenticated, login, sessionMessage, clearSessionMessage } = useAuth();
  const isOnline = useOnlineStatus();

  const locationState = (location.state as LoginLocationState | null) ?? null;
  const returnTo = getSafeReturnTo(
    searchParams.get('returnTo') ?? locationState?.returnTo
  );

  const [email, setEmail] = useState(locationState?.email ?? '');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [rateLimitSeconds, setRateLimitSeconds] = useState(0);

  const alertRef = useRef<HTMLDivElement | null>(null);
  const emailRef = useRef<HTMLInputElement | null>(null);
  const passwordRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    document.title = 'Log in — SkillSync';
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      navigate(returnTo, { replace: true });
    }
  }, [isAuthenticated, navigate, returnTo]);

  useEffect(() => {
    if (rateLimitSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setRateLimitSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [rateLimitSeconds]);

  useEffect(() => {
    if (formError) {
      alertRef.current?.focus();
    }
  }, [formError]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting || rateLimitSeconds > 0 || !isOnline) return;

    setEmailError(null);
    setPasswordError(null);
    setFormError(null);
    clearSessionMessage();

    const trimmedEmail = email.trim();

    if (!isEmailShapeValid(trimmedEmail)) {
      setEmailError('Enter a valid email address.');
      emailRef.current?.focus();
      return;
    }

    if (!password) {
      setPasswordError('Enter your password.');
      passwordRef.current?.focus();
      return;
    }

    setIsSubmitting(true);

    try {
      await login(trimmedEmail, password);
      navigate(returnTo, { replace: true });
    } catch (error) {
      setIsSubmitting(false);

      if (error instanceof ApiError) {
        if (error.status === 429) {
          setRateLimitSeconds(60);
          setFormError('Too many tries. Wait one minute.');
          return;
        }

        if (error.code === 'Identity.InvalidEmail') {
          setEmailError(mapAuthError(error));
          emailRef.current?.focus();
          return;
        }

        if (error.code === 'Identity.PasswordRequired') {
          setPasswordError(mapAuthError(error));
          passwordRef.current?.focus();
          return;
        }
      }

      setFormError(mapAuthError(error));
    }
  };

  const bannerMessage = locationState?.infoMessage || sessionMessage;

  return (
    <AuthLayout
      panelTitle="Welcome back to your path"
      panelText="Log in to continue where you stopped and manage your SkillSync account."
    >
      <div className="auth-form__header">
        <h1 className="auth-form__title">Log in</h1>
        <p className="auth-form__subtitle">
          Enter the email and password for your SkillSync account.
        </p>
      </div>

      {bannerMessage && !formError && (
        <Alert tone="info" className="auth-form__alert">
          {bannerMessage}
        </Alert>
      )}

      {formError && (
        <Alert
          ref={alertRef}
          tone="error"
          tabIndex={-1}
          className="auth-form__alert"
        >
          <span>{formError}</span>
          {rateLimitSeconds > 0 && <span> ({rateLimitSeconds}s)</span>}
        </Alert>
      )}

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <TextField
          ref={emailRef}
          label="Email address"
          type="email"
          name="email"
          inputMode="email"
          autoComplete="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (emailError) setEmailError(null);
          }}
          error={emailError}
          disabled={isSubmitting}
          required
        />

        <TextField
          ref={passwordRef}
          label="Password"
          type="password"
          name="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            if (passwordError) setPasswordError(null);
          }}
          error={passwordError}
          disabled={isSubmitting}
          required
        />

        <Button
          type="submit"
          variant="primary"
          fullWidth
          busy={isSubmitting}
          disabled={!isOnline || rateLimitSeconds > 0}
        >
          Log in
        </Button>

        {isSubmitting && (
          <p className="auth-form__status-note" role="status" aria-live="polite">
            Logging in…
          </p>
        )}

        {!isOnline && (
          <p className="auth-form__status-note">
            You are offline. Reconnect to log in.
          </p>
        )}
      </form>

      <div className="auth-form__switch">
        New to SkillSync?{' '}
        <Link to={`/register${returnTo !== '/' ? `?returnTo=${encodeURIComponent(returnTo)}` : ''}`}>
          Create account
        </Link>
      </div>
    </AuthLayout>
  );
}
