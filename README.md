<div align="center">

<img src="public/favicon.svg" alt="Pulse logo" width="72" height="72" />

# Pulse

**A calm, installable social media analytics dashboard.**

[![Deploy](https://github.com/babatundeawo/social-media-dashboard/actions/workflows/deploy.yml/badge.svg)](https://github.com/babatundeawo/social-media-dashboard/actions/workflows/deploy.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-4f46e5.svg)](LICENSE)

[Live site](https://babatundeawo.github.io/social-media-dashboard/) &nbsp;|&nbsp; [Docs](docs/) &nbsp;|&nbsp; [Report an issue](https://github.com/babatundeawo/social-media-dashboard/issues)

<img src="docs/assets/screenshot.png" alt="The Pulse overview page showing sample data: a Pulse score of 85, insights, summary cards and follower, likes and comments charts" width="860" />

<sub>Screenshot shows the built-in sample data.</sub>

</div>

## About

Pulse brings followers, likes, comments, shares, reach and engagement from all your social accounts into one place. It turns daily numbers into charts, plain-language insights, goals and exportable reports, and it installs on a phone or computer like a native app.

Direct connections to Instagram, X, TikTok and similar platforms need a private server and approved developer apps, which static hosting cannot provide. Pulse works from the stats you export from each platform or type in, using simple CSV files.

## Features

- Sign up, sign in with email or Google, reset a forgotten password, email verification, profile editing
- Overview with followers, likes, comments, engagement rate and post count, each compared with the previous period
- **Pulse score**: one transparent 0 to 100 number built from engagement, follower growth and posting consistency
- Charts for follower growth, likes, comments and engagement, with a data table for each
- Insights worked out by simple rules from your numbers (best post type, best weekday, top hashtag)
- Hashtag analytics, platform breakdown and post history with search, filters and pagination
- Filter by platform, date range, post type and engagement level
- Daily, weekly, monthly and yearly reports with CSV export and print-to-PDF
- Goal tracking, notifications derived from your data, light and dark themes
- Import posts and daily stats from CSV, with row-by-row validation
- Installable progressive web app that works offline, with a safe update prompt
- Accessible (keyboard operable, visible focus, screen reader labels, reduced-motion support) and mobile first

## Using Pulse

1. Open the [live site](https://babatundeawo.github.io/social-media-dashboard/).
2. Choose **Explore the demo** to look around with sample data, or create a free account.
3. Open **Accounts**, add your accounts, and import a posts or daily stats CSV (templates are provided).
4. Use the filters, reports and goals. Install the app from your browser menu or the install prompt.

## Tech stack

| Area | Tools |
| --- | --- |
| Interface | React 19, React Router, Recharts |
| Build | Vite, vite-plugin-pwa (Workbox) |
| Accounts and data | Firebase Authentication and Cloud Firestore (free Spark plan) |
| Hosting | GitHub Pages, deployed by GitHub Actions |
| Quality | ESLint, Node test runner, CodeQL, Dependabot |

## Project structure

```
.github/            Workflows (deploy, pull request checks, CodeQL) and Dependabot
docs/               Guides for the site owner and the README screenshot
firebase/           Firestore security rules
public/             Icons, manifest assets, social image, screenshots, 404 page
scripts/            Icon generator and the post-build safety check
src/charts/         The Recharts wrapper (loaded on demand)
src/components/     Shell, filters, charts, notifications, install prompt, shared UI
src/lib/            Analytics maths, CSV reader, sample data, Firebase, auth and data store
src/pages/          Overview, Posts, Reports, Goals, Accounts, Settings, Login
src/styles/         Design tokens, base styles, component styles
test/               Unit tests for analytics and CSV handling
```

## Contributing

Issues and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for local development.

## Security

Please report vulnerabilities privately as described in [SECURITY.md](SECURITY.md).

## License and credits

Released under the [MIT License](LICENSE).

Open-source software used: [React](https://react.dev), [React Router](https://reactrouter.com), [Recharts](https://recharts.org), [Vite](https://vite.dev), [Workbox](https://developer.chrome.com/docs/workbox), and the [Firebase JavaScript SDK](https://firebase.google.com/docs/web/setup) (Apache-2.0).

Fonts, self-hosted under the SIL Open Font License 1.1: [Inter](https://rsms.me/inter/) by Rasmus Andersson and [Bricolage Grotesque](https://github.com/ateliertriay/bricolage) by Mathieu Triay, delivered through [Fontsource](https://fontsource.org).

All icons and illustrations are original to this project.
