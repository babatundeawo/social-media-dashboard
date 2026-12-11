import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { friendlyError, getFirebase, hasFirebaseConfig } from './firebase.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

const GUEST = { uid: 'guest', guest: true, displayName: 'Guest', email: '', emailVerified: true };

function toUser(u) {
  return { uid: u.uid, guest: false, displayName: u.displayName || '', email: u.email || '', emailVerified: u.emailVerified };
}

function readGuest() {
  try {
    return window.sessionStorage.getItem('pulse.guest') === '1';
  } catch {
    return false;
  }
}

export function AuthProvider({ children }) {
  const [fb, setFb] = useState(null);
  const [user, setUser] = useState(() => (readGuest() ? GUEST : null));
  const [ready, setReady] = useState(!hasFirebaseConfig);

  useEffect(() => {
    if (!hasFirebaseConfig) return undefined;
    let unsub = () => {};
    let cancelled = false;
    getFirebase()
      .then((f) => {
        if (cancelled) return;
        setFb(f);
        unsub = f.a.onAuthStateChanged(f.auth, (u) => {
          if (u) {
            try {
              window.sessionStorage.removeItem('pulse.guest');
            } catch {
              // Ignore.
            }
            setUser(toUser(u));
          } else {
            setUser((prev) => (prev?.guest ? prev : null));
          }
          setReady(true);
        });
      })
      .catch(() => setReady(true));
    return () => {
      cancelled = true;
      unsub();
    };
  }, []);

  const need = useCallback(() => {
    if (!fb) throw Object.assign(new Error('not ready'), { code: 'auth/network-request-failed' });
    return fb;
  }, [fb]);

  const wrap = useCallback(async (fn) => {
    try {
      return await fn();
    } catch (err) {
      throw new Error(friendlyError(err), { cause: err });
    }
  }, []);

  const signUp = useCallback(
    ({ name, email, password }) =>
      wrap(async () => {
        const f = need();
        const cred = await f.a.createUserWithEmailAndPassword(f.auth, email.trim(), password);
        if (name.trim()) await f.a.updateProfile(cred.user, { displayName: name.trim().slice(0, 60) });
        await f.a.sendEmailVerification(cred.user);
        setUser(toUser(cred.user));
      }),
    [need, wrap],
  );

  const signIn = useCallback(
    (email, password) =>
      wrap(async () => {
        const f = need();
        await f.a.signInWithEmailAndPassword(f.auth, email.trim(), password);
      }),
    [need, wrap],
  );

  const signInGoogle = useCallback(
    () =>
      wrap(async () => {
        const f = need();
        await f.a.signInWithPopup(f.auth, new f.a.GoogleAuthProvider());
      }),
    [need, wrap],
  );

  const resetPassword = useCallback(
    (email) =>
      wrap(async () => {
        const f = need();
        await f.a.sendPasswordResetEmail(f.auth, email.trim());
      }),
    [need, wrap],
  );

  const resendVerification = useCallback(
    () =>
      wrap(async () => {
        const f = need();
        if (f.auth.currentUser) await f.a.sendEmailVerification(f.auth.currentUser);
      }),
    [need, wrap],
  );

  const refreshUser = useCallback(
    () =>
      wrap(async () => {
        const f = need();
        if (!f.auth.currentUser) return;
        await f.auth.currentUser.reload();
        await f.auth.currentUser.getIdToken(true);
        setUser(toUser(f.auth.currentUser));
      }),
    [need, wrap],
  );

  const updateName = useCallback(
    (name) =>
      wrap(async () => {
        const f = need();
        await f.a.updateProfile(f.auth.currentUser, { displayName: name.trim().slice(0, 60) });
        setUser(toUser(f.auth.currentUser));
      }),
    [need, wrap],
  );

  const enterGuest = useCallback(() => {
    try {
      window.sessionStorage.setItem('pulse.guest', '1');
    } catch {
      // Ignore.
    }
    setUser(GUEST);
  }, []);

  const logout = useCallback(async () => {
    try {
      window.sessionStorage.removeItem('pulse.guest');
    } catch {
      // Ignore.
    }
    if (fb && !user?.guest) await fb.a.signOut(fb.auth);
    setUser(null);
  }, [fb, user]);

  const value = useMemo(
    () => ({
      user,
      ready,
      configured: hasFirebaseConfig,
      firebaseLoaded: Boolean(fb),
      signUp,
      signIn,
      signInGoogle,
      resetPassword,
      resendVerification,
      refreshUser,
      updateName,
      enterGuest,
      logout,
    }),
    [user, ready, fb, signUp, signIn, signInGoogle, resetPassword, resendVerification, refreshUser, updateName, enterGuest, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
