import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as authApi from '../api/auth';
import { fetchMe } from '../api/users';
import { setUnauthorizedHandler, tokenStore } from '../api/client';

const AuthContext = createContext(null);

/** Reads the email (JWT subject) from the token payload; purely for display. */
function emailFromToken(token) {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(payload)).sub || '';
  } catch {
    return '';
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => tokenStore.get());
  const [profile, setProfile] = useState(null); // { name, email }

  const signOut = useCallback(() => {
    tokenStore.clear();
    setToken(null);
    setProfile(null);
  }, []);

  // After a page reload only the token survives, so load the profile (name) from the API.
  useEffect(() => {
    if (!token) return undefined;
    let cancelled = false;
    fetchMe()
      .then((me) => {
        if (!cancelled) setProfile(me);
      })
      .catch(() => {}); // a 401 is handled by the unauthorized handler; other errors just leave the name blank
    return () => {
      cancelled = true;
    };
  }, [token]);

  // Any 401 from the API ends the session.
  useEffect(() => {
    setUnauthorizedHandler(signOut);
    return () => setUnauthorizedHandler(() => {});
  }, [signOut]);

  const completeSignIn = useCallback((data, remember) => {
    tokenStore.set(data.token, remember);
    setProfile({ name: data.name, email: data.email });
    setToken(data.token);
  }, []);

  const login = useCallback(
    async (email, password, remember) => completeSignIn(await authApi.login(email.trim(), password), remember),
    [completeSignIn],
  );

  const register = useCallback(
    async (name, email, password) => completeSignIn(await authApi.register(name.trim(), email.trim(), password), true),
    [completeSignIn],
  );

  const value = useMemo(
    () => ({
      isAuthenticated: Boolean(token),
      email: profile?.email || (token ? emailFromToken(token) : ''),
      name: profile?.name || '',
      login,
      register,
      logout: signOut,
    }),
    [token, profile, login, register, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
