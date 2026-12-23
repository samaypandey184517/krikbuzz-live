import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api, {
  clearStoredToken,
  extractApiErrorMessage,
  getStoredToken,
  setStoredToken,
  setUnauthorizedHandler,
} from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken());
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(() => Boolean(getStoredToken()));
  const [sessionNotice, setSessionNotice] = useState('');

  const logout = useCallback((notice = '') => {
    clearStoredToken();
    setToken(null);
    setUser(null);
    setSessionNotice(notice);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      logout('Your session expired. Please sign in again.');
    });
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  const refreshUser = useCallback(async () => {
    const activeToken = getStoredToken();
    if (!activeToken) {
      setUser(null);
      setToken(null);
      setAuthLoading(false);
      return null;
    }

    setAuthLoading(true);
    try {
      const res = await api.get('/auth/me');
      const verifiedUser = res.data?.user || res.data?.data?.user || null;
      if (!verifiedUser) {
        throw new Error('User profile missing in /auth/me response.');
      }
      setToken(activeToken);
      setUser(verifiedUser);
      return verifiedUser;
    } catch {
      clearStoredToken();
      setToken(null);
      setUser(null);
      return null;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = useCallback(async ({ email, password }) => {
    try {
      const res = await api.post('/auth/login', {
        email: String(email || '').trim().toLowerCase(),
        password: String(password || ''),
      });
      const nextToken = res.data?.token;
      const nextUser = res.data?.user;
      if (!nextToken || !nextUser) {
        throw new Error('Invalid authentication response from server.');
      }
      setStoredToken(nextToken);
      setToken(nextToken);
      setUser(nextUser);
      setSessionNotice('');
      return { token: nextToken, user: nextUser };
    } catch (error) {
      throw new Error(extractApiErrorMessage(error, 'Unable to sign in. Check your credentials.'));
    }
  }, []);

  const signup = useCallback(async ({ name, email, password }) => {
    try {
      const res = await api.post('/auth/signup', {
        name: String(name || '').trim(),
        email: String(email || '').trim().toLowerCase(),
        password: String(password || ''),
      });
      const nextToken = res.data?.token;
      const nextUser = res.data?.user;
      if (!nextToken || !nextUser) {
        throw new Error('Invalid registration response from server.');
      }
      setStoredToken(nextToken);
      setToken(nextToken);
      setUser(nextUser);
      setSessionNotice('');
      return { token: nextToken, user: nextUser };
    } catch (error) {
      throw new Error(extractApiErrorMessage(error, 'Unable to create account.'));
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      authLoading,
      sessionNotice,
      clearSessionNotice: () => setSessionNotice(''),
      isAuthenticated: Boolean(token && user),
      isAdmin: user?.role === 'admin',
      login,
      signup,
      logout: () => logout(''),
      refreshUser,
    }),
    [user, token, authLoading, sessionNotice, login, signup, logout, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
