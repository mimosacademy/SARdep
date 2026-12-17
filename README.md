# SARdep — San Andreas Tech Academy

Interactive Bahasa Melayu learning platform for Teknologi Elektronik Tingkatan 4.

## Offline-first features

- Mission Brief and learning notes
- Dashboard and study planner
- Heist Quiz and Circuit Runner
- Resistor decoder, flashcards and local learning progress
- GTA-inspired responsive interface

Gemini AI features and Firebase-dependent accounts, multiplayer, squad chat, cloud synchronization and voice features have been removed. The app no longer requires a Gemini API key, Firebase project, environment variables, or external database to run its core learning modules. Progress is kept locally in the browser where supported.

## Deploy to Vercel

1. Import this repository into Vercel and select the desired Git branch.
2. Framework preset: **Other** (static HTML).
3. Build command: `node scripts/generate-config.mjs && node scripts/smoke-test.mjs`
4. Output directory: `dist`; install command: leave blank/default.
5. Deploy and test the learning modules, mobile UI and browser-local progress.

No environment variables are required. The repository includes `vercel.json` with static build/output settings and security headers.

## Local development and checks

```sh
node scripts/generate-config.mjs
node scripts/smoke-test.mjs
```

A static HTTP server can serve the frontend. Tests validate build artifacts and inline JavaScript syntax; they do not run full browser interaction tests.

## Third-party assets

Tailwind CSS CDN, Google Fonts, PDF.js CDN and Unsplash imagery remain optional external assets for styling, fonts, PDF rendering and background/avatar images. The core learning modules do not depend on Gemini or Firebase.

## Structure

`index.html` is the maintained source; `gta_electronics_t4_san_andreas_tech_academy-3.html` is the compatibility copy refreshed by the build. `scripts/` contains the static build and smoke-test scripts.
