import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { setOnSessionExpired } from '../shared/api/apiClient';
import { loginUser, logoutUser } from '../shared/auth/authApi';
import { fetchMe, type MeData } from '../shared/auth/useMe';
import {
  clearStoredTokens,
  getStoredTokens,
  parseAccessToken,
  setStoredTokens,
  type AuthTokens,
} from '../shared/auth/tokenStorage';
import { AuthContext, type AuthContextValue } from './authContextObject';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [tokens, setTokensState] = useState<AuthTokens | null>(() => getStoredTokens());
  const [sessionMessage, setSessionMessage] = useState<string | null>(null);
  const [me, setMe] = useState<MeData>(null);

  // Fetch /auth/me on startup if a session already exists
  useEffect(() => {
    if (getStoredTokens()) {
      void fetchMe().then(setMe);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const syncFromStorage = useCallback(() => {
    setTokensState(getStoredTokens());
  }, []);

  useEffect(() => {
    setOnSessionExpired(() => {
      setTokensState(null);
      setSessionMessage('Please log in again to continue.');
    });

    const handleStorage = (event: StorageEvent) => {
      if (
        event.key === null ||
        event.key === 'skillsync.access_token' ||
        event.key === 'skillsync.refresh_token'
      ) {
        syncFromStorage();
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => {
      setOnSessionExpired(null);
      window.removeEventListener('storage', handleStorage);
    };
  }, [syncFromStorage]);

  const setTokens = useCallback((nextTokens: AuthTokens) => {
    setStoredTokens(nextTokens);
    setTokensState(nextTokens);
    setSessionMessage(null);
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const nextTokens = await loginUser(email, password);
      setTokens(nextTokens);
      // Fetch profile after login; never throws
      void fetchMe().then(setMe);
    },
    [setTokens]
  );

  const logout = useCallback(async () => {
    const current = getStoredTokens();
    try {
      if (current?.refreshToken) {
        await logoutUser(current.refreshToken);
      }
    } catch {
      // Clear local session regardless of network/already-revoked error on logout
    } finally {
      clearStoredTokens();
      setTokensState(null);
      setMe(null);
    }
  }, []);

  const clearSessionMessage = useCallback(() => {
    setSessionMessage(null);
  }, []);

  const claims = useMemo(
    () => parseAccessToken(tokens?.accessToken),
    [tokens?.accessToken]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      isAuthenticated: Boolean(tokens?.accessToken),
      userId: claims.userId,
      roles: claims.roles,
      displayName: me?.displayName ?? null,
      meRoles: me?.roles ?? claims.roles,
      sessionMessage,
      clearSessionMessage,
      setTokens,
      login,
      logout,
    }),
    [tokens, claims, me, sessionMessage, clearSessionMessage, setTokens, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
