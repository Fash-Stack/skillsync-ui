import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchMe } from '../useMe';
import { clearStoredTokens, setStoredTokens } from '../tokenStorage';

afterEach(() => {
  clearStoredTokens();
  vi.restoreAllMocks();
});

function storedSession() {
  setStoredTokens({ accessToken: 'acc', refreshToken: 'ref' });
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('fetchMe', () => {
  it('returns id, displayName and roles on success', async () => {
    storedSession();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse({ id: 'u-1', displayName: 'Alice', roles: ['Student'] })
    );

    const result = await fetchMe();
    expect(result).toEqual({ id: 'u-1', displayName: 'Alice', roles: ['Student'] });
  });

  it('returns null on 401 without throwing', async () => {
    storedSession();
    // Simulate two 401s so the refresh path also fails
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse({ title: 'Unauthorized' }, 401)
    );

    const result = await fetchMe();
    expect(result).toBeNull();
  });

  it('returns null on network error without throwing', async () => {
    storedSession();
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));

    const result = await fetchMe();
    expect(result).toBeNull();
  });

  it('returns null on 500 without throwing', async () => {
    storedSession();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse({ title: 'InternalServerError' }, 500)
    );

    const result = await fetchMe();
    expect(result).toBeNull();
  });
});
