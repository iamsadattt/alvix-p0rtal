import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, post, setSessionExpiredListener } from '../lib/api';
import { clearTokens, defaultApiUrl, getApiUrl, getTokens, saveApiUrl, saveTokens } from '../lib/storage';
import type { AuthUser, TokenPair } from '../lib/types';

interface AuthContextValue {
  ready: boolean;
  user: AuthUser | null;
  apiUrl: string;
  updateApiUrl: (url: string) => Promise<string>;
  loginAdmin: (email: string, password: string) => Promise<AuthUser>;
  loginApplicant: (passportNumber: string, password: string) => Promise<AuthUser>;
  logout: () => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [apiUrl, setApiUrl] = useState<string>(defaultApiUrl());

  useEffect(() => {
    setSessionExpiredListener(() => setUser(null));
    return () => setSessionExpiredListener(null);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      const url = await getApiUrl();
      if (active) setApiUrl(url);

      const { accessToken, refreshToken } = await getTokens();
      if (!accessToken && !refreshToken) {
        if (active) setReady(true);
        return;
      }

      try {
        const me = await api<AuthUser>('/auth/me');
        if (active) setUser(me);
      } catch {
        // Network error keeps stored tokens; explicit 401 clears them via refresh listener.
      } finally {
        if (active) setReady(true);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const updateApiUrl = useCallback(async (nextUrl: string) => {
    const saved = await saveApiUrl(nextUrl);
    setApiUrl(saved);
    return saved;
  }, []);

  const loginAdmin = useCallback(async (email: string, password: string) => {
    const pair = await post<TokenPair>(
      '/auth/mobile/admin/login',
      { email: email.trim().toLowerCase(), password },
      { skipAuth: true },
    );
    await saveTokens(pair.accessToken, pair.refreshToken);
    setUser(pair.user);
    return pair.user;
  }, []);

  const loginApplicant = useCallback(async (passportNumber: string, password: string) => {
    const pair = await post<TokenPair>(
      '/auth/mobile/applicant/login',
      { passportNumber: passportNumber.trim().toUpperCase(), password },
      { skipAuth: true },
    );
    await saveTokens(pair.accessToken, pair.refreshToken);
    setUser(pair.user);
    return pair.user;
  }, []);

  const logout = useCallback(async () => {
    const { refreshToken } = await getTokens();
    if (refreshToken) {
      try {
        await post('/auth/mobile/logout', { refreshToken }, { skipAuth: true });
      } catch {
        // Best-effort revocation; always clear local tokens.
      }
    }
    await clearTokens();
    setUser(null);
  }, []);

  const changePassword = useCallback(async (currentPassword: string, newPassword: string) => {
    await post('/auth/change-password', { currentPassword, newPassword });
    // Backend revokes all refresh tokens on password change, so sign out cleanly to re-auth.
    await clearTokens();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{ ready, user, apiUrl, updateApiUrl, loginAdmin, loginApplicant, logout, changePassword }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
