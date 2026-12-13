import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ApiError } from '../../shared/api/apiClient';
import {
  evaluatePasswordRules,
  mapAuthError,
  resetPassword,
} from '../../shared/auth/authApi';
import { useOnlineStatus } from '../../shared/hooks/useOnlineStatus';
import { Alert } from '../../ui/Alert';
import { Button, LinkButton } from '../../ui/Button';
import { TextField } from '../../ui/TextField';
import { AuthLayout } from './AuthLayout';
import './AuthForms.css';

type ResetStatus = 'form' | 'success' | 'invalid-link';

function hasValidParams(email: string, token: string): boolean {
  return email.length > 0 && token.length > 0;
}

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const isOnline = useOnlineStatus();

  const email = searchParams.get('email')?.trim() ?? '';
  const token = searchParams.get('token')?.trim() ?? '';

  const [status, setStatus] = useState<ResetStatus>(() =>
    hasValidParams(email, token) ? 'form' : 'invalid-link'
  );
  const [password, setPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [rateLimitSeconds, setRateLimitSeconds] = useState(0);

  const alertRef = useRef<HTMLDivElement | null>(null);
  const passwordRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    document.title = 'Reset password — SkillSync';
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

  const passwordRules = evaluatePasswordRules(password);
  const allPasswordRulesMet = passwordRules.every((rule) => rule.met);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting || rateLimitSeconds > 0 || !isOnline) return;

    setPasswordError(null);
    setFormError(null);

    if (!allPasswordRulesMet) {
      setPasswordError('Your password must meet all five rules below.');
      passwordRef.current?.focus();
      return;
    }

    setIsSubmitting(true);

    try {
      await resetPassword(email, token, password);
      setIsSubmitting(false);
      setStatus('success');
    } catch (error) {
      setIsSubmitting(false);

      if (error instanceof ApiError && error.status === 429) {
        setRateLimitSeconds(60);
        setFormError('Too many tries. Wait a minute.');
        return;
      }

      if (error instanceof ApiError && error.code === 'Identity.InvalidPasswordResetLink') {
        setStatus('invalid-link');
        return;
      }

      setFormError(mapAuthError(error));
    }
  };

  if (status === 'invalid-link') {
    return (
      <AuthLayout
        panelTitle="Reset password"
        panelText="Set a new password for your SkillSync account."
      >
        <div className="auth-form__header">
          <h1 className="auth-form__title">Reset link not valid</h1>
          <p className="auth-form__subtitle">
            This password reset link may have expired or already been used.
          </p>
        </div>

        <Alert
          ref={alertRef}
          tone="error"
          tabIndex={-1}
          className="auth-form__alert"
        >
          This password reset link is not valid or has already been used.
        </Alert>

        <div className="auth-state-actions">
          <LinkButton to="/login" variant="primary" fullWidth>
            Log in
          </LinkButton>
        </div>
      </AuthLayout>
    );
  }

  if (status === 'success') {
    return (
      <AuthLayout
        panelTitle="Reset password"
        panelText="Set a new password for your SkillSync account."
      >
        <div className="auth-form__header">
          <h1 className="auth-form__title">Password reset</h1>
          <p className="auth-form__subtitle">
            Your password has been reset. You can now log in with the new password.
          </p>
        </div>

        <Alert tone="success" className="auth-form__alert">
          Your password has been reset.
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
      panelTitle="Reset password"
      panelText="Set a new password for your SkillSync account."
    >
      <div className="auth-form__header">
        <h1 className="auth-form__title">Reset password</h1>
        <p className="auth-form__subtitle">
          Choose a new password for your SkillSync account.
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
          ref={passwordRef}
          label="New password"
          type="password"
          name="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            if (passwordError) setPasswordError(null);
          }}
          error={passwordError}
          disabled={isSubmitting}
          required
        />

        <div>
          <ul className="password-checklist" aria-label="Password rules">
            {passwordRules.map((rule) => (
              <li
                key={rule.id}
                className={`password-checklist__item ${
                  rule.met ? 'password-checklist__item--met' : ''
                }`}
              >
                <svg
                  className="password-checklist__icon"
                  width="16"
                  height="16"
                  viewBox="0 0 16 16"
                  aria-hidden="true"
                >
                  {rule.met ? (
                    <path d="M6.5 11.5L3 8l1.1-1.1 2.4 2.4 5.4-5.4L13 5l-6.5 6.5z" />
                  ) : (
                    <circle cx="8" cy="8" r="3" />
                  )}
                </svg>
                <span>
                  {rule.met ? 'Met: ' : 'Not met: '}
                  {rule.label}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <Button
          type="submit"
          variant="primary"
          fullWidth
          busy={isSubmitting}
          disabled={!isOnline || rateLimitSeconds > 0}
        >
          Reset password
        </Button>
      </form>

      {isSubmitting && (
        <p className="auth-form__status-note" role="status" aria-live="polite">
          Resetting password…
        </p>
      )}

      {!isOnline && (
        <p className="auth-form__status-note">
          You are offline. Reconnect to reset your password.
        </p>
      )}
    </AuthLayout>
  );
}
