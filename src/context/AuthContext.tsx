import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react';
import type { SessionUser, UserRole } from '../types/models';
import { dataService, initializeDatabase } from '../services/dataService';

interface AuthContextValue {
  user: SessionUser | null;
  ready: boolean;
  login: (
    email: string,
    password: string,
    expectedRole: UserRole
  ) => Promise<{ ok: boolean; error?: string; user?: SessionUser }>;
  registerStudent: (input: {
    name: string;
    email: string;
    password: string;
    department: string;
    yearOfStudy: string;
  }) => Promise<{ ok: boolean; error?: string; user?: SessionUser }>;
  registerTeacher: (input: {
    name: string;
    email: string;
    password: string;
    department: string;
    employeeId: string;
  }) => Promise<{ ok: boolean; error?: string; pending?: boolean }>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    initializeDatabase()
      .then(() => {
        if (!active) return;
        setUser(dataService.getSession());
        setReady(true);
      })
      .catch((err) => {
        console.error('Database initialization error:', err);
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string, expectedRole: UserRole) => {
    const result = await dataService.login(email, password, expectedRole);
    if (result.user) {
      setUser(result.user);
      return { ok: true, user: result.user };
    }
    return { ok: false, error: result.error ?? 'Unable to sign in.' };
  }, []);

  const registerStudent = useCallback(
    async (input: {
      name: string;
      email: string;
      password: string;
      department: string;
      yearOfStudy: string;
    }) => {
      const result = await dataService.registerStudent(input);
      if (result.user) {
        setUser(result.user);
        return { ok: true, user: result.user };
      }
      return { ok: false, error: result.error ?? 'Unable to register account.' };
    },
    []
  );

  const registerTeacher = useCallback(
    async (input: {
      name: string;
      email: string;
      password: string;
      department: string;
      employeeId: string;
    }) => {
      const result = await dataService.registerTeacher(input);
      if (result.pendingUser) {
        return { ok: true, pending: true };
      }
      return { ok: false, error: result.error ?? 'Unable to register teacher account.' };
    },
    []
  );

  const logout = useCallback(() => {
    dataService.logout();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, ready, login, registerStudent, registerTeacher, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return ctx;
}

export function getHomePathForRole(role: UserRole): string {
  if (role === 'admin') return '/admin';
  if (role === 'teacher') return '/teacher';
  return '/home';
}
