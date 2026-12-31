# Native task reminders (Android and Windows)

The website release contains the shared reminder policy and server-side email scheduler. This repository does not yet include generated Android or Tauri Windows application projects, so native notifications must be integrated during those app builds.

## Required behaviour

For every non-completed `Very Important` task with a due date and time, schedule local notifications on the device at:

- 2 hours before due time
- 1 hour before due time
- 30 minutes before due time
- 10 minutes before due time
- 5 minutes before due time
- 1 minute before due time

When the task is edited, completed or deleted, cancel/rebuild its pending notification IDs. The operating system should deliver already-scheduled local notifications without requiring the app to be open or an internet connection, subject to device settings and operating-system scheduling constraints.

## Android

Use Capacitor Local Notifications (`@capacitor/local-notifications`). Request notification permission, check exact-alarm availability on Android versions that require it, schedule the six future notifications, and cancel obsolete notification IDs when a task changes. Android 13 requires notification permission. Android exact-alarm access can be restricted by the operating system or user settings, so the UI must not promise exact-to-the-minute delivery when permission is unavailable. See https://capacitorjs.com/docs/apis/local-notifications.

## Windows

Use Tauri 2 and Windows scheduled toast notifications (the ordinary Tauri notification plugin is suitable for immediate notifications, but scheduled reminders must use a Windows scheduled-toast mechanism or a native background scheduler). Request/verify notification permission, persist the schedule metadata locally, cancel notifications when tasks change, and test delivery with the app closed and after reboot. The scheduler must not upload task content to Firebase.

## Sign-in email events for native apps

- Guest mode must never create Firebase login events or upload guest task data.
- After an explicit successful sign-in or account creation is verified and the signed-in profile is ready, a native app should create one document at `users/{uid}/loginEvents/{autoId}` with only `createdAt: serverTimestamp()`.
- Do not create login events when restoring a saved session, resuming the app, or refreshing its UI. This avoids sending security emails for routine app resumes.
- The Firestore rules allow the owner to create only a server-timestamped event; clients cannot read, update or delete login events. The private Apps Script processes and deletes them after sending the user-only security email.

## Guest and signed-in data rules

- Guest: task and reminder schedules remain on this device only. No email is sent.
- Signed in: the app schedules the same local notifications on this device. The email scheduler separately sends the six email milestones if the user has enabled email reminders.
- Local notification scheduling is not dependent on cloud sync; it must continue offline.
