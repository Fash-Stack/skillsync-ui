/**
 * Tests for the display name field added to RegisterPage.
 * The original RegisterPage tests cover email/password validation;
 * this file covers displayName-specific behaviour.
 */
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../../../app/AuthContext';
import { clearStoredTokens } from '../../../shared/auth/tokenStorage';
import { RegisterPage } from '../RegisterPage';

function renderRegister() {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/register']}>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/login" element={<div>Log in page</div>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );
}

afterEach(() => {
  clearStoredTokens();
  vi.restoreAllMocks();
});

describe('RegisterPage — display name field', () => {
  it('renders a display name field', () => {
    renderRegister();
    expect(screen.getByLabelText('Display name')).toBeInTheDocument();
  });

  it('shows an error when display name is empty on submit', async () => {
    renderRegister();

    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'user@example.com' },
    });
    // leave display name empty
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'StrongPass1!' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByText('Enter a display name.')).toBeInTheDocument();
  });

  it('shows an error when display name exceeds 100 characters', async () => {
    renderRegister();

    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'user@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Display name'), {
      target: { value: 'A'.repeat(101) },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'StrongPass1!' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(
      await screen.findByText(/100 characters or fewer/i)
    ).toBeInTheDocument();
  });

  it('shows an error when display name contains < or >', async () => {
    renderRegister();

    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'user@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Display name'), {
      target: { value: '<script>' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'StrongPass1!' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(
      await screen.findByText(/cannot contain < or >/i)
    ).toBeInTheDocument();
  });

  it('sends displayName in the register request body', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ userId: 'u-1' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    renderRegister();

    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'user@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Display name'), {
      target: { value: 'Alice Smith' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'StrongPass1!' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    await waitFor(() => {
      // The form heading (h1) confirms registration succeeded
      expect(screen.getByRole('heading', { level: 1, name: /check your email/i })).toBeInTheDocument();
    });

    const [, init] = fetchSpy.mock.calls[0];
    const body = JSON.parse((init as RequestInit).body as string) as Record<string, unknown>;
    expect(body.displayName).toBe('Alice Smith');
    expect(body.email).toBe('user@example.com');
  });

  it('shows the server error for InvalidDisplayName', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({ title: 'Identity.InvalidDisplayName' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      )
    );

    renderRegister();

    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'user@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Display name'), {
      target: { value: 'Alice' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'StrongPass1!' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(
      await screen.findByText(/1–100 characters with no < or > symbols/i)
    ).toBeInTheDocument();
  });
});
