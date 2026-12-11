# Security policy

## Reporting a vulnerability

Please do not open a public issue for a security problem. Use GitHub's private reporting instead: open the **Security** tab of this repository and choose **Report a vulnerability**.

Include what you found, how to reproduce it and what you think the impact is. You can expect an acknowledgement within a few days.

## What is in place

- Sign-in and storage use Firebase Authentication and Cloud Firestore. Firestore rules deny everything by default, limit each person to their own data, require a verified email to save, and validate the shape and size of every saved item (see `firebase/firestore.rules`).
- Firebase web configuration values are injected at build time from GitHub Actions secrets. No secrets, service account keys or `.env` files belong in the repository.
- A Content Security Policy and referrer policy are applied through `<meta>` tags. GitHub Pages cannot set HTTP security headers, so `frame-ancestors`, `X-Frame-Options` and HSTS are not available.
- Imported CSV files are parsed and validated in the browser, and exported CSV cells that start with a formula character are neutralised.
- Dependabot and CodeQL run on the repository.
