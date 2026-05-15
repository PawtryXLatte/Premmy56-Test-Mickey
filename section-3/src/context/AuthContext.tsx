'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { SessionUser } from '@/lib/types';

const SESSION_KEY = 'session_user';

interface AuthContextValue {
  user: SessionUser | null;
  isHydrated: boolean;
  setUser: (user: SessionUser | null) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<SessionUser | null>(null);
  const [isHydrated, setHydrated] = useState(false);

  // โหลด session ตอน mount เท่านั้น (Next.js hydration safety)
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SESSION_KEY);
      if (raw) setUserState(JSON.parse(raw) as SessionUser);
    } catch {
      // ignore corrupted session
    }
    setHydrated(true);
  }, []);

  const setUser = useCallback((next: SessionUser | null) => {
    setUserState(next);
    if (typeof window === 'undefined') return;
    if (next) window.localStorage.setItem(SESSION_KEY, JSON.stringify(next));
    else window.localStorage.removeItem(SESSION_KEY);
  }, []);

  const logout = useCallback(() => setUser(null), [setUser]);

  return (
    <AuthContext.Provider value={{ user, isHydrated, setUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
