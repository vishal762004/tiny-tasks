# Tiny Tasks

A focused task manager built with React, Vite, Firebase Authentication and Cloud Firestore. The web application is deployed to Firebase Hosting and can be installed as a Progressive Web App (PWA) in supported browsers.

## Features

- Public product page and authenticated task workspace.
- Email/password registration, email verification, password reset and Google sign-in.
- Verified-email access to private task data.
- Per-user Firestore paths protected by restrictive security rules.
- Create, edit, complete, reopen and delete tasks.
- Task priorities, descriptions, due dates and due times.
- Search, status filters, pagination and dashboard statistics.
- Recent task activity and a daily quote collection that works offline.
- Installable PWA experience on supported desktop and mobile browsers.
- Optional email notifications through a separately configured Google Apps Script project.

## Technology

- React 19 and Vite
- Firebase Authentication and Cloud Firestore
- Firebase Hosting and Firestore Security Rules
- Node.js 24.12+ and npm 11.19+

## Project structure

```text
.
├── frontend/
│   ├── src/
│   │   ├── auth/          # Authentication state and provider flows
│   │   ├── components/    # Reusable interface components
│   │   ├── data/          # Bundled, offline-first content
│   │   ├── lib/           # Firebase client initialization
│   │   ├── routes/        # Public, authentication and workspace pages
│   │   ├── services/      # Firestore-backed application operations
│   │   ├── store/         # Shared task state
│   │   └── utils/         # Pure task/date/reminder helpers
│   ├── tests/             # Frontend unit and integration tests
│   └── security-tests/    # Emulator-backed Firestore/Auth tests
├── email-reminders/       # Optional Google Apps Script email scheduler
├── scripts/               # Local tooling and deployment preflight checks
├── docs/                  # Setup and operational documentation
├── firestore.rules        # Server-enforced data access policy
├── firestore.indexes.json # Required composite indexes
└── firebase.json          # Hosting, Firestore and emulator configuration
```

## Local setup on Windows

Use Windows Command Prompt from the inner `tiny-tasks` project directory.

1. Install Node.js 24.12 or newer and npm 11.19 or newer.
2. Install the exact locked dependencies:

   ```cmd
   npm ci
   ```

3. Create the local emulator environment:

   ```cmd
   copy frontend\.env.emulator.example frontend\.env.local
   ```

4. Start the local Firebase emulators in the first CMD window:

   ```cmd
   npm run emulators
   ```

5. Start Vite in a second CMD window:

   ```cmd
   npm run dev:frontend
   ```

6. Open the local address printed by Vite. The emulator uses the `demo-tiny-tasks` project and does not connect to production. The Auth Emulator does not send real email; it prints verification and password-reset action links in the emulator terminal.

Use Ctrl+C to stop it cleanly. The launcher exports local accounts and Firestore data to the ignored `.emulator-data` directory and imports that saved data on the next start. Do not delete the directory if you want to keep local test accounts.

## Production configuration

Production configuration is deliberately separate from emulator configuration. Copy `frontend/.env.production.example` to `frontend/.env.production.local`, then enter the public Firebase Web App configuration from Firebase Console. Keep the local file private and do not commit it.

Values prefixed with `VITE_` are embedded in the browser bundle. They are public configuration, not secrets. Never place service-account keys, private OAuth secrets, passwords or server credentials in frontend environment variables.

The project preflight checks the Firebase project and emulator mode before deployment:

```cmd
npm run check:production-env
```

## Verification

Run the complete local verification sequence before deploying:

```cmd
npm run verify:all
```

This runs frontend tests, the production build, the npm vulnerability audit and the Auth/Firestore emulator security suite. A passing test suite is evidence for the tested cases, not a guarantee that the application is free of all defects.

## Deployment

The Firebase project is `tiny-tasks-production`. The Hosting configuration contains two independently deployable sites:

- Preferred address: https://tinytasks.web.app
- Existing address: https://tiny-tasks-production.web.app

Deploy only the preferred Hosting site with:

```cmd
npx firebase-tools deploy --only hosting:tinytasks --project tiny-tasks-production
```

Deploy the original site with:

```cmd
npx firebase-tools deploy --only hosting:tiny-tasks-production --project tiny-tasks-production
```

The guarded `npm run deploy` command verifies the production environment, runs the complete verification suite, and deploys only the preferred Hosting target (`hosting:tinytasks`). It does not deploy Firestore rules or indexes and does not alter the second Hosting site. Review and deploy Firestore rules or indexes separately only when explicitly approved.

## Optional email notifications

The `email-reminders/` directory contains a separate Google Apps Script scheduler. It is not activated by deploying the website. Follow `email-reminders/SETUP.md` to authorize email sending, grant the required Firestore access, establish the existing-account baseline and install the one-minute task-reminder trigger. Registration and sign-in notification processing remains throttled to five minutes. Verify delivery using a test account before relying on reminders. Google quotas and trigger delays apply.

## Security and operational limits

- Firestore rules are the authorization boundary; frontend checks are not security controls.
- Firebase Web API configuration is visible to browsers. Protect data with rules and keep privileged credentials server-side.
- The optional Apps Script has privileged Firestore access. Keep editor access restricted and review its IAM permissions.
- The app does not currently provide account deletion, complete data export, immutable server-side audit logs or scheduled Firestore backups on the Spark plan.
- The PWA is not a separately signed native Android or Windows package.
- Firebase Spark quotas are finite; this application does not promise unlimited use or guaranteed uptime.

See `SECURITY.md`, `SECURITY-TESTING.md`, `architecture.md`, `ENGINEERING-STANDARDS.md`, `CODE-REVIEW-2.3.20.md` and the `docs/` directory for more detail.


## Daily quotation collection

The daily quotation feature loads 500 attributed quotations from the Sagius Philosopher Quotes corpus (English data), curated by Sagius and released under CC BY 4.0. The collection is downloaded once, cached in the browser for offline use, and a small source-attributed starter set is bundled for first-load/offline fallback. Attribution: Sagius, https://sagius.app. Source: https://github.com/gmalmeida/philosopher-quotes.
