import { createContext, useContext, useEffect, useState } from 'react';
import api from './api';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(!localStorage.getItem('qb_token'));

  // On page refresh, ask the server who the token belongs to
  useEffect(() => {
    if (!localStorage.getItem('qb_token')) return;
    api.get('/auth/me')
      .then((res) => setUser(res.data.user))
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  async function enter(path, form) {
    const { data } = await api.post(path, form);
    localStorage.setItem('qb_token', data.token);
    setUser(data.user);
    return data.user;
  }
  const value = {
    user,
    ready,
    setUser,
    login: (form) => enter('/auth/login', form),
    register: (form) => enter('/auth/register', form),
    logout: () => { localStorage.removeItem('qb_token'); setUser(null); },
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
