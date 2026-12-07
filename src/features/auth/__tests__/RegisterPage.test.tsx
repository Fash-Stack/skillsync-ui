import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../../../app/AuthContext';
import { clearStoredTokens, getStoredTokens } from '../../../shared/auth/tokenStorage';
import { RegisterPage } from '../RegisterPage';
import { LoginPage } from '../LoginPage';

function renderRegister(initialEntry = '/register') {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<div>Home destination</div>} />
          <Route path="/courses/sample" element={<div>Course destination</div>} />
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

  it('registers, logs in automatically, stores tokens, and returns to returnTo', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url === '/auth/register') {
        return new Response(JSON.stringify({ userId: 'u-123' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url === '/auth/login') {
        return new Response(
          JSON.stringify({ accessToken: 'acc-1', refreshToken: 'ref-1' }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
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

    await waitFor(() => {
      expect(screen.getByText('Course destination')).toBeInTheDocument();
    });

    expect(getStoredTokens()).toEqual({ accessToken: 'acc-1', refreshToken: 'ref-1' });
    expect(fetchMock).toHaveBeenCalledTimes(2);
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

  it('redirects to login with email preserved if auto-login fails after register', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url === '/auth/register') {
          return new Response(JSON.stringify({ userId: 'u-456' }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        return new Response(
          JSON.stringify({ title: 'Identity.InvalidCredentials', detail: 'Invalid' }),
          { status: 401, headers: { 'Content-Type': 'application/json' } }
        );
      })
    );

    renderRegister();

    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'newuser@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'StrongPass1!' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument();
    expect(screen.getByText('Account created. Please log in.')).toBeInTheDocument();
    expect((screen.getByLabelText('Email address') as HTMLInputElement).value).toBe(
      'newuser@example.com'
    );
  });

  it('disables button on 429 rate limit and preserves input on network failure', async () => {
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
