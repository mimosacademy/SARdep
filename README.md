# SARdep — San Andreas Tech Academy

Interactive Bahasa Melayu learning platform for Teknologi Elektronik Tingkatan 4.

## Features

- Mission Brief and learning notes
- AI Tech Lab: Study Assistant, Smart Notes, AI Quiz Generator and Flashcards
- Dashboard and study planner
- Heist Quiz and Circuit Runner
- Crew Comms and Firebase multiplayer features

## Deploy to Netlify

The application is a static HTML site plus a Netlify Function. The build creates `dist/` so server-side function source is not published.

1. Import this repository into Netlify.
2. Netlify uses `netlify.toml`: build `node scripts/generate-config.mjs && node scripts/smoke-test.mjs`, publish `dist`, functions `netlify/functions`.
3. Configure environment variables (see `.env.example`). Gemini credentials must have Functions scope; Firebase browser values must have Builds scope.
4. Trigger a deploy after changing variables.

`GEMINI_API_KEY` is server-only. `GEMINI_MODEL` defaults to `gemini-2.5-flash`. Browser requests use `/.netlify/functions/gemini`. The function checks method, JSON content type, declared body size, input lengths, same-origin requests and applies a best-effort per-instance rate limit. That in-memory limit is not a hard global quota; set provider quotas/billing alerts and consider a shared rate-limit service before public launch.

Firebase client configuration is public browser configuration, not an Admin SDK credential. Never put a service-account private key in this app. Configure Anonymous Authentication and deploy the included `firestore.rules` with Firebase CLI (`firebase deploy --only firestore:rules`). Review it against your deployment and room membership model before public launch: the directory is readable to signed-in users, friend records are broadly readable to support the current client, and shared-room access rules are not a substitute for invite verification or moderation. Do not use open rules. Test with multiple accounts and confirm unauthorized access is denied.

If Firebase values are absent, learning modules work and multiplayer remains offline.

## Local development and checks

```sh
cp .env.example .env
# Fill local values; never commit secrets.
node scripts/generate-config.mjs
node scripts/smoke-test.mjs
npx netlify-cli dev
```

A static HTTP server can also serve the frontend, but AI requests require Netlify Dev or a deployed Netlify Function. Tests currently validate build artifacts and inline JavaScript syntax; they do not emulate Firebase rules or run full browser interaction tests.

## Third-party services

- Tailwind CDN, Google Fonts, PDF.js CDN: styling, fonts, PDF handling.
- Firebase Auth/Firestore: anonymous identity and multiplayer.
- Netlify Function and Google Gemini API: AI study features.
- Unsplash: background and avatar imagery; iTunes Search: music discovery.

Features can be unavailable when these providers are blocked, rate-limited, or offline. Keep third-party configuration and provider quotas under review. Test mobile layouts, keyboard navigation, reduced-motion preferences, AI flows and multiplayer with at least two accounts before UAT.

## Structure

`index.html` is the maintained source; the historical `gta_electronics_t4_san_andreas_tech_academy-3.html` compatibility copy is refreshed by the build. `scripts/` contains build and smoke-test scripts, `netlify/functions/gemini.mjs` provides server-side Gemini access, and `firestore.rules` contains the application rules template.
