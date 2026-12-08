import { render, screen, fireEvent, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../../../app/AuthContext';
import { clearStoredTokens } from '../../../shared/auth/tokenStorage';
import { RegisterPage } from '../RegisterPage';
import { LoginPage } from '../LoginPage';

function renderRegister(initialEntry = '/register') {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/resend-confirmation" element={<div>Resend page</div>} />
          <Route path="/" element={<div>Home destination</div>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );
}

describe('RegisterPage', () => {
  beforeEach(() => {
    clearStoredTokens();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    clearStoredTokens();
  });

  it('shows 5 accessible password rules and toggles password visibility', () => {
    renderRegister();

    expect(screen.getByRole('heading', { name: 'Create your account' })).toBeInTheDocument();
    expect(screen.getByText(/Not met: At least 8 characters/i)).toBeInTheDocument();

    const passwordInput = screen.getByLabelText('Password') as HTMLInputElement;
    expect(passwordInput.type).toBe('password');

    fireEvent.click(screen.getByRole('button', { name: 'Show password' }));
    expect(passwordInput.type).toBe('text');

    fireEvent.change(passwordInput, { target: { value: 'StrongPass1!' } });
    expect(screen.getByText(/Met: At least 8 characters/i)).toBeInTheDocument();
    expect(screen.getByText(/Met: One special character/i)).toBeInTheDocument();
  });

  it('registers and tells the user to check their email', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url === '/auth/register') {
        return new Response(JSON.stringify({ userId: 'u-123' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(null, { status: 404 });
    });
    vi.stubGlobal('fetch', fetchMock);

    renderRegister('/register?returnTo=%2Fcourses%2Fsample');

    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'ada@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'StrongPass1!' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Check your email' })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to log in' })).toHaveAttribute(
      'href',
      '/login'
    );
    expect(
      screen.getByRole('link', { name: 'Resend confirmation email' })
    ).toHaveAttribute('href', '/resend-confirmation');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('shows DuplicateEmail error with a link to Log in', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            title: 'Identity.DuplicateEmail',
            detail: 'An account with this email already exists.',
          }),
          { status: 409, headers: { 'Content-Type': 'application/json' } }
        )
      )
    );

    renderRegister();

    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'taken@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'StrongPass1!' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('This email has an account.');
    expect(within(alert).getByRole('link', { name: 'Log in' })).toBeInTheDocument();
  });

  it('disables button on 429 rate limit', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(null, { status: 429 }))
    );

    renderRegister();

    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'rate@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'StrongPass1!' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Too many tries. Wait one minute.');
    expect(screen.getByRole('button', { name: 'Create account' })).toBeDisabled();
  });
});
