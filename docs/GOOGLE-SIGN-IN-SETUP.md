# Google sign-in setup — Tiny Tasks 2.3.22

## Production provider setup

1. Open Firebase Console → Authentication → Sign-in method. Enable **Google**, choose the project support email, and save.
2. Open Authentication → Settings → Authorized domains. Confirm `tinytasks.web.app`, `tiny-tasks-production.web.app` and `tiny-tasks-production.firebaseapp.com`; add `localhost` only when testing the real Firebase project from `http://localhost:5173`. Add any custom live domain. Enter hostnames only, without protocol or port.
3. Copy the exact Tiny Tasks Web app config from Project settings → General → Your apps → Tiny Tasks Web → SDK setup and configuration → Config. Use the `frontend/.env.production.example` template.
4. Create `frontend/.env.production.local`, fill the exact values, and set `VITE_USE_FIREBASE_EMULATORS=false`.
5. Stop the emulators and run `npm run dev:firebase`. This starts the local UI against the real `tiny-tasks-production` Auth/Firestore project. Any account/task data created is written to production; use a dedicated test account.

The app uses Firebase `GoogleAuthProvider` with `signInWithPopup` and prompts users to select an account. The local emulator UI deliberately does not show a fake Google sign-in button. The Auth Emulator's mock Google credential exists only for automated integration tests.

## Common errors

- `auth/unauthorized-domain`: add the current page hostname under Authentication → Settings → Authorized domains.
- `auth/operation-not-allowed`: enable Google under Authentication → Sign-in method.
- `auth/invalid-oauth-client-id`: check the Google provider configuration in Firebase Authentication. Do not put OAuth client secrets in Vite variables.
- `auth/popup-blocked`: allow popups for the site and use a normal browser window rather than an embedded preview.
- `auth/invalid-api-key`: copy the `apiKey` from the correct Tiny Tasks Web app config and check the API key's restrictions in Google Cloud.

A passing Auth Emulator mock-provider test does not prove that production Google OAuth is configured. Only a sign-in attempt against the real Firebase project using a real Google account verifies that flow.
