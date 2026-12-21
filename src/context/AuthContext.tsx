import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import type { SessionUser, UserRole } from '../types/models';
import { auth, googleProvider } from '../firebase';
import { dataService, initializeDatabase } from '../services/dataService';
import {
  ensureFirebaseUserProfile,
  fetchPortalDataFromCloud,
} from '../services/firebaseSyncService';

interface AuthContextValue {
  user: SessionUser | null;
  ready: boolean;
  isCloudUser: boolean;
  syncingCloud: boolean;
  login: (
    email: string,
    password: string,
    expectedRole: UserRole
  ) => Promise<{ ok: boolean; error?: string; user?: SessionUser }>;
  signInWithGoogle: (
    requestedRole: UserRole
  ) => Promise<{ ok: boolean; error?: string; user?: SessionUser }>;
  refreshCloudData: () => Promise<void>;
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
  const [isCloudUser, setIsCloudUser] = useState(false);
  const [syncingCloud, setSyncingCloud] = useState(false);

  const syncFromCloud = useCallback(async (sessionUser: SessionUser) => {
    if (!auth.currentUser) return;
    setSyncingCloud(true);
    try {
      const snapshot = await fetchPortalDataFromCloud(sessionUser);
      if (snapshot) {
        dataService.applyCloudSnapshot(snapshot);
      }
    } catch (err) {
      console.error('Cloud sync failed:', err);
    } finally {
      setSyncingCloud(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;

    initializeDatabase()
      .then(() => {
        if (!active) return;

        // Subscribe to Firebase Auth readiness so sessions stay synchronized
        unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
          if (!active) return;
          if (fbUser) {
            setIsCloudUser(true);
            const existing = dataService.getSession();
            if (existing && existing.id === fbUser.uid) {
              setUser(existing);
              await syncFromCloud(existing);
            }
          } else {
            setIsCloudUser(false);
            const localSession = dataService.getSession();
            setUser(localSession);
          }
          if (active) setReady(true);
        });
      })
      .catch((err) => {
        console.error('Database initialization error:', err);
        if (active) setReady(true);
      });

    return () => {
      active = false;
      if (unsubscribe) unsubscribe();
    };
  }, [syncFromCloud]);

  const login = useCallback(async (email: string, password: string, expectedRole: UserRole) => {
    if (auth.currentUser) {
      await signOut(auth).catch(() => {});
    }
    const result = await dataService.login(email, password, expectedRole);
    if (result.user) {
      setIsCloudUser(false);
      setUser(result.user);
      return { ok: true, user: result.user };
    }
    return { ok: false, error: result.error ?? 'Unable to sign in.' };
  }, []);

  const signInWithGoogle = useCallback(
    async (requestedRole: UserRole) => {
      try {
        const cred = await signInWithPopup(auth, googleProvider);
        const profileRes = await ensureFirebaseUserProfile(cred.user, requestedRole);
        if (profileRes.error || !profileRes.user) {
          await signOut(auth).catch(() => {});
          return { ok: false, error: profileRes.error ?? 'Could not complete Google sign-in.' };
        }
        dataService.setFirebaseSession(profileRes.user);
        setIsCloudUser(true);
        setUser(profileRes.user);
        await syncFromCloud(profileRes.user);
        return { ok: true, user: profileRes.user };
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('auth/popup-closed-by-user')) {
          return { ok: false, error: 'Google sign-in popup was closed before completing.' };
        }
        if (msg.includes('auth/unauthorized-domain')) {
          return {
            ok: false,
            error: 'This domain is not yet authorized in Firebase Authentication settings.',
          };
        }
        console.error('Google Sign-In error:', err);
        return { ok: false, error: msg };
      }
    },
    [syncFromCloud]
  );

  const refreshCloudData = useCallback(async () => {
    if (user && auth.currentUser) {
      await syncFromCloud(user);
    }
  }, [user, syncFromCloud]);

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
        setIsCloudUser(false);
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
    setIsCloudUser(false);
    if (auth.currentUser) {
      signOut(auth).catch((err) => console.error('Firebase signOut error:', err));
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        ready,
        isCloudUser,
        syncingCloud,
        login,
        signInWithGoogle,
        refreshCloudData,
        registerStudent,
        registerTeacher,
        logout,
      }}
    >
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
