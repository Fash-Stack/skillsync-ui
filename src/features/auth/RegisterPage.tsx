import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../app/useAuth';
import { ApiError } from '../../shared/api/apiClient';
import {
  evaluatePasswordRules,
  mapAuthError,
  registerUser,
} from '../../shared/auth/authApi';
import { useOnlineStatus } from '../../shared/hooks/useOnlineStatus';
import { Alert } from '../../ui/Alert';
import { Button, LinkButton } from '../../ui/Button';
import { TextField } from '../../ui/TextField';
import { AuthLayout } from './AuthLayout';
import './AuthForms.css';

function getSafeReturnTo(raw: string | null): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) {
    return '/';
  }
  return raw;
}

function isEmailShapeValid(value: string): boolean {
  const trimmed = value.trim();
  return trimmed.length > 0 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

export function RegisterPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { isAuthenticated } = useAuth();
  const isOnline = useOnlineStatus();

  const returnTo = getSafeReturnTo(searchParams.get('returnTo'));

  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [displayNameError, setDisplayNameError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isDuplicateEmail, setIsDuplicateEmail] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [rateLimitSeconds, setRateLimitSeconds] = useState(0);
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);

  const alertRef = useRef<HTMLDivElement | null>(null);
  const emailRef = useRef<HTMLInputElement | null>(null);
  const displayNameRef = useRef<HTMLInputElement | null>(null);
  const passwordRef = useRef<HTMLInputElement | null>(null);
  const checkEmailHeadingRef = useRef<HTMLHeadingElement | null>(null);

  useEffect(() => {
    document.title = registeredEmail
      ? 'Check your email — SkillSync'
      : 'Create your account — SkillSync';
  }, [registeredEmail]);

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

  useEffect(() => {
    if (registeredEmail) {
      checkEmailHeadingRef.current?.focus();
    }
  }, [registeredEmail]);

  const passwordRules = evaluatePasswordRules(password);
  const allPasswordRulesMet = passwordRules.every((rule) => rule.met);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting || rateLimitSeconds > 0 || !isOnline) return;

    setEmailError(null);
    setDisplayNameError(null);
    setPasswordError(null);
    setFormError(null);
    setIsDuplicateEmail(false);

    const trimmedEmail = email.trim();
    const trimmedDisplayName = displayName.trim();

    if (!isEmailShapeValid(trimmedEmail)) {
      setEmailError('Enter a valid email address.');
      emailRef.current?.focus();
      return;
    }

    if (!trimmedDisplayName) {
      setDisplayNameError('Enter a display name.');
      displayNameRef.current?.focus();
      return;
    }

    if (trimmedDisplayName.length > 100) {
      setDisplayNameError('Keep your display name to 100 characters or fewer.');
      displayNameRef.current?.focus();
      return;
    }

    if (/[<>]/.test(trimmedDisplayName)) {
      setDisplayNameError('Display names cannot contain < or > characters.');
      displayNameRef.current?.focus();
      return;
    }

    if (!allPasswordRulesMet) {
      setPasswordError('Your password must meet all five rules below.');
      passwordRef.current?.focus();
      return;
    }

    setIsSubmitting(true);

    try {
      await registerUser(trimmedEmail, password, trimmedDisplayName);
      setIsSubmitting(false);
      setPassword('');
      setRegisteredEmail(trimmedEmail);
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

        if (error.code === 'Identity.InvalidDisplayName') {
          setDisplayNameError(mapAuthError(error));
          displayNameRef.current?.focus();
          return;
        }

        if (error.code === 'Identity.WeakPassword') {
          setPasswordError(mapAuthError(error));
          passwordRef.current?.focus();
          return;
        }

        if (error.code === 'Identity.DuplicateEmail') {
          setIsDuplicateEmail(true);
          setFormError('This email has an account.');
          return;
        }
      }

      setFormError(mapAuthError(error));
    }
  };

  if (registeredEmail) {
    return (
      <AuthLayout
        panelTitle="Check your email"
        panelText="Confirm your email address so we know it belongs to you, then log in to start."
      >
        <div className="auth-form__header">
          <h1 ref={checkEmailHeadingRef} tabIndex={-1} className="auth-form__title">
            Check your email
          </h1>
          <p className="auth-form__subtitle">
            We sent a confirmation link to your email address.
          </p>
        </div>

        <Alert tone="info" className="auth-form__alert">
          Open the link in that email to confirm your account before logging in.
        </Alert>

        <div className="auth-state-actions">
          <LinkButton
            to="/login"
            state={{ email: registeredEmail, returnTo }}
            variant="primary"
            fullWidth
          >
            Go to log in
          </LinkButton>
          <LinkButton
            to="/resend-confirmation"
            state={{ email: registeredEmail }}
            variant="outline"
            fullWidth
          >
            Resend confirmation email
          </LinkButton>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      panelTitle="Start your learning path"
      panelText="Create your SkillSync account in under a minute. Courses, payment in parts, and tutor onboarding are launching in stages."
    >
      <div className="auth-form__header">
        <h1 className="auth-form__title">Create your account</h1>
        <p className="auth-form__subtitle">
          Use an email address you check regularly.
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
          {isDuplicateEmail && (
            <>
              {' '}
              <Link to="/login" state={{ email: email.trim(), returnTo }}>
                Log in
              </Link>
            </>
          )}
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
          ref={displayNameRef}
          label="Display name"
          type="text"
          name="displayName"
          autoComplete="name"
          hint="This is how your name appears on your courses. 1–100 characters."
          value={displayName}
          onChange={(e) => {
            setDisplayName(e.target.value);
            if (displayNameError) setDisplayNameError(null);
          }}
          error={displayNameError}
          disabled={isSubmitting}
          required
        />

        <div>
          <TextField
            ref={passwordRef}
            label="Password"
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
                  fill="currentColor"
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
          Create account
        </Button>

        {isSubmitting && (
          <p className="auth-form__status-note" role="status" aria-live="polite">
            Creating your account…
          </p>
        )}

        {!isOnline && (
          <p className="auth-form__status-note">
            You are offline. Reconnect to create an account.
          </p>
        )}
      </form>

      <p className="auth-form__legal">
        By creating an account, you agree to our Terms and Privacy rules.
      </p>

      <div className="auth-form__switch">
        Already have an account?{' '}
        <Link to="/login" state={{ returnTo }}>
          Log in
        </Link>
      </div>
    </AuthLayout>
  );
}
