import React, { useCallback, useEffect, useState } from 'react';
import {
  authApi,
  getStoredToken,
  setStoredToken,
  type UserInfo,
} from '../../services/api';
import {
  AuthContext,
  getStoredUser,
  setStoredUser,
} from './AuthContext';
import { clearAllUserCaches } from '../../utils/cacheRegistry';

export interface AuthProviderProps {
  children: React.ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<UserInfo | null>(getStoredUser);
  const [loading, setLoading] = useState<boolean>(() => !getStoredToken() && !getStoredUser());

  const refreshUser = useCallback(async () => {
    try {
      const me = await authApi.me();
      setUser(me);
      setStoredUser(me);
    } catch {
      clearAllUserCaches();
      setStoredToken(null);
      setStoredUser(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const loginUser = async (
    identifier: string,
    password: string,
    rememberMe = false
  ): Promise<UserInfo> => {
    const res = await authApi.login({
      identifier,
      password,
      remember_me: rememberMe,
    });
    clearAllUserCaches();
    setStoredToken(res.token);
    setUser(res.user);
    setStoredUser(res.user);
    return res.user;
  };

  const registerUser = async (
    userId: string,
    emailId: string,
    password: string
  ): Promise<UserInfo> => {
    const res = await authApi.register({
      user_id: userId,
      email_id: emailId,
      password,
    });
    clearAllUserCaches();
    setStoredToken(res.token);
    setUser(res.user);
    setStoredUser(res.user);
    return res.user;
  };

  const updateUserProfile = async (payload: {
    name: string;
    gituser_name?: string;
    git_token?: string;
  }): Promise<UserInfo> => {
    const updated = await authApi.updateProfile(payload);
    setUser(updated);
    setStoredUser(updated);
    return updated;
  };

  const logoutUser = async (): Promise<void> => {
    try {
      await authApi.logout();
    } catch {
      // Ignore logout network error and clear client state regardless
    } finally {
      clearAllUserCaches();
      setStoredToken(null);
      setStoredUser(null);
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        loginUser,
        registerUser,
        updateUserProfile,
        logoutUser,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export default AuthProvider;
