import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// One configured base path. GitHub Actions sets VITE_BASE from the repository name
// (/<repo>/). For a custom domain set the repository variable VITE_BASE to "/".
const DEFAULT_BASE = '/social-media-dashboard/';

// Content Security Policy is applied through a <meta> tag because GitHub Pages cannot
// set HTTP headers. It is added to production builds only (the dev server needs inline
// scripts for hot reload). The Google / reCAPTCHA entries are required by Firebase
// sign-in popups and the optional Firebase App Check provider.
const CSP = [
  "default-src 'self'",
  "script-src 'self' https://apis.google.com https://www.google.com/recaptcha/ https://www.gstatic.com/recaptcha/",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.googleusercontent.com",
  "font-src 'self'",
  "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com https://*.firebaseapp.com https://www.google.com",
  "frame-src https://*.firebaseapp.com https://*.web.app https://accounts.google.com https://apis.google.com https://www.google.com/recaptcha/ https://recaptcha.google.com",
  "manifest-src 'self'",
  "worker-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

function securityMeta() {
  return {
    name: 'pulse-security-meta',
    transformIndexHtml(html, ctx) {
      const isBuild = Boolean(ctx.bundle);
      const tag = isBuild
        ? `<meta http-equiv="Content-Security-Policy" content="${CSP}" />`
        : '';
      return html.replace('<!--CSP-->', tag);
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const base = (env.VITE_BASE || process.env.VITE_BASE || DEFAULT_BASE).replace(/\/?$/, '/');

  return {
    base,
    plugins: [
      react(),
      securityMeta(),
      VitePWA({
        registerType: 'prompt',
        injectRegister: false,
        includeAssets: ['favicon.svg', 'favicon.ico', 'apple-touch-icon.png', 'theme-init.js'],
        manifest: {
          id: base,
          name: 'Pulse - Social Media Dashboard',
          short_name: 'Pulse',
          description:
            'Track followers, likes, comments and engagement across your social accounts in one calm dashboard.',
          start_url: base,
          scope: base,
          display: 'standalone',
          orientation: 'any',
          lang: 'en',
          dir: 'ltr',
          theme_color: '#4f46e5',
          background_color: '#0c0e1d',
          categories: ['business', 'productivity'],
          icons: [
            { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
            { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
            { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
          screenshots: [
            {
              src: 'screenshots/wide.png',
              sizes: '1280x720',
              type: 'image/png',
              form_factor: 'wide',
              label: 'Overview with the Pulse score, summary cards and charts',
            },
            {
              src: 'screenshots/narrow.png',
              sizes: '540x960',
              type: 'image/png',
              form_factor: 'narrow',
              label: 'Overview on a phone',
            },
          ],
          shortcuts: [
            { name: 'Overview', url: `${base}#/`, icons: [{ src: 'icons/icon-192.png', sizes: '192x192' }] },
            { name: 'Reports', url: `${base}#/reports`, icons: [{ src: 'icons/icon-192.png', sizes: '192x192' }] },
            { name: 'Import data', url: `${base}#/accounts`, icons: [{ src: 'icons/icon-192.png', sizes: '192x192' }] },
          ],
        },
        workbox: {
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          navigateFallback: `${base}index.html`,
          globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2,webmanifest}'],
          // Only Latin-based scripts are used, so skip the other font subsets.
          globIgnores: ['**/*-{cyrillic,cyrillic-ext,greek,greek-ext}-*.woff2', '**/screenshots/**'],
          maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        },
      }),
    ],
    build: {
      target: 'es2022',
      sourcemap: false,
      chunkSizeWarningLimit: 700,
    },
  };
});
