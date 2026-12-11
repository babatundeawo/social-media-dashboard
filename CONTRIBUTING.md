# Contributing

Thanks for helping to improve Pulse.

## Local development

You need Node.js 22.12 or newer.

```bash
npm install
cp .env.example .env.local   # optional: add Firebase values to test sign-in
npm run dev                  # http://localhost:5173/social-media-dashboard/
```

Without Firebase values the app still runs: sign-in is switched off and the demo mode works.

## Checks

```bash
npm run lint    # code style and common mistakes
npm test        # unit tests for analytics and CSV handling
npm run build   # production build plus a safety check of the output
```

## Guidelines

- Keep pull requests small and focused, and explain what changed and why.
- Keep the app accessible: keyboard operable, visible focus, labelled controls, enough contrast in both themes.
- Do not add services that need a paid plan or a server.
- Never commit secrets or `.env` files.
- If you change a saved data shape, update `firebase/firestore.rules` in the same pull request.
