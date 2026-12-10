/**
 * Tests the display name greeting on the student dashboard.
 */
import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { StudentDashboard } from '../StudentDashboard';
import { renderWithAuth, resetAuth, signIn, jsonResponse, pagedResult } from './dashboardTestUtils';

afterEach(() => {
  resetAuth();
  vi.restoreAllMocks();
});

describe('StudentDashboard greeting', () => {
  it('shows "Welcome back" with no name when /auth/me has not loaded', async () => {
    signIn([]);
    // /courses returns empty; /auth/me never resolves in this test
    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = typeof input === 'string' ? input : (input as Request).url;
      if (url.includes('/auth/me')) {
        return new Promise(() => {}); // never resolves
      }
      return Promise.resolve(jsonResponse(pagedResult([])));
    });

    renderWithAuth(<StudentDashboard />, ['/dashboard/student']);

    // Generic greeting shown while /me is pending
    expect(
      await screen.findByRole('heading', { name: /welcome back/i })
    ).toBeInTheDocument();
  });

  it('shows personalised greeting once /auth/me resolves with a display name', async () => {
    signIn([]);
    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = typeof input === 'string' ? input : (input as Request).url;
      if (url.includes('/auth/me')) {
        return Promise.resolve(
          jsonResponse({ id: 'u-1', displayName: 'Amaka', roles: ['Student'] })
        );
      }
      return Promise.resolve(jsonResponse(pagedResult([])));
    });

    renderWithAuth(<StudentDashboard />, ['/dashboard/student']);

    expect(
      await screen.findByRole('heading', { name: /welcome back, amaka/i })
    ).toBeInTheDocument();
  });

  it('falls back to "Welcome back" when /auth/me fails', async () => {
    signIn([]);
    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = typeof input === 'string' ? input : (input as Request).url;
      if (url.includes('/auth/me')) {
        return Promise.resolve(jsonResponse({ title: 'Error' }, 500));
      }
      return Promise.resolve(jsonResponse(pagedResult([])));
    });

    renderWithAuth(<StudentDashboard />, ['/dashboard/student']);

    // Should NOT throw or redirect; just show the generic greeting
    expect(
      await screen.findByRole('heading', { name: /welcome back/i })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: /welcome back,/i })
    ).toBeNull();
  });
});
