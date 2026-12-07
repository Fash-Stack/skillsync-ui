import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiRequest, refreshSessionSingleFlight, setOnSessionExpired } from '../apiClient';
import { clearStoredTokens, getStoredTokens, setStoredTokens } from '../../auth/tokenStorage';

describe('apiClient single-flight refresh', () => {
  beforeEach(() => {
    clearStoredTokens();
    setOnSessionExpired(null);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    clearStoredTokens();
    setOnSessionExpired(null);
  });

  it('runs only one refresh request for concurrent 401 responses and retries callers', async () => {
    setStoredTokens({ accessToken: 'old-access', refreshToken: 'old-refresh' });

    let refreshCount = 0;
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url === '/auth/refresh') {
        refreshCount += 1;
        return new Response(
          JSON.stringify({ accessToken: 'new-access', refreshToken: 'new-refresh' }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      const authHeader = (init?.headers as Record<string, string> | undefined)?.Authorization;
      if (authHeader === 'Bearer old-access') {
        return new Response(null, { status: 401 });
      }
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    vi.stubGlobal('fetch', fetchMock);

    const [res1, res2] = await Promise.all([
      apiRequest<{ ok: boolean }>('/courses/me', { auth: true }),
      apiRequest<{ ok: boolean }>('/courses/other', { auth: true }),
    ]);

    expect(res1).toEqual({ ok: true });
    expect(res2).toEqual({ ok: true });
    expect(refreshCount).toBe(1);
    expect(getStoredTokens()).toEqual({
      accessToken: 'new-access',
      refreshToken: 'new-refresh',
    });
  });

  it('signs user out on 401 from refresh, but keeps tokens on network failure', async () => {
    setStoredTokens({ accessToken: 'old-access', refreshToken: 'old-refresh' });
    const expiredSpy = vi.fn();
    setOnSessionExpired(expiredSpy);

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('Failed to fetch');
      })
    );

    await expect(refreshSessionSingleFlight()).rejects.toThrow();
    expect(expiredSpy).not.toHaveBeenCalled();
    expect(getStoredTokens()).not.toBeNull();

    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            title: 'Identity.InvalidRefreshToken',
            detail: 'Expired',
          }),
          { status: 401, headers: { 'Content-Type': 'application/json' } }
        )
      )
    );

    await expect(refreshSessionSingleFlight()).rejects.toThrow();
    expect(expiredSpy).toHaveBeenCalledTimes(1);
    expect(getStoredTokens()).toBeNull();
  });

  it('uses updated tokens from another tab after acquiring navigator.locks', async () => {
    setStoredTokens({ accessToken: 'tab1-access', refreshToken: 'tab1-refresh' });

    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('navigator', {
      ...navigator,
      locks: {
        request: async (_name: string, callback: () => Promise<unknown>) => {
          // Simulate another tab updating localStorage while this tab waited for the lock
          setStoredTokens({ accessToken: 'tab2-access', refreshToken: 'tab2-refresh' });
          return callback();
        },
      },
    });

    const result = await refreshSessionSingleFlight();
    expect(result).toEqual({ accessToken: 'tab2-access', refreshToken: 'tab2-refresh' });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
