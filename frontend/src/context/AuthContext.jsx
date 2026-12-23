import { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;

    const restoreSession = async () => {
      try {
        // The refresh cookie is HttpOnly; it is the source of truth for
        // restoring a session after a page reload or a new browser tab.
        const refreshResponse = await api.post('/auth/refresh');
        const token = refreshResponse.data?.data?.accessToken;
        if (!token) throw new Error('Refresh response did not include an access token');

        sessionStorage.setItem('opsflow_access', token);
        const meResponse = await api.get('/auth/me');
        if (active) setUser(meResponse.data.data.user);
      } catch {
        sessionStorage.removeItem('opsflow_access');
        if (active) setUser(null);
      } finally {
        if (active) setReady(true);
      }
    };

    restoreSession();
    return () => {
      active = false;
    };
  }, []);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    sessionStorage.setItem('opsflow_access', data.data.accessToken);
    setUser(data.data.user);
    return data.data.user;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      sessionStorage.removeItem('opsflow_access');
      setUser(null);
    }
  };

  const updateUser = (nextUser) =>
    setUser((current) => ({ ...current, ...nextUser }));

  return (
    <AuthContext.Provider value={{ user, ready, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
