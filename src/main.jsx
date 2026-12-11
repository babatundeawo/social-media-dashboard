import '@fontsource-variable/inter';
import '@fontsource-variable/bricolage-grotesque';
import './styles/tokens.css';
import './styles/base.css';
import './styles/app.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Register the service worker after the app has painted. New versions wait for the person to accept them.
if ('serviceWorker' in navigator) {
  const update = registerSW({
    immediate: false,
    onNeedRefresh() {
      window.dispatchEvent(new CustomEvent('pulse:need-refresh', { detail: { update } }));
    },
    onOfflineReady() {
      window.dispatchEvent(new Event('pulse:offline-ready'));
    },
  });
}
