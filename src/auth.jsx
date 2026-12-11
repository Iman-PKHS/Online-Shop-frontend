import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, saveSession, clearSession, getStoredUser, setUnauthorizedHandler } from './api.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const [user, setUser] = useState(getStoredUser());

  const logoutLocal = useCallback(() => {
    clearSession();
    setUser(null);
  }, []);

  // Any 401 anywhere: forget the token and go to login.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      logoutLocal();
      navigate('/login');
    });
  }, [logoutLocal, navigate]);

  const login = async (usernameOrEmail, password) => {
    const auth = await api('/api/auth/login', {
      method: 'POST',
      body: { usernameOrEmail, password },
      auth: false,
    });
    saveSession(auth);
    setUser({ userId: auth.userId, username: auth.username, role: auth.role });
    return auth;
  };

  // Used when an endpoint returns a fresh AuthResponse (confirm-email, change-username).
  const applyAuthResponse = (auth) => {
    if (auth?.token) {
      saveSession(auth);
      setUser({ userId: auth.userId, username: auth.username, role: auth.role });
    }
  };

  const logout = async () => {
    try {
      await api('/api/auth/logout', { method: 'POST' });
    } catch {
      /* ignore: we clear locally anyway */
    }
    logoutLocal();
    navigate('/');
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, applyAuthResponse }}>
      {children}
    </AuthContext.Provider>
  );
}
