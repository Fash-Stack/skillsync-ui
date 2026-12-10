import { apiRequest, ApiError } from '../api/apiClient';
import type { AuthTokens } from './tokenStorage';

export interface RegisterResponse {
  userId: string;
}

export interface PasswordRuleCheck {
  id: 'length' | 'upper' | 'lower' | 'digit' | 'special';
  label: string;
  met: boolean;
}

export function evaluatePasswordRules(password: string): PasswordRuleCheck[] {
  return [
    {
      id: 'length',
      label: 'At least 8 characters',
      met: password.length >= 8,
    },
    {
      id: 'upper',
      label: 'One uppercase letter (A–Z)',
      met: /[A-Z]/.test(password),
    },
    {
      id: 'lower',
      label: 'One lowercase letter (a–z)',
      met: /[a-z]/.test(password),
    },
    {
      id: 'digit',
      label: 'One number (0–9)',
      met: /[0-9]/.test(password),
    },
    {
      id: 'special',
      label: 'One special character (such as !, @, #)',
      met: /[^A-Za-z0-9]/.test(password),
    },
  ];
}

export async function registerUser(
  email: string,
  password: string,
  displayName: string
): Promise<RegisterResponse> {
  return apiRequest<RegisterResponse>('/auth/register', {
    method: 'POST',
    body: { email, password, displayName },
  });
}

export interface MeResponse {
  id: string;
  displayName: string;
  roles: string[];
}

export async function getMe(): Promise<MeResponse> {
  return apiRequest<MeResponse>('/auth/me', { auth: true });
}

export async function loginUser(email: string, password: string): Promise<AuthTokens> {
  return apiRequest<AuthTokens>('/auth/login', {
    method: 'POST',
    body: { email, password },
  });
}

export async function logoutUser(refreshToken: string): Promise<void> {
  await apiRequest<void>('/auth/logout', {
    method: 'POST',
    body: { refreshToken },
  });
}

export async function confirmEmail(userId: string, token: string): Promise<void> {
  await apiRequest<void>('/auth/confirm-email', {
    method: 'POST',
    body: { userId, token },
  });
}

export async function resendConfirmation(email: string): Promise<void> {
  await apiRequest<void>('/auth/resend-confirmation', {
    method: 'POST',
    body: { email },
  });
}

export async function forgotPassword(email: string): Promise<void> {
  await apiRequest<void>('/auth/forgot-password', {
    method: 'POST',
    body: { email },
  });
}

export async function resetPassword(
  email: string,
  token: string,
  newPassword: string
): Promise<void> {
  await apiRequest<void>('/auth/reset-password', {
    method: 'POST',
    body: { email, token, newPassword },
  });
}

export function mapAuthError(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return 'Something went wrong on our side. Please try again.';
  }

  if (error.kind === 'network' || error.kind === 'timeout') {
    return 'Could not connect. Check your internet connection and try again.';
  }

  if (error.status === 429) {
    return 'Too many tries. Wait one minute before trying again.';
  }

  if (error.status === 403) {
    return 'You do not have access to do this.';
  }

  switch (error.code) {
    case 'Identity.InvalidEmail':
      return 'Enter a valid email address.';
    case 'Identity.InvalidDisplayName':
      return 'Your display name must be 1–100 characters with no < or > symbols.';
    case 'Identity.WeakPassword':
      return 'Your password must meet all five rules below.';
    case 'Identity.DuplicateEmail':
      return 'This email already has an account.';
    case 'Identity.InvalidCredentials':
      return 'Email or password is not correct.';
    case 'Identity.AccountLocked':
      return 'Too many tries. Wait a few minutes before logging in again.';
    case 'Identity.EmailNotConfirmed':
      return 'Confirm your email address before logging in.';
    case 'Identity.InvalidEmailConfirmationLink':
      return 'This confirmation link is not valid or has already been used.';
    case 'Identity.InvalidPasswordResetLink':
      return 'This password reset link is not valid or has already been used.';
    case 'Identity.PasswordRequired':
      return 'Enter your password.';
    default:
      if (error.status === 401) {
        return 'Please log in again to continue.';
      }
      if (error.status && error.status >= 500) {
        return 'Something went wrong on our side. Please try again.';
      }
      return error.detail || 'Could not complete your request. Please try again.';
  }
}
