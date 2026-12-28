import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase.ts';
import { cafeApi } from '../services/api.ts';

interface AuthContextValue {
  firebaseUser: User | null;
  dbUser: { id: number; uid: string; email: string; role: string } | null;
  isAdmin: boolean;
  loading: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [dbUser, setDbUser] = useState<{ id: number; uid: string; email: string; role: string } | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const tokenRef = useRef<string | null>(null);

  const syncWithServer = useCallback(async (user: User | null) => {
    if (!user) {
      tokenRef.current = null;
      setDbUser(null);
      setIsAdmin(false);
      setLoading(false);
      return;
    }

    try {
      const token = await user.getIdToken();
      tokenRef.current = token;
      const profile = await cafeApi.getAuthMe(token);
      setDbUser(profile.user);
      setIsAdmin(profile.isAdmin);
      setAuthError(null);
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Unable to verify account session.');
      setDbUser(null);
      setIsAdmin(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      void syncWithServer(user);
    });
    return () => unsub();
  }, [syncWithServer]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      const credential = await signInWithPopup(auth, googleAuthProvider);
      await syncWithServer(credential.user);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Google sign-in was cancelled.';
      setAuthError(msg);
      throw error;
    }
  }, [syncWithServer]);

  const logout = useCallback(async () => {
    await signOut(auth);
    tokenRef.current = null;
    setFirebaseUser(null);
    setDbUser(null);
    setIsAdmin(false);
  }, []);

  const getIdToken = useCallback(async (): Promise<string | null> => {
    if (!auth.currentUser) return null;
    const token = await auth.currentUser.getIdToken();
    tokenRef.current = token;
    return token;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        dbUser,
        isAdmin,
        loading,
        authError,
        signInWithGoogle,
        logout,
        getIdToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
