import { useCallback, useEffect, useState } from 'react';
import { readStore, writeStore } from './storage.js';

export function useOnline() {
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine));
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  return online;
}

const isStandalone = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;

const isIOS = () =>
  /iphone|ipad|ipod/i.test(window.navigator.userAgent) ||
  (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);

/**
 * Install experience. Chrome and Android give an install event; iOS Safari does not, so iOS gets
 * written steps instead. The prompt appears after a short delay and remembers a dismissal.
 */
export function useInstall(delayMs = 20000) {
  const [deferred, setDeferred] = useState(null);
  const [installed, setInstalled] = useState(() => isStandalone());
  const [ready, setReady] = useState(false);
  const [dismissedAt, setDismissedAt] = useState(() => readStore('pulse.installDismissed', 0));
  const [mountedAt] = useState(() => Date.now());

  useEffect(() => {
    const onPrompt = (e) => {
      e.preventDefault();
      setDeferred(e);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferred(null);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    const t = setTimeout(() => setReady(true), delayMs);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
      clearTimeout(t);
    };
  }, [delayMs]);

  const ios = typeof window !== 'undefined' && isIOS();
  const recentlyDismissed = mountedAt - dismissedAt < 14 * 86400000;
  const canInstall = !installed && (Boolean(deferred) || ios);

  const install = useCallback(async () => {
    if (!deferred) return false;
    deferred.prompt();
    const { outcome } = await deferred.userChoice;
    setDeferred(null);
    return outcome === 'accepted';
  }, [deferred]);

  const dismiss = useCallback(() => {
    const now = Date.now();
    writeStore('pulse.installDismissed', now);
    setDismissedAt(now);
  }, []);

  return { canInstall, installed, ios, install, dismiss, show: canInstall && ready && !recentlyDismissed };
}
