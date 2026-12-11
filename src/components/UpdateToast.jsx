import { useEffect } from 'react';
import { useToast } from '../lib/toast.jsx';

/**
 * Safe update flow. The service worker never takes over silently: when a new version is ready,
 * the person is told and chooses when to refresh, so nobody is stuck on stale content or loses work.
 */
export default function UpdateToast() {
  const toast = useToast();

  useEffect(() => {
    const onNeedRefresh = (e) => {
      toast.push('A new version of Pulse is ready.', {
        action: 'Refresh',
        sticky: true,
        onAction: () => e.detail.update(true),
      });
    };
    const onOfflineReady = () => toast.push('Pulse is ready to work offline.');
    window.addEventListener('pulse:need-refresh', onNeedRefresh);
    window.addEventListener('pulse:offline-ready', onOfflineReady);
    return () => {
      window.removeEventListener('pulse:need-refresh', onNeedRefresh);
      window.removeEventListener('pulse:offline-ready', onOfflineReady);
    };
  }, [toast]);

  return null;
}
