# Tiny Tasks 2.3.23.10 — Reminder milestone extension

## Changes

- Added 5-minute and 1-minute pre-due reminder milestones for Very Important tasks, bringing the schedule from four to six milestones.
- Updated the Apps Script trigger installer to use a one-minute cadence so the final one-minute milestone can be checked in time. Registration and sign-in notifications remain on their original five-minute processing cadence. Existing installed triggers are not changed by replacing this source file; the installer must be deliberately run to replace the existing trigger.
- Added per-milestone timing windows for the final two reminders to prevent the 5-minute and 1-minute messages from being bundled at the same run. Apps Script trigger execution remains approximate.
- Added a just-in-time Firestore recheck immediately before each reminder email. Completed/deleted tasks, changed due schedules or priorities, changed email addresses, and disabled reminder consent suppress the pending email.
- Extended the shared local notification schedule and native-app reminder documentation to six milestones.

## Safety and deployment boundary

- No Apps Script source was deployed and no live trigger was replaced by this package.
- No production emails were sent, and no production Firestore data was changed.
- Existing four-milestone sent-state fields remain unchanged. New milestones use separate state fields.
- The final Firestore eligibility read substantially reduces the race between completing a task and a reminder send. Apps Script MailApp and a concurrent Firestore task update are not one atomic transaction, so absolute cancellation after the final read cannot be guaranteed if completion and provider send occur at exactly the same time.

## Validation

- Frontend tests: 123/123 passed in the preparation environment.
- Apps Script source syntax check passed.

- Focused source tests cover six milestones, completion checks, and one-minute trigger configuration.
- A one-minute trigger can produce up to 1,440 executions per day. For consumer Apps Script accounts, Google currently documents a 90-minute/day total trigger runtime quota; monitor actual execution duration and quota usage before relying on this cadence.
- Full Windows verification and a controlled real-email delivery test remain required before applying the Apps Script update to production.
