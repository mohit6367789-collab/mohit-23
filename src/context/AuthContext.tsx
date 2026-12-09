import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, logOutFirebase, signInWithGoogle } from '../lib/firebase';
import type { UserProfile } from '../types/models';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  adminExists: boolean | null;
  refreshAdminSetupStatus: () => Promise<void>;
  authFetch: (input: string, init?: RequestInit) => Promise<Response>;
  loginWithEmail: (email: string, password: string) => Promise<UserProfile>;
  signupWithEmail: (params: {
    name: string;
    email: string;
    password: string;
    company?: string;
  }) => Promise<UserProfile>;
  claimInitialAdmin: (params: {
    name: string;
    email: string;
    password: string;
  }) => Promise<UserProfile>;
  loginWithGoogle: () => Promise<UserProfile>;
  refreshUser: () => Promise<void>;
  updateLocalUser: (next: UserProfile) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [adminExists, setAdminExists] = useState<boolean | null>(null);
  // Keep custom session tokens strictly in memory (never localStorage/sessionStorage)
  const memoryTokenRef = useRef<string | null>(null);

  const refreshAdminSetupStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/admin-setup-status');
      if (res.ok) {
        const data = (await res.json()) as { adminExists: boolean };
        setAdminExists(data.adminExists);
      }
    } catch {
      // Ignore transient network check errors
    }
  }, []);

  useEffect(() => {
    void refreshAdminSetupStatus();
  }, [refreshAdminSetupStatus]);

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!active) return;
      if (firebaseUser) {
        try {
          const idToken = await firebaseUser.getIdToken();
          const res = await fetch('/api/auth/firebase-sync', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${idToken}`,
              'Content-Type': 'application/json',
            },
          });
          if (res.ok && active) {
            const data = (await res.json()) as { user: UserProfile };
            setUser(data.user);
            void refreshAdminSetupStatus();
          }
        } catch {
          // Keep current state if sync fails
        } finally {
          if (active) setLoading(false);
        }
      } else {
        if (!memoryTokenRef.current && active) {
          setUser(null);
        }
        if (active) setLoading(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [refreshAdminSetupStatus]);

  const getActiveToken = useCallback(async (): Promise<string | null> => {
    if (memoryTokenRef.current) {
      return memoryTokenRef.current;
    }
    if (auth.currentUser) {
      return auth.currentUser.getIdToken();
    }
    return null;
  }, []);

  const authFetch = useCallback(
    async (input: string, init: RequestInit = {}): Promise<Response> => {
      const token = await getActiveToken();
      if (!token) {
        throw new Error('Authentication required. Please sign in.');
      }
      const headers = new Headers(init.headers);
      headers.set('Authorization', `Bearer ${token}`);
      if (typeof init.body === 'string' && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      return fetch(input, { ...init, headers });
    },
    [getActiveToken],
  );

  const loginWithEmail = useCallback(async (email: string, password: string) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = (await res.json()) as { user?: UserProfile; token?: string; error?: string };
    if (!res.ok || !data.user || !data.token) {
      throw new Error(data.error || 'Sign-in failed.');
    }
    memoryTokenRef.current = data.token;
    setUser(data.user);
    return data.user;
  }, []);

  const signupWithEmail = useCallback(
    async (params: { name: string; email: string; password: string; company?: string }) => {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      const data = (await res.json()) as { user?: UserProfile; token?: string; error?: string };
      if (!res.ok || !data.user || !data.token) {
        throw new Error(data.error || 'Account registration failed.');
      }
      memoryTokenRef.current = data.token;
      setUser(data.user);
      void refreshAdminSetupStatus();
      return data.user;
    },
    [refreshAdminSetupStatus],
  );

  const claimInitialAdmin = useCallback(
    async (params: { name: string; email: string; password: string }) => {
      const res = await fetch('/api/auth/claim-admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      const data = (await res.json()) as { user?: UserProfile; token?: string; error?: string };
      if (!res.ok || !data.user || !data.token) {
        throw new Error(data.error || 'Unable to claim workspace administrator account.');
      }
      memoryTokenRef.current = data.token;
      setUser(data.user);
      setAdminExists(true);
      return data.user;
    },
    [],
  );

  const loginWithGoogle = useCallback(async () => {
    const credential = await signInWithGoogle();
    const idToken = await credential.user.getIdToken();
    const res = await fetch('/api/auth/firebase-sync', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${idToken}`,
        'Content-Type': 'application/json',
      },
    });
    const data = (await res.json()) as { user?: UserProfile; error?: string };
    if (!res.ok || !data.user) {
      throw new Error(data.error || 'Google sign-in failed.');
    }
    memoryTokenRef.current = null;
    setUser(data.user);
    void refreshAdminSetupStatus();
    return data.user;
  }, [refreshAdminSetupStatus]);

  const refreshUser = useCallback(async () => {
    const token = await getActiveToken();
    if (!token) return;
    const res = await fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const data = (await res.json()) as { user: UserProfile };
      setUser(data.user);
    }
  }, [getActiveToken]);

  const updateLocalUser = useCallback((next: UserProfile) => {
    setUser(next);
  }, []);

  const logout = useCallback(async () => {
    memoryTokenRef.current = null;
    setUser(null);
    if (auth.currentUser) {
      await logOutFirebase();
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      adminExists,
      refreshAdminSetupStatus,
      authFetch,
      loginWithEmail,
      signupWithEmail,
      claimInitialAdmin,
      loginWithGoogle,
      refreshUser,
      updateLocalUser,
      logout,
    }),
    [
      user,
      loading,
      adminExists,
      refreshAdminSetupStatus,
      authFetch,
      loginWithEmail,
      signupWithEmail,
      claimInitialAdmin,
      loginWithGoogle,
      refreshUser,
      updateLocalUser,
      logout,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
