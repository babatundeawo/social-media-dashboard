import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './auth.jsx';
import { friendlyError, getFirebase } from './firebase.js';
import { emptyDataset, isEmpty } from './analytics.js';
import { generateDemo } from './demo.js';
import { readStore, writeStore } from './storage.js';

const DataContext = createContext(null);
export const useData = () => useContext(DataContext);

const COLLECTIONS = ['accounts', 'posts', 'daily', 'goals'];
const LIMITS = { posts: 1000, daily: 2000 };
const GUEST_MSG = 'Create a free account to save your own data.';

export function DataProvider({ children }) {
  const { user } = useAuth();
  const uid = user && !user.guest ? user.uid : null;

  const [remote, setRemote] = useState({ uid: null, accounts: [], posts: [], daily: [], goals: [] });
  const [loaded, setLoaded] = useState({ uid: null, n: 0 });
  const [error, setError] = useState('');
  const [showSample, setShowSampleState] = useState(() => readStore('pulse.showSample', true));

  // Generated once per visit. Stable, labelled as sample data everywhere it is shown.
  const demo = useMemo(() => generateDemo(), []);

  useEffect(() => {
    if (!uid) return undefined;
    let cancelled = false;
    const unsubs = [];
    getFirebase()
      .then((fb) => {
        if (cancelled || !fb) return;
        const { collection, onSnapshot, query, orderBy, limit } = fb.f;
        COLLECTIONS.forEach((name) => {
          const base = collection(fb.db, 'users', uid, name);
          const q = LIMITS[name] ? query(base, orderBy('date', 'desc'), limit(LIMITS[name])) : base;
          let first = true;
          unsubs.push(
            onSnapshot(
              q,
              (snap) => {
                setRemote((prev) => ({
                  ...prev,
                  uid,
                  [name]: snap.docs.map((d) => ({ ...d.data(), id: d.id, createdAt: undefined })),
                }));
                if (first) {
                  first = false;
                  setLoaded((l) => (l.uid === uid ? { uid, n: l.n + 1 } : { uid, n: 1 }));
                }
              },
              (err) => {
                setError(friendlyError(err));
                if (first) {
                  first = false;
                  setLoaded((l) => (l.uid === uid ? { uid, n: l.n + 1 } : { uid, n: 1 }));
                }
              },
            ),
          );
        });
      })
      .catch(() => setError('Could not reach Firebase. Check your connection.'));
    return () => {
      cancelled = true;
      unsubs.forEach((u) => u());
    };
  }, [uid]);

  const loading = Boolean(uid) && !(loaded.uid === uid && loaded.n >= COLLECTIONS.length);
  const mine = remote.uid === uid && uid ? remote : { accounts: [], posts: [], daily: [], goals: [] };
  const mineDataset = useMemo(
    () => ({ accounts: mine.accounts, posts: mine.posts, daily: mine.daily }),
    [mine.accounts, mine.posts, mine.daily],
  );

  const usingSample = !uid || (isEmpty(mineDataset) && showSample && !loading);
  const dataset = usingSample ? demo : uid ? mineDataset : emptyDataset();
  const goals = uid ? mine.goals : [];

  const setShowSample = useCallback((v) => {
    writeStore('pulse.showSample', v);
    setShowSampleState(v);
  }, []);

  /* ---------- writes (signed-in users only) ---------- */

  const requireUser = () => {
    if (!uid) throw new Error(GUEST_MSG);
  };

  const run = async (fn) => {
    requireUser();
    try {
      const fb = await getFirebase();
      return await fn(fb);
    } catch (err) {
      if (err.message === GUEST_MSG) throw err;
      throw new Error(friendlyError(err), { cause: err });
    }
  };

  const addAccount = (data) =>
    run(async (fb) => {
      const { addDoc, collection, serverTimestamp } = fb.f;
      await addDoc(collection(fb.db, 'users', uid, 'accounts'), {
        platform: data.platform,
        username: data.username.trim().replace(/^@/, '').slice(0, 60),
        followers: data.followers,
        following: data.following,
        createdAt: serverTimestamp(),
      });
    });

  const removeDoc = (name, id) =>
    run(async (fb) => {
      const { deleteDoc, doc } = fb.f;
      await deleteDoc(doc(fb.db, 'users', uid, name, id));
    });

  const addGoal = (data) =>
    run(async (fb) => {
      const { addDoc, collection, serverTimestamp } = fb.f;
      await addDoc(collection(fb.db, 'users', uid, 'goals'), {
        metric: data.metric,
        target: data.target,
        deadline: data.deadline || '',
        createdAt: serverTimestamp(),
      });
    });

  const importItems = (kind, items, onProgress) =>
    run(async (fb) => {
      const { doc, writeBatch } = fb.f;
      const col = kind === 'posts' ? 'posts' : 'daily';
      let done = 0;
      for (let i = 0; i < items.length; i += 400) {
        const batch = writeBatch(fb.db);
        for (const item of items.slice(i, i + 400)) {
          const { id, ...rest } = item;
          batch.set(doc(fb.db, 'users', uid, col, id), rest);
        }
        await batch.commit();
        done += Math.min(400, items.length - i);
        onProgress?.(done, items.length);
      }
    });

  const deleteAllData = () =>
    run(async (fb) => {
      const { collection, getDocs, writeBatch } = fb.f;
      for (const name of COLLECTIONS) {
        const snap = await getDocs(collection(fb.db, 'users', uid, name));
        for (let i = 0; i < snap.docs.length; i += 400) {
          const batch = writeBatch(fb.db);
          snap.docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
          await batch.commit();
        }
      }
    });

  const value = {
    dataset,
    goals,
    loading,
    error,
    usingSample,
    canWrite: Boolean(uid),
    emailVerified: user?.emailVerified !== false,
    hasOwnData: !isEmpty(mineDataset),
    showSample,
    setShowSample,
    addAccount,
    removeAccount: (id) => removeDoc('accounts', id),
    removeGoal: (id) => removeDoc('goals', id),
    addGoal,
    importItems,
    deleteAllData,
  };

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}
