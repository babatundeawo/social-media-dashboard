// Firebase is loaded on demand so the first screen paints before the SDK downloads.
// The web config values are identifiers, not passwords: Firestore security rules protect the data.
// They are injected at build time from GitHub Actions repository secrets (see docs/FIREBASE_SETUP.md).

const env = import.meta.env;

export const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  appId: env.VITE_FIREBASE_APP_ID,
};

export const hasFirebaseConfig = Boolean(
  firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId && firebaseConfig.appId,
);

let cached = null;

export function getFirebase() {
  if (!hasFirebaseConfig) return Promise.resolve(null);
  cached ??= (async () => {
    const [appMod, authMod, fsMod] = await Promise.all([
      import('firebase/app'),
      import('firebase/auth'),
      import('firebase/firestore'),
    ]);
    const app = appMod.initializeApp(firebaseConfig);

    const siteKey = env.VITE_FIREBASE_APPCHECK_SITE_KEY;
    if (siteKey) {
      try {
        const ac = await import('firebase/app-check');
        ac.initializeAppCheck(app, {
          provider: new ac.ReCaptchaV3Provider(siteKey),
          isTokenAutoRefreshEnabled: true,
        });
      } catch {
        // App Check is optional. The app keeps working if it cannot start.
      }
    }

    let db;
    try {
      // Offline cache so saved data is still readable on the train or with no signal.
      db = fsMod.initializeFirestore(app, {
        localCache: fsMod.persistentLocalCache({ tabManager: fsMod.persistentMultipleTabManager() }),
      });
    } catch {
      db = fsMod.getFirestore(app);
    }
    return { app, auth: authMod.getAuth(app), db, a: authMod, f: fsMod };
  })();
  return cached;
}

const AUTH_MESSAGES = {
  'auth/invalid-email': 'That email address does not look right.',
  'auth/missing-email': 'Enter your email address.',
  'auth/user-disabled': 'This account has been disabled.',
  'auth/user-not-found': 'No account uses that email. Check it or create an account.',
  'auth/wrong-password': 'That password is not correct.',
  'auth/invalid-credential': 'The email or password is not correct.',
  'auth/email-already-in-use': 'An account with that email already exists. Try signing in instead.',
  'auth/weak-password': 'Choose a password with at least 8 characters.',
  'auth/too-many-requests': 'Too many attempts. Wait a few minutes and try again.',
  'auth/network-request-failed': 'No connection. Check your internet and try again.',
  'auth/popup-blocked': 'Your browser blocked the Google window. Allow pop-ups for this site and try again.',
  'auth/popup-closed-by-user': 'The Google window was closed before sign-in finished.',
  'auth/cancelled-popup-request': 'The Google window was closed before sign-in finished.',
  'auth/unauthorized-domain':
    'This website address is not authorised in Firebase yet. The site owner must add it under Authentication > Settings > Authorized domains.',
  'auth/invalid-api-key': 'The Firebase API key is not valid. The site owner should re-check the GitHub secrets.',
  'auth/operation-not-allowed': 'This sign-in method is not switched on in Firebase yet.',
  'permission-denied': 'Firestore refused that action. Verify your email address first, then try again.',
  'resource-exhausted': 'The free daily limit has been reached. Try again tomorrow.',
};

export function friendlyError(err) {
  const code = err?.code || '';
  return AUTH_MESSAGES[code] || AUTH_MESSAGES[code.replace('firestore/', '')] || 'Something went wrong. Please try again.';
}
