const ACCESS_TOKEN_KEY = 'skillsync.access_token';
const REFRESH_TOKEN_KEY = 'skillsync.refresh_token';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface DecodedTokenClaims {
  userId: string | null;
  roles: string[];
  expiresAtMs: number | null;
}

export function getStoredTokens(): AuthTokens | null {
  try {
    const accessToken = localStorage.getItem(ACCESS_TOKEN_KEY);
    const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
    if (!accessToken || !refreshToken) {
      return null;
    }
    return { accessToken, refreshToken };
  } catch {
    return null;
  }
}

export function setStoredTokens(tokens: AuthTokens): void {
  localStorage.setItem(ACCESS_TOKEN_KEY, tokens.accessToken);
  localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
}

export function clearStoredTokens(): void {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}

function decodeBase64Url(segment: string): string {
  const base64 = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
  return atob(padded);
}

export function parseAccessToken(accessToken: string | null | undefined): DecodedTokenClaims {
  if (!accessToken) {
    return { userId: null, roles: [], expiresAtMs: null };
  }

  const parts = accessToken.split('.');
  if (parts.length < 2) {
    return { userId: null, roles: [], expiresAtMs: null };
  }

  try {
    const payload = JSON.parse(decodeBase64Url(parts[1])) as Record<string, unknown>;
    const userId = typeof payload.sub === 'string' ? payload.sub : null;

    let roles: string[] = [];
    if (typeof payload.role === 'string') {
      roles = [payload.role];
    } else if (Array.isArray(payload.role)) {
      roles = payload.role.filter((item): item is string => typeof item === 'string');
    }

    const expiresAtMs = typeof payload.exp === 'number' ? payload.exp * 1000 : null;

    return { userId, roles, expiresAtMs };
  } catch {
    return { userId: null, roles: [], expiresAtMs: null };
  }
}
