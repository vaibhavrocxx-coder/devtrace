import { createContext, useContext } from 'react';
import type { UserInfo } from '../../services/api';

export interface AuthContextValue {
  user: UserInfo | null;
  loading: boolean;
  loginUser: (identifier: string, password: string, rememberMe?: boolean) => Promise<UserInfo>;
  registerUser: (userId: string, emailId: string, password: string) => Promise<UserInfo>;
  updateUserProfile: (payload: {
    name: string;
    gituser_name?: string;
    git_token?: string;
  }) => Promise<UserInfo>;
  logoutUser: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

export const USER_STORAGE_KEY = 'devtrace_user';

export function getStoredUser(): UserInfo | null {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setStoredUser(user: UserInfo | null) {
  try {
    if (user) {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(USER_STORAGE_KEY);
    }
  } catch {
    // Ignore storage write errors
  }
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const useAuth = (): AuthContextValue => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
};

// Re-export AuthProvider so backwards-compatible imports still work cleanly
export { AuthProvider } from './AuthProvider';
export type { UserInfo };
