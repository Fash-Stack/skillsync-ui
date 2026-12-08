import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../../../app/AuthContext';
import {
  clearStoredTokens,
  setStoredTokens,
} from '../../../shared/auth/tokenStorage';

function base64Url(value: string): string {
  return btoa(value)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

export function makeAccessToken(roles: string[] = ['Instructor']): string {
  const payload = {
    sub: 'instructor-user',
    role: roles,
    exp: Math.floor(Date.now() / 1000) + 60 * 60,
  };

  return `header.${base64Url(JSON.stringify(payload))}.signature`;
}

export function signIn(roles: string[] = ['Instructor']): string {
  const accessToken = makeAccessToken(roles);
  setStoredTokens({ accessToken, refreshToken: 'refresh-token' });
  return accessToken;
}

export function resetAuth(): void {
  clearStoredTokens();
  localStorage.clear();
}

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export function renderWithAuth(
  ui: ReactElement,
  initialEntries: string[] = ['/']
) {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
    </AuthProvider>
  );
}
