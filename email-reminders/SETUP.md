# Tiny Tasks email notifications — dedicated account setup

This service is intended to run only under `tinytasks.notifications@gmail.com` and uses the existing Firebase project `tiny-tasks-production` on the Spark plan.

## Email behaviour

1. **New verified account:** send one welcome email to the new user and one registration alert to `tinytasks.notifications@gmail.com`. These are sent after the user's first successful sign-in creates a verified Firestore profile; this is polling, not an immediate Firebase Auth webhook.
2. **Existing account explicit sign-in:** send one security notification to that user's registered address only. Do not notify the administrator for an ordinary returning-user sign-in.
3. **Automatic session restoration/page refresh:** no sign-in email. The website writes `loginEvents` only from explicit successful email/password or Google sign-in flows.
4. **Very Important task reminder:** send the six pre-due reminders only when the account is verified and the user has explicitly enabled email reminders in the dashboard. The profile must contain both `emailRemindersEnabled: true` and an `emailRemindersConsentAt` timestamp. Local device notifications are separate.

All project-generated emails are sent through the Apps Script account `tinytasks.notifications@gmail.com`, with sender name `Tiny Tasks`. The administrator recipient is also this address. Individual users receive their own welcome, security and reminder messages at their registered account email.

## Consent behaviour

- New profiles start with `emailRemindersEnabled: false`.
- Turning the setting ON writes `emailRemindersEnabled: true` and `emailRemindersConsentAt` using Firestore `serverTimestamp()`.
- Turning it OFF writes `emailRemindersEnabled: false` and removes the consent timestamp.
- Older profiles that have a legacy `emailRemindersEnabled: true` value but no `emailRemindersConsentAt` are treated as opted out. No bulk data migration is needed; the user can deliberately turn the setting ON to record consent.
- The dashboard does not enable the control until the saved preference has loaded. If it cannot load, the control stays OFF and displays an error.

## Updating an already-active production scheduler

This project already has a live scheduler and completed registration baseline. For a reminder-only update, do **not** rerun `suppressPendingSignInEventsBeforeActivation`, do **not** rerun `initializeTinyTasksRegistrationNotificationBaseline`, and do not reset Script Properties. After this package has passed local verification and the owner explicitly approves activation, replace only the existing `Code.gs` source, then run `installTinyTasksReminderTrigger` once. It deletes the previous `sendTinyTasksDueReminders` trigger and creates exactly one one-minute trigger. Confirm the installed trigger in Apps Script → Triggers.

## Setup and first-time activation (historical instructions for a new script only)

1. Keep Firebase on the Spark / no-cost plan. This workflow uses Apps Script and the existing Firestore REST API; it does not require Cloud Functions or a Firebase billing upgrade.
2. Sign in to [Google Apps Script](https://script.google.com/) as `tinytasks.notifications@gmail.com` and create/open the standalone project `Tiny Tasks Email Notifications`.
3. In Apps Script → Project Settings, enable **Show `appsscript.json` manifest file in editor**.
4. Replace `Code.gs` with this package's `Code.gs` and replace `appsscript.json` with this package's manifest. The manifest requests the email, external request, trigger, Firestore data and executing-account identity scopes used by the script.
5. Confirm `PROJECT_ID` is `tiny-tasks-production`, `APP_URL` is `https://tinytasks.web.app/`, and `ADMIN_EMAIL` is `tinytasks.notifications@gmail.com`.
6. Confirm the Apps Script project time zone is **Asia/Kolkata**.
7. The Google account running the script must be authorized to call the Firestore REST API for `tiny-tasks-production`. Use the least-privileged IAM role appropriate to the operations (list/read/update required notification state and delete processed login-event documents). Do not create service-account keys or place credentials in frontend code.
8. Run `testTinyTasksSenderIdentity`. It must report `tinytasks.notifications@gmail.com`.
9. Run `sendTinyTasksTestEmail` and confirm it arrives from `tinytasks.notifications@gmail.com`.
10. Run `testTinyTasksFirestoreAccess` and confirm Firestore access.
11. Before enabling the scheduler, run `suppressPendingSignInEventsBeforeActivation` once, then run `initializeTinyTasksRegistrationNotificationBaseline` exactly once. These operations protect old events and existing accounts from unwanted emails. Never rerun the baseline after activation.
12. Run `checkTinyTasksAutomationReadiness`. Confirm suppression and baseline are complete and no scheduler trigger is installed before proceeding.
13. Only after the matching website version and Firestore security rules are deployed and tested, run `installTinyTasksReminderTrigger` once. In Apps Script → Triggers, confirm exactly one `sendTinyTasksDueReminders` trigger runs every one minute.
14. Test with a newly created verified test account. Confirm one welcome email to the user and one registration alert to the admin mailbox.
15. Sign out and explicitly sign in again with that test account. Confirm only the user receives a sign-in security email.
16. In the test account, deliberately enable **Very Important task emails** in the dashboard. Create a future Very Important task and confirm only opted-in users receive the six reminder milestones. Turn the setting OFF afterwards and confirm no later reminders are sent.

## Delivery and operational safeguards

- The script uses `MailApp`, not `GmailApp`; it can send email but cannot read the sender's inbox. Google's published Apps Script quota lists 100 email recipients per day for consumer Gmail accounts, though quotas can change.
- The script checks recipient quota before each send, reserves ten recipients and sends at most ten recipients per scheduler run. A one-minute trigger means up to 1,440 scheduled executions per day; monitor the Apps Script trigger runtime quota and execution history. Consumer accounts currently have a 90-minute daily total runtime quota for triggers, so the average run must remain comfortably below 3.75 seconds to stay within that limit; Google may change quotas.
- six email recipients can be consumed by one task (one recipient per reminder milestone), so task reminders can use a substantial portion of a personal Gmail account's daily quota. Google may change quotas; the application must not promise exact-minute delivery.
- The one-minute time trigger is approximate and does not guarantee exact-minute delivery. Registration and sign-in notification processing remains throttled to every five minutes; task reminder scanning runs each minute. The 2-hour, 1-hour and 30-minute milestones use a ten-minute tolerance; the 10-minute, 5-minute and 1-minute milestones use non-overlapping tighter windows. No reminder is sent after its due time. The 1-minute trigger is required to check the final milestone often enough; Apps Script may still delay executions.
- Immediately before each reminder email, the script re-reads the current profile and task from Firestore. It skips the email if the task is completed/deleted, the priority or due date/time changed, the user opted out, the account is no longer eligible, or the registered email changed. This final check minimizes the completion/send race; Apps Script email delivery cannot be made atomic with a simultaneous task-completion write.
- Reminder milestones are independently recorded per due-date/time schedule key. Changing a task due date/time makes the revised schedule eligible for a new set of reminders.
- The script uses a lock and Firestore sending claims to reduce duplicate emails. Email delivery and Firestore writes are not one atomic transaction; an ambiguous provider response can still require manual review.
- Do not publish this Apps Script as a public web app or share editor access with untrusted users.
- `removeTinyTasksReminderTrigger` stops the scheduler without deleting user or task data.

## Important release boundary

Preparing this source package does not deploy the website or Firestore rules, install Apps Script triggers, configure Firebase Authentication's built-in verification/reset email sender, or remove the former Google account from Firebase IAM. Those are separate migration steps and must be verified before the old account is removed.
