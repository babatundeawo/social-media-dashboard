# Customizing Pulse

All changes below are done by editing a file and pushing with GitHub Desktop (see `DEPLOYMENT.md`).

## Colours

Open `src/styles/tokens.css`. The top block is the light theme, the block starting `:root[data-theme='dark']` is the dark theme.

- `--primary` is the main brand colour. `--primary-hover`, `--primary-text` and `--primary-soft` are its variants.
- `--chart-1` to `--chart-6` colour the charts.
- If you change a colour, keep text readable: dark text on light backgrounds and the reverse. Aim for a contrast ratio of at least 4.5:1 (search "WCAG contrast checker" online).

Also update the two `theme-color` lines in `index.html` and `theme_color` and `background_color` in `vite.config.js` to match.

## Name and wording

- The app name appears in `index.html` (title, descriptions), `vite.config.js` (`name`, `short_name`, `description`) and `src/components/Logo.jsx` (the word "Pulse").
- Login page wording: `src/pages/Login.jsx`.
- Page wording: the files in `src/pages/`.

## Logo and icons

1. Edit the artwork in `public/favicon.svg`. Also update the matching drawing in `src/components/Logo.jsx`.
2. Replace the PNG files with new versions of the **same names and sizes**:
   - `public/icons/icon-192.png` (192 x 192)
   - `public/icons/icon-512.png` (512 x 512)
   - `public/icons/maskable-512.png` (512 x 512, keep the artwork inside the central 80% so phones can crop it into circles)
   - `public/icons/favicon-32.png` (32 x 32)
   - `public/apple-touch-icon.png` (180 x 180)
   - `public/favicon.ico` (48 x 48)
3. Replace `public/og-image.png` (1200 x 630) with your own social preview picture.
4. Replace `public/screenshots/wide.png` (1280 x 720) and `narrow.png` (540 x 960) with screenshots of the real app. They appear in the install prompt on Android.

Free tools such as realfavicongenerator.net can create all the icon sizes from one image.

## Fonts

Pulse uses **Inter** (text) and **Bricolage Grotesque** (headings), both self-hosted. To use another free font, ask for help: the font files are added in `package.json` and `src/main.jsx`, and the names are set in `--font-body` and `--font-display` in `tokens.css`.

## Sample data

The demo numbers are generated in `src/lib/demo.js`. Change the `ACCOUNTS` and `TOPICS` lists to change the sample accounts and post captions. The sample data is always labelled as sample data in the app.

## Platforms and post types

The platform list is `PLATFORMS` in `src/lib/analytics.js`. If you add a platform, also add it to the list `isPlatform` in `firebase/firestore.rules` and republish the rules in the Firebase Console.

## Score and thresholds

- The Pulse score formula is `pulseScore` in `src/lib/analytics.js`, with the weights written in the comment above it.
- The Low, Medium and High engagement levels are set in `levelOf` in the same file (under 3%, 3 to 6%, over 6%).

## Content Security Policy

The policy is written in `vite.config.js` (the `CSP` list). If you add a service that loads from another website, add its address to the right line or the browser will block it.
