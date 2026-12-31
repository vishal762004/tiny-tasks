# Tiny Tasks 2.3.23.9 — Stage 2 Authentication & Session Hardening

## Scope

This patch is limited to Firebase authentication-session state handling. It does not change Firebase project settings, Firestore rules, production account data, public routes, sign-in providers, the Apps Script scheduler, or deployment configuration.

## Finding addressed

The Firebase `onAuthStateChanged` observer performed asynchronous token refresh and profile synchronization. A later sign-out or account-switch event could be delivered while an earlier callback was still awaiting those operations. The previous mounted-component check did not establish that the callback still represented the newest auth state.

## Change

- Added a monotonically increasing auth-state revision guard.
- Each Firebase auth event receives a revision; a newer event invalidates any older pending callback.
- The profile synchronizer checks the revision after its Firestore read and skips stale profile writes.
- Stale callbacks cannot set the app user or loading state after a newer auth event.
- Component cleanup invalidates pending work before unsubscribing.
- Profile-sync failures remain non-fatal to authentication and are logged only for the current auth event.

## Security and compatibility

- Verified-email requirement remains unchanged.
- Sign-in, registration, Google sign-in, email verification, password reset, and sign-out APIs remain unchanged.
- User data remains scoped by the existing Firebase UID and existing Firestore rules.
- No production Firebase or Apps Script calls were made during this code review.

## Tests added

- Older auth event becomes stale when a newer event starts.
- Pending callback becomes stale on provider cleanup.
- Regression assertion confirms the revision guard is wired into `AuthProvider`.

## Verification status

- Frontend unit tests: **121 passed, 0 failed** using Node.js 22.16.0 (`node --test frontend/tests/*.test.js`).
- Production build: not run in this container because the repository requires Node.js `>=24.12.0`; use the project's Node 24.12+ / npm 11.19 setup.
- Firebase emulator security suite: not rerun for this patch. The immediately preceding UI-fix package passed 22/22 emulator security tests, and this patch does not alter Firestore rules. Still rerun `npm run verify:all` before deployment.
- Dependency manifest and lockfile: unchanged; no dependencies were added.

The patch is not deployment-ready until the required Node 24 build and Firebase emulator suite pass on the delivered package.

## Deployment

Not deployed. No Firebase rules or production project configuration changed.
