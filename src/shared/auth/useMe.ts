/**
 * Fetches GET /auth/me once and returns the display name and server-authoritative
 * roles. Called from AuthContext after login and on app start when tokens exist.
 *
 * Rules:
 * - Never throws: a failed call (network, 401, 403, 5xx) returns null silently.
 * - Never logs the user out on failure.
 * - The result is display-only: the server enforces roles on every request.
 */
import { getMe, type MeResponse } from './authApi';

export type MeData = MeResponse | null;

export async function fetchMe(): Promise<MeData> {
  try {
    return await getMe();
  } catch {
    return null;
  }
}
