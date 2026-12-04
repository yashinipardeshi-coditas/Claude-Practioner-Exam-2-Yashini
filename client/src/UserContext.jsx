import React, { createContext, useContext, useEffect, useState } from 'react';
import { api } from './api.js';
const Ctx = createContext(null);
export const useUser = () => useContext(Ctx);
const KEY = 'incident-tracker-user';
const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };

export function UserProvider({ children }) {
  const [users, setUsers] = useState([]);
  const [userId, setUserId] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api.users().then((u) => {
      setUsers(u);
      const saved = Number(read());
      setUserId(u.some((x) => x.id === saved) ? saved : null);
    }).catch((e) => setError(e.message));
  }, []);
  const select = (id) => {
    setUserId(id || null);
    try { id ? localStorage.setItem(KEY, id) : localStorage.removeItem(KEY); } catch { /* not persisted */ }
  };
  return <Ctx.Provider value={{ users, userId, select, error }}>{children}</Ctx.Provider>;
}
