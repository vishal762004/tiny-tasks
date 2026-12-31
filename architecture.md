# Architecture

## Runtime

Tiny Tasks is a client-rendered React 19 application built with Vite. Firebase Authentication provides identity; Cloud Firestore stores each user's profile, tasks and activity. Firebase Hosting serves the static production build with SPA routing and security headers.

## Source boundaries

- `frontend/src/routes/` contains route-level screens.
- `frontend/src/components/` contains reusable UI elements.
- `frontend/src/auth/` owns authentication context and provider-specific flows.
- `frontend/src/services/` contains Firestore operations and persisted preferences.
- `frontend/src/store/` contains shared task state.
- `frontend/src/utils/` contains pure date, filtering, activity and reminder helpers.
- `frontend/src/lib/` initializes Firebase and connects local emulators in development only.
- `frontend/security-tests/` validates Firestore rules and Auth flows against emulators.
- `email-reminders/` contains the separately authorized Apps Script scheduler.

## Data ownership

The authenticated UID is read from the Firebase Auth SDK, not supplied by a caller. Firestore paths are scoped to `users/{uid}` and access is enforced by `firestore.rules`. A verified email claim is required for private data operations. The browser is not trusted to enforce authorization.

## Dashboard query strategy

Task lists use bounded pages. Dashboard totals use Firestore aggregation queries. Recent completion history is limited to the number of entries displayed and relies on the composite indexes in `firestore.indexes.json`. Avoid replacing bounded queries with full-collection reads.

## Deployment

Two Hosting sites in the same Firebase project serve the same `frontend/dist` build: the preferred `tinytasks.web.app` site and the preserved `tiny-tasks-production.web.app` site. Each target can be deployed independently. The Firebase Auth domain remains `tiny-tasks-production.firebaseapp.com`.

## Operational boundaries

Email automation runs separately in Google Apps Script and is not activated by a Hosting deployment. The PWA is browser-installable but is not a signed native Android or Windows package. Firebase Spark quotas are finite. Account deletion, full data export, immutable server-side audit records and scheduled backups are not included.
