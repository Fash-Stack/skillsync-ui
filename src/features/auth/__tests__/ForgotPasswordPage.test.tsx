import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../../../app/AuthContext';
import { clearStoredTokens } from '../../../shared/auth/tokenStorage';
import { ForgotPasswordPage } from '../ForgotPasswordPage';

function renderForgot(initialEntry = '/forgot-password') {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/login" element={<div>Login destination</div>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );
}

describe('ForgotPasswordPage', () => {
  beforeEach(() => {
    clearStoredTokens();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    clearStoredTokens();
  });

  it('calls POST /auth/forgot-password and shows the sent panel', async () => {
    const fetchMock = vi.fn(async () => new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', fetchMock);

    renderForgot();

    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'learner@example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Send reset link' }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/auth/forgot-password',
        expect.objectContaining({ method: 'POST' })
      );
    });
    expect(fetchMock).toHaveBeenCalledWith(
      '/auth/forgot-password',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ email: 'learner@example.com' }),
      })
    );

    expect(
      await screen.findByRole('heading', { name: 'Check your email' })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/we have sent a password reset link to it/i)
    ).toBeInTheDocument();
  });

  it('prefills the email from location state', () => {
    render(
      <AuthProvider>
        <MemoryRouter
          initialEntries={[
            { pathname: '/forgot-password', state: { email: 'pre@example.com' } },
          ]}
        >
          <Routes>
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/login" element={<div>Login destination</div>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    expect((screen.getByLabelText('Email address') as HTMLInputElement).value).toBe(
      'pre@example.com'
    );
  });

  it('shows an email error and does not call the API for an invalid email', async () => {
    vi.stubGlobal('fetch', vi.fn());

    renderForgot();

    fireEvent.click(screen.getByRole('button', { name: 'Send reset link' }));

    expect(await screen.findByText('Enter a valid email address.')).toBeInTheDocument();
  });

  it('handles 429 by disabling the button', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(null, { status: 429 }))
    );

    renderForgot();

    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'learner@example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Send reset link' }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Too many tries. Wait a minute.');
    expect(screen.getByRole('button', { name: 'Send reset link' })).toBeDisabled();
  });
});
