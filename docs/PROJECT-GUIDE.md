# Tiny Tasks — Beginner Project Guide

## 1. What this project is
Tiny Tasks is a browser-based task manager. The frontend is a React application built with Vite. Firebase Authentication handles sign-in. Cloud Firestore stores each account's profile, tasks, and completion activity. Firebase Hosting serves the built frontend.

## 2. Main folders
- `frontend/src/main.jsx`: starts React and registers routes/providers.
- `frontend/src/App.jsx`: shared route outlet.
- `frontend/src/routes/PublicHome.jsx`: public landing page, About section, and links to Help & Contact.
- `frontend/src/components/HelpContactSection.jsx`: public contact details and privacy-conscious support email-draft form.
- `frontend/src/routes/AuthPage.jsx`: sign-up and sign-in screens.
- `frontend/src/routes/Home.jsx`: signed-in task dashboard and UI state.
- `frontend/src/auth/AuthContext.jsx`: Firebase sign-in, sign-up, verification, and session state.
- `frontend/src/lib/firebase.js`: initializes Firebase from Vite environment variables.
- `frontend/src/services/todoService.js`: Firestore reads/writes and input validation.
- `frontend/src/components/TaskModal.jsx`: create/edit task form.
- `frontend/src/components/TaskCard.jsx`: task display and actions.
- `frontend/src/components/DailyQuote.jsx`: personalized daily inspiration card with a scrollable quote body.
- `frontend/src/data/dailyQuotes.js`: offline quote collection and local-day selection logic.
- `frontend/src/utils/dateOnly.js`: timezone-safe calendar-date helpers.
- `frontend/src/utils/taskTime.js`: validates and formats optional `HH:mm` times.
- `firestore.rules`: server-enforced user data access rules.
- `firestore.indexes.json`: indexes required for the dashboard aggregation and activity queries.
- `firebase.json`: Hosting and emulator configuration.

## 3. How data is separated
A signed-in user works only inside `users/{their-uid}`. Tasks live in `users/{uid}/tasks/{taskId}` and activity records in `users/{uid}/activity/{activityId}`. The Firestore rules require a verified email and matching authenticated UID. Do not weaken these rules to make a client-side error disappear.

## 4. Run locally on Windows
1. Install Node.js 24.12 or newer.
2. Open Command Prompt in the extracted `tiny-tasks` folder (the folder containing the root `package.json`).
3. Run `npm ci`.
4. Run `npm run dev:frontend`.
5. Open the localhost URL printed by Vite (usually `http://localhost:5173`).
6. Keep the terminal open while testing. Stop the server with `Ctrl+C`.

## 5. Verify before deployment
Run `npm run verify`. It runs the complete frontend unit-test suite, the Vite production build, and the npm audit. Fix all failures before deploying. Keep the committed `package-lock.json` and use `npm ci` for repeatable installs.

## 6. Test and deploy to the existing Firebase project
For actual Gmail verification/reset emails and real Google OAuth before deployment, copy `frontend/.env.production.example` to `frontend/.env.production.local`, fill the exact Tiny Tasks Web values from Firebase Console, and run `npm run dev:firebase`. This local UI connects to the live production project; use a dedicated test account.

Before deployment, confirm `.firebaserc` targets `tiny-tasks-production`, then run `npx firebase-tools login` and `npm run deploy`. The deploy script checks the production environment, runs the full test/build/audit/emulator gates, then deploys Hosting and Firestore rules. Do not enable paid Cloud Functions/Cloud Run services if maintaining the Spark-only budget.

## 7. Task time behavior
The optional time is stored as a 24-hour local clock string such as `08:00` or `20:30`. It is displayed in the browser's locale. It is not a notification scheduler. Closing the browser does not trigger an alarm.

## 8. Safe development habits
- Keep a backup before replacing a working folder.
- Never upload `node_modules`, `.firebase`, local logs, or private credentials.
- Firebase web config values are public client configuration, not authorization. Firestore Security Rules are what protect user data.
- Never put service-account JSON, private keys, SMTP passwords, or admin credentials in `frontend/.env.local` or any `VITE_` variable. Vite variables are shipped to every browser.
- Test sign-up, email verification, login, logout, account switching, task create/edit/complete/reopen/delete, date/time edge cases, and two-user data isolation using separate test accounts before public launch.
