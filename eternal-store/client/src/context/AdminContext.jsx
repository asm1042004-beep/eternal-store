import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { adminApi, setUnauthorizedHandler } from '../api/client';

const AdminContext = createContext(null);

export function AdminProvider({ children }) {
  const [status, setStatus] = useState('loading'); // loading | in | out
  const [admin, setAdmin] = useState(null);

  useEffect(() => {
    const ac = new AbortController();
    adminApi.me(ac.signal)
      .then((d) => { setAdmin(d.admin); setStatus('in'); })
      .catch((e) => { if (e.name !== 'AbortError') setStatus('out'); });
    // Any admin request answered with 401 (expired session) sends the user back to the login page.
    setUnauthorizedHandler(() => { setAdmin(null); setStatus('out'); });
    return () => { ac.abort(); setUnauthorizedHandler(null); };
  }, []);

  const login = useCallback(async (email, password) => {
    const d = await adminApi.login(email, password);
    setAdmin(d.admin);
    setStatus('in');
  }, []);
  const logout = useCallback(async () => {
    try { await adminApi.logout(); } catch { /* cookie is cleared server-side; drop local state regardless */ }
    setAdmin(null);
    setStatus('out');
  }, []);

  const value = useMemo(() => ({ status, admin, login, logout }), [status, admin, login, logout]);
  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

export const useAdmin = () => useContext(AdminContext);
