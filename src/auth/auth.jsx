import { createContext, useContext, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { hospitals } from '../data/hospitals';

// Static demo accounts. Not secure: replace with a backend before real use.
export const USERS = [
  { username: 'patient', password: 'demo123', role: 'patient', name: 'Book ambulance' },
  { username: 'family', password: 'demo123', role: 'family', name: 'Family member' },
  { username: 'crew', password: 'demo123', role: 'crew', name: 'Dispatch / crew' },
  ...hospitals.map((h) => ({ username: h.id.toLowerCase(), password: 'demo123', role: 'hospital', name: h.name, hospitalId: h.id })),
];
export const HOME = { patient: '/app/book', family: '/app/family', hospital: '/app/hospital', crew: '/app' };

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  // sessionStorage is per tab, so each tab can hold a different role
  const [user, setUser] = useState(() => USERS.find((u) => u.username === sessionStorage.getItem('lg-user')) ?? null);
  const login = (username, password) => {
    const found = USERS.find((u) => u.username === username.trim().toLowerCase() && u.password === password);
    if (found) { sessionStorage.setItem('lg-user', found.username); setUser(found); }
    return found;
  };
  const logout = () => { sessionStorage.removeItem('lg-user'); setUser(null); };
  return <Ctx.Provider value={{ user, login, logout }}>{children}</Ctx.Provider>;
}

export function RequireRole({ roles, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to={HOME[user.role]} replace />;
  return children;
}