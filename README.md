# SARdep — San Andreas Tech Academy

Interactive Bahasa Melayu learning platform for Teknologi Elektronik Tingkatan 4.

## Included modules

- Mission Brief and learning notes
- AI Tech Lab: Study Assistant, Smart Notes, AI Quiz Generator and Flashcards
- Dashboard and study planner
- Heist Quiz
- Circuit Runner mini-game
- Crew Comms and Firebase multiplayer features

## Deploy to Netlify

This repository is a static HTML application with one Netlify Function for secure Gemini API access. The build creates a dedicated `dist/` publish directory so server-side function source stays outside the public site.

1. Import this GitHub repository into Netlify.
2. Use the repository root as the base directory.
3. Netlify reads `netlify.toml` automatically:
   - Build command: `node scripts/generate-config.mjs`
   - Publish directory: `dist`
   - Functions directory: `netlify/functions`
4. Add the environment variables below in **Site configuration → Environment variables**. Ensure Gemini variables include the **Functions** scope and Firebase variables include the **Builds** scope (the default all-scopes setting covers both).
5. Trigger a new deploy after saving environment variables.

### Required for AI features

- `GEMINI_API_KEY` — Google Gemini API key, stored server-side only.
- `GEMINI_MODEL` — optional; defaults to `gemini-2.5-flash`.

The browser calls `/.netlify/functions/gemini`. The API key is never embedded in the HTML or generated browser configuration. The function validates request size and origin, applies a best-effort per-instance rate limit, and returns sanitized errors.

### Required for Firebase multiplayer

Add the Firebase Web App configuration as Netlify environment variables:

- `FIREBASE_API_KEY`
- `FIREBASE_AUTH_DOMAIN`
- `FIREBASE_PROJECT_ID`
- `FIREBASE_STORAGE_BUCKET`
- `FIREBASE_MESSAGING_SENDER_ID`
- `FIREBASE_APP_ID`
- `SARDEP_FIREBASE_APP_ID` (optional Firestore namespace; defaults to the Firebase project ID)

The build script generates `firebase-config.js` from these values. Firebase Web App configuration is client-side configuration; it is not an Admin SDK credential. Never put a Firebase service-account private key in this application.

Enable the Firebase Authentication provider used by the app (Anonymous Authentication) and configure Firestore in the Firebase Console. Review and deploy restrictive Firestore Security Rules before enabling multiplayer for real users. Do not use open read/write rules in production. Confirm that the existing collections and access patterns are covered by those rules.

If Firebase variables are omitted, the learning modules remain available and multiplayer displays a not-configured status instead of failing during startup.

## Local development

- Static modules can be opened through any local static web server.
- To test the Netlify Function locally, install the Netlify CLI and run `netlify dev`.
- Copy `.env.example` to `.env` and fill in the required values locally. Do not commit `.env`.

## Important production checks

- Configure Gemini and Firebase variables before UAT.
- Verify Firebase Security Rules, anonymous sign-in, multiplayer chat, friend requests and presence with at least two test accounts.
- Verify AI Assistant, Smart Notes, Quiz Generator and Flashcards with a valid Gemini key.
- Test on desktop and mobile browsers.
- Confirm all third-party assets and services are reachable from the deployment domain.

## Project structure

```
.
├── index.html
├── gta_electronics_t4_san_andreas_tech_academy-3.html
├── netlify.toml
├── _headers
├── scripts/
│   └── generate-config.mjs
└── netlify/
    └── functions/
        └── gemini.mjs
```
