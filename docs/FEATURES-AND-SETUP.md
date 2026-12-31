# Tiny Tasks — features and setup

## Website features in this release

- Public landing page; visitors can explore before signing in.
- Firebase email/password and Google sign-in.
- Verified-email requirement before private task access.
- Per-user Firestore profile, task, and activity paths protected by `firestore.rules`.
- Create, edit, complete, reopen, and delete tasks.
- Optional task description, priority, due date, and due time.
- Priorities: Low lift, Worth doing, Important, and Very Important.
- Dashboard statistics, search, filters, pagination, recent tasks, and latest six completed events.
- Responsive task dashboard.
- A Thought for Today: local daily quote collection, daily-stable rotation, account-separated saved favourites, with offline fallback. The quote Share button is intentionally not included. No quote API is required.

## Local setup on Windows

1. Install Node.js 24.12 or newer and npm 11.19 or newer.
2. Extract the ZIP and open the inner `tiny-tasks` folder in VS Code.
3. For isolated local testing, copy `frontend/.env.emulator.example` to `frontend/.env.local`, run `npm ci`, start `npm run emulators`, then run `npm run dev:frontend` in another terminal.
4. For real Gmail email actions and real Google OAuth before deployment, copy `frontend/.env.production.example` to `frontend/.env.production.local`, fill exact values from Firebase Project settings → Your apps → Tiny Tasks Web, stop the emulators, then run `npm run dev:firebase`. This writes to the live production Firebase project; use a dedicated test account.

## Verify before deployment

Run `npm run verify:all` for frontend checks plus Firestore/Auth Emulator tests. Then configure the production Firebase environment and test real email verification, password reset, Google OAuth and two-user data isolation with dedicated accounts before using `npm run deploy`. The guarded deployment command targets only `hosting:tinytasks`; it does not deploy Firestore rules or indexes. Unit tests do not prove production email delivery, OAuth configuration or browser performance.

## Very Important email reminders

Scheduled email reminders are an optional Google Apps Script integration, not an automatically enabled feature. They are OFF by default and require a deliberate in-app opt-in, recorded with a Firestore consent timestamp. Follow `email-reminders/SETUP.md`. Keep Firebase on Spark; Gmail and Apps Script quotas apply. The script runs under the Google account that owns it, so use the intended dedicated sender account and never put its password in the website.

## Android

This ZIP is the website source, not an APK. Android packaging is a separate phase after the website has been verified and deployed.
