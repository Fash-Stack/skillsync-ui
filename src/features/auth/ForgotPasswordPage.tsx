import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useLocation } from 'react-router-dom';
import { ApiError } from '../../shared/api/apiClient';
import { mapAuthError, forgotPassword } from '../../shared/auth/authApi';
import { useOnlineStatus } from '../../shared/hooks/useOnlineStatus';
import { Alert } from '../../ui/Alert';
import { Button, LinkButton } from '../../ui/Button';
import { TextField } from '../../ui/TextField';
import { AuthLayout } from './AuthLayout';
import './AuthForms.css';

interface ForgotLocationState {
  email?: string;
}

function isEmailShapeValid(value: string): boolean {
  const trimmed = value.trim();
  return trimmed.length > 0 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

export function ForgotPasswordPage() {
  const location = useLocation();
  const isOnline = useOnlineStatus();

  const locationState = (location.state as ForgotLocationState | null) ?? null;

  const [email, setEmail] = useState(locationState?.email ?? '');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [rateLimitSeconds, setRateLimitSeconds] = useState(0);
  const [isSent, setIsSent] = useState(false);

  const alertRef = useRef<HTMLDivElement | null>(null);
  const emailRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    document.title = 'Forgot password — SkillSync';
  }, []);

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
    setFormError(null);

    const trimmedEmail = email.trim();

    if (!isEmailShapeValid(trimmedEmail)) {
      setEmailError('Enter a valid email address.');
      emailRef.current?.focus();
      return;
    }

    setIsSubmitting(true);

    try {
      await forgotPassword(trimmedEmail);
      setIsSubmitting(false);
      setIsSent(true);
    } catch (error) {
      setIsSubmitting(false);

      if (error instanceof ApiError && error.status === 429) {
        setRateLimitSeconds(60);
        setFormError('Too many tries. Wait a minute.');
        return;
      }

      setFormError(mapAuthError(error));
    }
  };

  if (isSent) {
    return (
      <AuthLayout
        panelTitle="Forgot password"
        panelText="Request a password reset for your SkillSync account."
      >
        <div className="auth-form__header">
          <h1 className="auth-form__title">Check your email</h1>
          <p className="auth-form__subtitle">
            If an account exists for this email, we have sent a password reset link.
          </p>
        </div>

        <Alert tone="info" className="auth-form__alert">
          If an account exists for this email, we have sent a password reset link to it.
        </Alert>

        <div className="auth-state-actions">
          <LinkButton to="/login" variant="primary" fullWidth>
            Log in
          </LinkButton>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      panelTitle="Forgot password"
      panelText="Request a password reset for your SkillSync account."
    >
      <div className="auth-form__header">
        <h1 className="auth-form__title">Forgot password?</h1>
        <p className="auth-form__subtitle">
          Enter the email address of your account and we will send you a reset link.
        </p>
      </div>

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

        <Button
          type="submit"
          variant="primary"
          fullWidth
          busy={isSubmitting}
          disabled={!isOnline || rateLimitSeconds > 0}
        >
          Send reset link
        </Button>
      </form>

      {isSubmitting && (
        <p className="auth-form__status-note" role="status" aria-live="polite">
          Sending reset link…
        </p>
      )}

      {!isOnline && (
        <p className="auth-form__status-note">
          You are offline. Reconnect to request a reset link.
        </p>
      )}
    </AuthLayout>
  );
}
