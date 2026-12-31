# Tiny Tasks 2.3.19 — Email and reminder workflow (historical)

## Included

- New verified account: sends one welcome email to the user and one registration alert to the configured administrator.
- Existing account sign-in: queues a private sign-in event for the user's email only. Automatic session restoration and page refreshes do not generate sign-in alerts.
- Very Important tasks: sends separate reminder emails approximately 2 hours, 1 hour, 30 minutes and 10 minutes before the due time.
- Uses Google Apps Script `MailApp` with live daily-recipient quota checks, a ten-recipient reserve and a ten-recipient per-run cap.
- Adds owner-only Firestore rules for client-created sign-in notification events. Events require a server timestamp; clients cannot read, modify or delete them. The private scheduler processes them with its server-side Firestore IAM permission.
- Preserves the 2.3.15 website experience and existing task model. Does not add local-first task migration or change website storage architecture.
- Adds a native notification and sign-in-event integration guide for the upcoming Android and Windows application builds.

## Important setup

The email scheduler is not active until the project owner updates the private Google Apps Script with `email-reminders/Code.gs` and `email-reminders/appsscript.json`, grants the documented least-privilege Firestore IAM access, runs the registration baseline once, and installs the five-minute trigger. See `email-reminders/SETUP.md`.

The Android and Windows native apps are not included in this website ZIP. The shared four-milestone reminder schedule and platform implementation requirements are documented in `docs/NATIVE-APP-REMINDERS.md`; OS-scheduled notifications still need to be implemented and tested in the native app projects.

## Timing and free quotas

Google Apps Script time triggers are approximate. Reminder email delivery can be delayed and is not an exact-time guarantee. Each Very Important task can use four email recipients. Apps Script checks the sender account's live remaining daily quota and preserves a ten-recipient buffer. Daily quotas are controlled by Google and can change.

## Validation status

In the preparation environment, 81 frontend tests passed and `email-reminders/Code.gs` passed JavaScript syntax checking. The full production build, npm audit and Firebase Auth/Firestore emulator suite still need to be run on Node.js 24.12+ in the project owner’s Windows environment. Real delivery must be validated by running the Apps Script setup and checking its Executions page and recipient inboxes. Passing source tests does not prove email delivery.
