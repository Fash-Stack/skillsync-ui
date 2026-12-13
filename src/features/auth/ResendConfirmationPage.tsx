import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useLocation } from 'react-router-dom';
import { ApiError } from '../../shared/api/apiClient';
import { mapAuthError, resendConfirmation } from '../../shared/auth/authApi';
import { useOnlineStatus } from '../../shared/hooks/useOnlineStatus';
import { Alert } from '../../ui/Alert';
import { Button, LinkButton } from '../../ui/Button';
import { TextField } from '../../ui/TextField';
import { AuthLayout } from './AuthLayout';
import './AuthForms.css';

interface ResendLocationState {
  email?: string;
}

function isEmailShapeValid(value: string): boolean {
  const trimmed = value.trim();
  return trimmed.length > 0 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

export function ResendConfirmationPage() {
  const location = useLocation();
  const isOnline = useOnlineStatus();

  const locationState = (location.state as ResendLocationState | null) ?? null;

  const [email, setEmail] = useState(locationState?.email ?? '');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [rateLimitSeconds, setRateLimitSeconds] = useState(0);
  const [isSent, setIsSent] = useState(false);

  const alertRef = useRef<HTMLDivElement | null>(null);
  const emailRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    document.title = 'Resend confirmation email — SkillSync';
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
      await resendConfirmation(trimmedEmail);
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
        panelTitle="Resend confirmation email"
        panelText="Resend the confirmation email for your SkillSync account."
      >
        <div className="auth-form__header">
          <h1 className="auth-form__title">Check your email</h1>
          <p className="auth-form__subtitle">
            We sent a confirmation link to your email address.
          </p>
        </div>

        <Alert tone="info" className="auth-form__alert">
          If an account exists for this email, we have sent a confirmation email.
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
      panelTitle="Resend confirmation email"
      panelText="Resend the confirmation email for your SkillSync account."
    >
      <div className="auth-form__header">
        <h1 className="auth-form__title">Resend confirmation email</h1>
        <p className="auth-form__subtitle">
          Enter the email address of the account whose confirmation email you want to resend.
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
          Resend confirmation email
        </Button>
      </form>

      {isSubmitting && (
        <p className="auth-form__status-note" role="status" aria-live="polite">
          Resending confirmation email…
        </p>
      )}

      {!isOnline && (
        <p className="auth-form__status-note">
          You are offline. Reconnect to resend the email.
        </p>
      )}
    </AuthLayout>
  );
}
