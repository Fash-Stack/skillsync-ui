import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../../../app/AuthContext';
import { ConfirmEmailPage } from '../ConfirmEmailPage';

const VALID_USER_ID = '11111111-2222-3333-4444-555555555555';
const SECRET_TOKEN = 'secret-encoded-token-value';

function renderConfirmEmail(initialEntry: string) {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/confirm-email" element={<ConfirmEmailPage />} />
          <Route path="/login" element={<div>Login page</div>} />
          <Route path="/resend-confirmation" element={<div>Resend page</div>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );
}

describe('ConfirmEmailPage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('confirms email with userId and token and never displays token or userId', async () => {
    const fetchMock = vi.fn(async () => new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', fetchMock);

    renderConfirmEmail(
      `/confirm-email?userId=${VALID_USER_ID}&token=${SECRET_TOKEN}`
    );

    expect(
      await screen.findByRole('heading', { name: 'Email confirmed' })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Log in' })).toHaveAttribute(
      'href',
      '/login'
    );

    expect(fetchMock).toHaveBeenCalledWith(
      '/auth/confirm-email',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ userId: VALID_USER_ID, token: SECRET_TOKEN }),
      })
    );

    expect(document.body.textContent).not.toContain(SECRET_TOKEN);
    expect(document.body.textContent).not.toContain(VALID_USER_ID);
    expect(document.title).toBe('Confirm email — SkillSync');
  });

  it('shows invalid link state without calling API when params are missing', () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    renderConfirmEmail('/confirm-email?userId=not-a-guid');

    expect(
      screen.getByRole('heading', { name: 'Confirmation link not valid' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Request a new confirmation email' })
    ).toHaveAttribute('href', '/resend-confirmation');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('handles expired or used link (Identity.InvalidEmailConfirmationLink)', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            title: 'Identity.InvalidEmailConfirmationLink',
            detail: 'The confirmation link is not valid.',
          }),
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        )
      )
    );

    renderConfirmEmail(
      `/confirm-email?userId=${VALID_USER_ID}&token=${SECRET_TOKEN}`
    );

    expect(
      await screen.findByRole('heading', { name: 'Confirmation link not valid' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Request a new confirmation email' })
    ).toHaveAttribute('href', '/resend-confirmation');
  });

  it('handles 429 rate limit by disabling Try again button', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(null, { status: 429 }))
    );

    renderConfirmEmail(
      `/confirm-email?userId=${VALID_USER_ID}&token=${SECRET_TOKEN}`
    );

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Too many tries. Wait one minute');
    expect(screen.getByRole('button', { name: 'Try again' })).toBeDisabled();
  });

  it('allows retrying after a network error without losing the token', async () => {
    let attempt = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        attempt += 1;
        if (attempt === 1) {
          throw new TypeError('Failed to fetch');
        }
        return new Response(null, { status: 204 });
      })
    );

    renderConfirmEmail(
      `/confirm-email?userId=${VALID_USER_ID}&token=${SECRET_TOKEN}`
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not connect. Check your internet connection and try again.'
    );

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(
      await screen.findByRole('heading', { name: 'Email confirmed' })
    ).toBeInTheDocument();
  });
});
