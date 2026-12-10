import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../../../app/AuthContext';
import { clearStoredTokens, getStoredTokens } from '../../../shared/auth/tokenStorage';
import { LoginPage } from '../LoginPage';

function renderLogin() {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<div>Home destination</div>} />
          <Route path="/dashboard" element={<div>Dashboard destination</div>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );
}

describe('LoginPage', () => {
  beforeEach(() => {
    clearStoredTokens();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    clearStoredTokens();
  });

  it('hides Forgot password link and preserves email on invalid credentials', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            title: 'Identity.InvalidCredentials',
            detail: 'The supplied credentials are invalid',
          }),
          { status: 401, headers: { 'Content-Type': 'application/json' } }
        )
      )
    );

    renderLogin();

    expect(screen.queryByText(/forgot password/i)).not.toBeInTheDocument();

    const emailInput = screen.getByLabelText('Email address') as HTMLInputElement;
    fireEvent.change(emailInput, { target: { value: 'learner@example.com' } });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'WrongPass1!' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Email or password is not correct.');
    expect(emailInput.value).toBe('learner@example.com');
  });

  it('handles AccountLocked and successful login', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            title: 'Identity.AccountLocked',
            detail: 'Locked',
          }),
          { status: 401, headers: { 'Content-Type': 'application/json' } }
        )
      )
    );

    renderLogin();

    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'locked@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'StrongPass1!' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Too many tries. Wait a few minutes before logging in again.'
    );

    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({ accessToken: 'acc-2', refreshToken: 'ref-2' }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
    );

    fireEvent.click(screen.getByRole('button', { name: 'Log in' }));

    await waitFor(() => {
      expect(screen.getByText('Dashboard destination')).toBeInTheDocument();
    });

    expect(getStoredTokens()).toEqual({ accessToken: 'acc-2', refreshToken: 'ref-2' });
  });
});
