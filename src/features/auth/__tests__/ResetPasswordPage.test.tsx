import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ResetPasswordPage } from '../ResetPasswordPage';

function renderReset(initialEntry: string) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/login" element={<div>Login destination</div>} />
      </Routes>
    </MemoryRouter>
  );
}

describe('ResetPasswordPage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows an invalid link state when email or token is missing', () => {
    vi.stubGlobal('fetch', vi.fn());

    renderReset('/reset-password');

    expect(
      screen.getByRole('heading', { name: 'Reset link not valid' })
    ).toBeInTheDocument();
  });

  it('requires all password rules to be met before calling the API', () => {
    vi.stubGlobal('fetch', vi.fn());

    renderReset('/reset-password?email=learner@example.com&token=secret-token');

    fireEvent.click(screen.getByRole('button', { name: 'Reset password' }));

    expect(
      screen.getByText('Your password must meet all five rules below.')
    ).toBeInTheDocument();
  });

  it('calls POST /auth/reset-password with email, token and new password', async () => {
    const fetchMock = vi.fn(async () => new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', fetchMock);

    renderReset('/reset-password?email=learner@example.com&token=secret-token');

    fireEvent.change(screen.getByLabelText('New password'), {
      target: { value: 'StrongPass1!' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Reset password' }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/auth/reset-password',
        expect.objectContaining({ method: 'POST' })
      );
    });
    expect(fetchMock).toHaveBeenCalledWith(
      '/auth/reset-password',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          email: 'learner@example.com',
          token: 'secret-token',
          newPassword: 'StrongPass1!',
        }),
      })
    );

    expect(
      await screen.findByRole('heading', { name: 'Password reset' })
    ).toBeInTheDocument();
  });

  it('shows the invalid link state when the reset token is rejected', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            title: 'Identity.InvalidPasswordResetLink',
            detail: 'The password reset link is not valid.',
          }),
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        )
      )
    );

    renderReset('/reset-password?email=learner@example.com&token=secret-token');

    fireEvent.change(screen.getByLabelText('New password'), {
      target: { value: 'StrongPass1!' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Reset password' }));

    expect(
      await screen.findByRole('heading', { name: 'Reset link not valid' })
    ).toBeInTheDocument();
  });
});
