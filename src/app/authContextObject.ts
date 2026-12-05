import { createContext } from 'react';
import type { AuthTokens } from '../shared/auth/tokenStorage';

export interface AuthContextValue {
  isAuthenticated: boolean;
  userId: string | null;
  roles: string[];
  sessionMessage: string | null;
  clearSessionMessage: () => void;
  setTokens: (tokens: AuthTokens) => void;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);
