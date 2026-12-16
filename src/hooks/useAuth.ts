import { useEffect, useState } from 'react';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
} from 'firebase/auth';
import { apiFetch, getAuthToken } from '../lib/api';
import { auth, googleProvider, isFirebaseConfigured } from '../lib/firebase';
import { getBackendApiUrl } from '../lib/ws';

export interface UserProfile {
  id: string;
  firebase_uid?: string;
  email: string;
  full_name?: string;
  avatar_url?: string;
  google_calendar_connected?: boolean;
}

function isTokenExpired(token: string | null): boolean {
  if (!token) return true;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return false;
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
    if (typeof payload.exp === 'number') {
      return Date.now() >= payload.exp * 1000;
    }
    return false;
  } catch {
    return false;
  }
}

function clearStoredAuth() {
  sessionStorage.removeItem('notetaker_user');
  sessionStorage.removeItem('notetaker_auth_token');
  sessionStorage.removeItem('notetaker_remember_me');
  localStorage.removeItem('notetaker_user');
  localStorage.removeItem('notetaker_auth_token');
  localStorage.removeItem('notetaker_remember_me');
}

function saveStoredAuth(profile: UserProfile, token: string, rememberMe: boolean) {
  sessionStorage.setItem('notetaker_auth_token', token);
  sessionStorage.setItem('notetaker_user', JSON.stringify(profile));
  if (rememberMe) {
    localStorage.setItem('notetaker_auth_token', token);
    localStorage.setItem('notetaker_user', JSON.stringify(profile));
    localStorage.setItem('notetaker_remember_me', 'true');
  } else {
    localStorage.removeItem('notetaker_auth_token');
    localStorage.removeItem('notetaker_user');
    localStorage.removeItem('notetaker_remember_me');
  }
}

export function useAuth() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 1. Check URL parameters from backend Google OAuth redirect
    const urlParams = new URLSearchParams(window.location.search);
    const urlToken = urlParams.get('token');
    const urlUserId = urlParams.get('user_id');
    const urlEmail = urlParams.get('email');

    if (urlToken && urlUserId && urlEmail) {
      const profile: UserProfile = {
        id: urlUserId,
        email: urlEmail,
        full_name: urlEmail.split('@')[0],
        google_calendar_connected: true,
      };
      const shouldRemember =
        sessionStorage.getItem('notetaker_remember_me') === 'true' ||
        localStorage.getItem('notetaker_remember_me') === 'true';
      saveStoredAuth(profile, urlToken, shouldRemember);
      setUser(profile);
      setLoading(false);
      window.history.replaceState({}, document.title, window.location.pathname);
      return;
    }

    // 2. Listen to Firebase Auth state if configured
    if (isFirebaseConfigured && auth) {
      const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
        if (fbUser) {
          const fallbackProfile: UserProfile = {
            id: fbUser.uid,
            firebase_uid: fbUser.uid,
            email: fbUser.email || '',
            full_name: fbUser.displayName || fbUser.email?.split('@')[0],
            avatar_url: fbUser.photoURL || undefined,
          };

          try {
            const idToken = await fbUser.getIdToken();
            const shouldRemember =
              sessionStorage.getItem('notetaker_remember_me') === 'true' ||
              localStorage.getItem('notetaker_remember_me') === 'true';
            saveStoredAuth(fallbackProfile, idToken, shouldRemember);

            const data = await apiFetch<{ user: UserProfile; google_calendar_connected?: boolean }>(
              '/api/auth/session',
              { method: 'POST' }
            );
            const syncedProfile: UserProfile = {
              ...data.user,
              google_calendar_connected: Boolean(data.google_calendar_connected),
            };
            saveStoredAuth(syncedProfile, idToken, shouldRemember);
            setUser(syncedProfile);
          } catch (err) {
            console.warn('Backend /api/auth/session sync fallback:', err);
            setUser(fallbackProfile);
          }
          setLoading(false);
          return;
        }

        // No Firebase user; check stored backend JWT session (if Google OAuth login was used)
        const storedUser = sessionStorage.getItem('notetaker_user') || localStorage.getItem('notetaker_user');
        const storedToken =
          sessionStorage.getItem('notetaker_auth_token') || localStorage.getItem('notetaker_auth_token');
        if (storedUser && storedToken && !isTokenExpired(storedToken)) {
          try {
            setUser(JSON.parse(storedUser));
          } catch {
            clearStoredAuth();
            setUser(null);
          }
        } else {
          setUser(null);
        }
        setLoading(false);
      });

      return () => unsubscribe();
    }

    // 3. Fallback when Firebase env vars are not configured yet: check stored session JWT
    const sessionUser = sessionStorage.getItem('notetaker_user');
    const sessionToken = sessionStorage.getItem('notetaker_auth_token');
    const remembered = localStorage.getItem('notetaker_remember_me') === 'true';
    const storedUser = sessionUser || (remembered ? localStorage.getItem('notetaker_user') : null);
    const storedToken = sessionToken || (remembered ? localStorage.getItem('notetaker_auth_token') : null);

    if (storedUser && storedToken && !isTokenExpired(storedToken)) {
      try {
        setUser(JSON.parse(storedUser));
      } catch {
        clearStoredAuth();
      }
    } else if (storedUser || storedToken) {
      clearStoredAuth();
    }
    setLoading(false);
  }, []);

  const applyPersistence = async (rememberMe: boolean) => {
    sessionStorage.setItem('notetaker_remember_me', rememberMe ? 'true' : 'false');
    if (rememberMe) {
      localStorage.setItem('notetaker_remember_me', 'true');
    } else {
      localStorage.removeItem('notetaker_remember_me');
    }
    if (auth) {
      await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);
    }
  };

  const signInWithGoogle = async (rememberMe = false) => {
    await applyPersistence(rememberMe);
    if (isFirebaseConfigured && auth) {
      const cred = await signInWithPopup(auth, googleProvider);
      const idToken = await cred.user.getIdToken();
      const profile: UserProfile = {
        id: cred.user.uid,
        firebase_uid: cred.user.uid,
        email: cred.user.email || '',
        full_name: cred.user.displayName || cred.user.email?.split('@')[0],
        avatar_url: cred.user.photoURL || undefined,
      };
      saveStoredAuth(profile, idToken, rememberMe);
      return;
    }

    // Fallback to backend Google OAuth if Firebase config isn't provided
    window.location.href = `${getBackendApiUrl()}/auth/google/login`;
  };

  const signInWithEmail = async (email: string, password: string, rememberMe = false) => {
    if (!isFirebaseConfigured || !auth) {
      throw new Error('Firebase Auth is not configured. Set VITE_FIREBASE_* variables in frontend .env.');
    }
    await applyPersistence(rememberMe);
    await signInWithEmailAndPassword(auth, email.trim(), password);
  };

  const signUpWithEmail = async (email: string, password: string, fullName?: string, rememberMe = false) => {
    if (!isFirebaseConfigured || !auth) {
      throw new Error('Firebase Auth is not configured. Set VITE_FIREBASE_* variables in frontend .env.');
    }
    await applyPersistence(rememberMe);
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    if (fullName?.trim()) {
      await updateProfile(cred.user, { displayName: fullName.trim() });
    }
  };

  const resetPassword = async (email: string) => {
    if (!isFirebaseConfigured || !auth) {
      throw new Error('Firebase Auth is not configured.');
    }
    await sendPasswordResetEmail(auth, email.trim());
  };

  const connectGoogleCalendar = async () => {
    const token = await getAuthToken();
    const backendUrl = getBackendApiUrl();
    const url = token
      ? `${backendUrl}/auth/google/login?token=${encodeURIComponent(token)}`
      : `${backendUrl}/auth/google/login`;
    window.location.href = url;
  };

  const signOut = async () => {
    if (auth) {
      await firebaseSignOut(auth);
    }
    clearStoredAuth();
    setUser(null);
    window.location.href = '/';
  };

  return {
    user,
    loading,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    resetPassword,
    connectGoogleCalendar,
    signOut,
  };
}
