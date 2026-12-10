import { createContext } from 'react';
import type { AuthTokens } from '../shared/auth/tokenStorage';

export interface AuthContextValue {
  isAuthenticated: boolean;
  userId: string | null;
  /** Roles from the JWT token claim — used only as a fallback before /auth/me loads. */
  roles: string[];
  /** Display name from /auth/me. Null until the call completes or if it fails. */
  displayName: string | null;
  /** Roles from /auth/me — authoritative for display. Falls back to token roles while loading. */
  meRoles: string[];
  sessionMessage: string | null;
  clearSessionMessage: () => void;
  setTokens: (tokens: AuthTokens) => void;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);
