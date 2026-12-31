# Stage 3 — Reminder milestone extension report

## Implemented in this source package

1. Email reminder milestones are now 2 hours, 1 hour, 30 minutes, 10 minutes, 5 minutes and 1 minute before due time.
2. The Apps Script trigger installer now configures a one-minute trigger, required for the one-minute milestone. Registration and sign-in notifications remain on their original five-minute processing cadence; task reminders are checked every minute.
3. The 10-minute, 5-minute and 1-minute milestones have non-overlapping eligibility windows to avoid bundling short-lead reminders together.
4. Every email reminder now performs a final Firestore read of the user profile and task immediately before sending. Completion, deletion, due schedule changes, priority changes, opt-out, verification ineligibility, or an email address change suppresses that send.
5. The shared local reminder policy and native application instructions also use six milestones.

## Production safety

This package does not update the already-installed Google Apps Script project or its existing trigger. It does not send email, alter production Firestore, or deploy website code. Applying the new behaviour requires a deliberate update of the Apps Script `Code.gs` followed by running `installTinyTasksReminderTrigger` once; that installer replaces the existing reminder trigger with exactly one one-minute trigger.

The one-minute trigger is approximate. It can run up to 1,440 times per day; consumer Apps Script accounts currently have a 90-minute/day total trigger runtime quota, so execution duration must be monitored. Google may change quotas. Apps Script may delay executions. The final task/profile read reduces the chance of sending after a user completes a task, but MailApp send and a simultaneous Firestore completion write cannot be made atomic.

## Validation completed in the preparation environment

- Frontend suite: 123/123 passed.
- Apps Script `Code.gs` JavaScript syntax check: passed.
- The two new regression tests verify that a completed task fails the final live eligibility read and that a failed guard prevents the email provider call while releasing the sending claim.

## Validation to run in the project owner environment

- `npm ci`
- `npm run verify:all`
- Manual check of task completion before each milestone, especially 5-minute and 1-minute windows.
- Controlled real-email test to an explicitly opted-in test account after the user approves production testing.
