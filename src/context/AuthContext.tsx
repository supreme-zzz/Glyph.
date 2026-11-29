import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import {
  ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { auth, googleProvider } from '../firebase';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  isSigningIn: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<User | null>;
  signOut: () => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<User | null> => {
    if (isSigningIn) return auth.currentUser;
    setIsSigningIn(true);
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      return cred.user;
    } catch (err) {
      const raw = err instanceof Error ? err.message : '';
      let msg = 'Could not sign in with Google.';
      if (raw.includes('popup-closed-by-user')) {
        msg = 'Sign-in window was closed before completing.';
      } else if (raw.includes('popup-blocked')) {
        msg =
          'Sign-in popup was blocked by your browser. Allow popups for this site and try again.';
      } else if (raw.includes('unauthorized-domain')) {
        msg =
          'Google Sign-In is not authorized on this domain yet. Open from the main shared app URL.';
      } else if (raw.includes('network-request-failed')) {
        msg = 'Network error during Google Sign-In. Check your connection and try again.';
      } else if (raw) {
        msg = raw;
      }
      setAuthError(msg);
      return null;
    } finally {
      setIsSigningIn(false);
    }
  }, [isSigningIn]);

  const signOut = useCallback(async () => {
    setAuthError(null);
    await firebaseSignOut(auth);
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const value = useMemo(
    () => ({
      user,
      authReady,
      isSigningIn,
      authError,
      signInWithGoogle,
      signOut,
      clearAuthError,
    }),
    [user, authReady, isSigningIn, authError, signInWithGoogle, signOut, clearAuthError]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
