import {
  clearStoredTokens,
  getStoredTokens,
  setStoredTokens,
  type AuthTokens,
} from '../auth/tokenStorage';

export interface ProblemDetails {
  status?: number;
  title?: string;
  detail?: string;
}

export type ApiErrorKind = 'http' | 'network' | 'timeout';

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status: number | null;
  readonly code: string | null;
  readonly detail: string | null;

  constructor(params: {
    kind: ApiErrorKind;
    status: number | null;
    code: string | null;
    detail: string | null;
    message: string;
  }) {
    super(params.message);
    this.name = 'ApiError';
    this.kind = params.kind;
    this.status = params.status;
    this.code = params.code;
    this.detail = params.detail;
  }
}

const REQUEST_TIMEOUT_MS = 15_000;
const REFRESH_LOCK_NAME = 'skillsync-token-refresh';

function resolveApiUrl(path: string): string {
  const baseUrl = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/+$/, '') ?? '';
  if (!baseUrl || /^https?:\/\//i.test(path)) {
    return path;
  }
  return `${baseUrl}${path.startsWith('/') ? path : `/${path}`}`;
}

let inFlightRefresh: Promise<AuthTokens> | null = null;
let onSessionExpiredHandler: (() => void) | null = null;

export function setOnSessionExpired(handler: (() => void) | null): void {
  onSessionExpiredHandler = handler;
}

async function fetchWithTimeout(input: string, init: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    return await fetch(input, {
      ...init,
      signal: controller.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new ApiError({
        kind: 'timeout',
        status: null,
        code: 'Network.Timeout',
        detail: 'The request took too long.',
        message: 'Request timed out',
      });
    }
    throw new ApiError({
      kind: 'network',
      status: null,
      code: 'Network.Offline',
      detail: 'Could not reach the server.',
      message: 'Network error',
    });
  } finally {
    window.clearTimeout(timeoutId);
  }
}

async function parseErrorResponse(response: Response): Promise<ApiError> {
  let title: string | null = null;
  let detail: string | null = null;

  try {
    const text = await response.text();
    if (text) {
      const parsed = JSON.parse(text) as ProblemDetails;
      title = typeof parsed.title === 'string' ? parsed.title : null;
      detail = typeof parsed.detail === 'string' ? parsed.detail : null;
    }
  } catch {
    // 429 or non-JSON responses may have empty bodies
  }

  return new ApiError({
    kind: 'http',
    status: response.status,
    code: title,
    detail,
    message: detail || title || `HTTP ${response.status}`,
  });
}

async function runWithCrossTabLock<T>(fn: () => Promise<T>): Promise<T> {
  if (typeof navigator !== 'undefined' && navigator.locks?.request) {
    return navigator.locks.request(REFRESH_LOCK_NAME, fn);
  }
  return fn();
}

export async function refreshSessionSingleFlight(): Promise<AuthTokens> {
  if (inFlightRefresh) {
    return inFlightRefresh;
  }

  inFlightRefresh = (async () => {
    const tokensBeforeLock = getStoredTokens();
    if (!tokensBeforeLock?.refreshToken) {
      clearStoredTokens();
      onSessionExpiredHandler?.();
      throw new ApiError({
        kind: 'http',
        status: 401,
        code: 'Identity.InvalidRefreshToken',
        detail: 'No refresh token available.',
        message: 'Session expired',
      });
    }

    return runWithCrossTabLock(async () => {
      // Read the newest stored tokens after acquiring the lock in case another tab just refreshed
      const currentTokens = getStoredTokens();
      if (!currentTokens?.refreshToken) {
        clearStoredTokens();
        onSessionExpiredHandler?.();
        throw new ApiError({
          kind: 'http',
          status: 401,
          code: 'Identity.InvalidRefreshToken',
          detail: 'Session ended in another tab.',
          message: 'Session expired',
        });
      }

      if (currentTokens.refreshToken !== tokensBeforeLock.refreshToken) {
        return currentTokens;
      }

      const response = await fetchWithTimeout(resolveApiUrl('/auth/refresh'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: currentTokens.refreshToken }),
      });

      if (!response.ok) {
        const apiError = await parseErrorResponse(response);
        // Sign out only on 401 from refresh, never on network/timeout/5xx
        if (response.status === 401) {
          clearStoredTokens();
          onSessionExpiredHandler?.();
        }
        throw apiError;
      }

      const nextTokens = (await response.json()) as AuthTokens;
      setStoredTokens(nextTokens);
      return nextTokens;
    });
  })();

  try {
    return await inFlightRefresh;
  } finally {
    inFlightRefresh = null;
  }
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  auth?: boolean;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, auth = false } = options;

  const headers: Record<string, string> = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (auth) {
    const tokens = getStoredTokens();
    if (tokens?.accessToken) {
      headers.Authorization = `Bearer ${tokens.accessToken}`;
    }
  }

  const requestUrl = resolveApiUrl(path);

  let response = await fetchWithTimeout(requestUrl, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (response.status === 401 && auth) {
    const refreshed = await refreshSessionSingleFlight();
    response = await fetchWithTimeout(requestUrl, {
      method,
      headers: {
        ...headers,
        Authorization: `Bearer ${refreshed.accessToken}`,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  }

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  if (!text) {
    return undefined as T;
  }

  return JSON.parse(text) as T;
}
