import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const script = await readFile(new URL('../../email-reminders/Code.gs', import.meta.url), 'utf8');
const setup = await readFile(new URL('../../email-reminders/SETUP.md', import.meta.url), 'utf8');
const manifest = await readFile(new URL('../../email-reminders/appsscript.json', import.meta.url), 'utf8');
const authContext = await readFile(new URL('../src/auth/AuthContext.jsx', import.meta.url), 'utf8');

test('new verified accounts receive one welcome email and one admin registration alert', () => {
  assert.match(script, /welcomeSentAt/);
  assert.match(script, /adminNotifiedAt/);
  assert.match(script, /New Tiny Tasks registration/);
  assert.match(script, /Welcome to Tiny Tasks/);
  assert.match(script, /initialLoginSuppressionDoneAt/);
  assert.match(script, /TINY_TASKS_NOTIFICATION_BASELINE_AT/);
  assert.match(script, /authCreatedAt \|\| profile\.createdAt/);
  assert.match(script, /suppressInitialLoginEvent_\(uid, statePath\)/);
  assert.match(script, /Before activation, run initializeTinyTasksRegistrationNotificationBaseline once to mark existing users/);
  assert.match(script, /LockService\.getScriptLock/);
  const suppressAt = script.indexOf('suppressInitialLoginEvent_(uid, statePath)');
  const adminAt = script.indexOf("if (!stateFields.adminNotifiedAt)", suppressAt);
  assert.ok(suppressAt > -1 && adminAt > suppressAt, 'suppress the first login event immediately after welcome delivery, even if admin delivery is delayed');
});

test('existing explicit sign-ins queue a user-only security email, not an admin registration alert', () => {
  assert.match(authContext, /recordSuccessfulSignIn/);
  assert.match(authContext, /authCreatedAt: firebaseUser\.metadata\?\.creationTime/);
  assert.match(authContext, /collection\(firestoreDb, 'users', firebaseUser\.uid, 'loginEvents'\)/);
  const restorationHandler = authContext.slice(authContext.indexOf('onAuthStateChanged('), authContext.indexOf('const register ='));
  assert.doesNotMatch(restorationHandler, /recordSuccessfulSignIn/);
  assert.match(authContext.slice(authContext.indexOf('const login ='), authContext.indexOf('const googleLogin =')), /recordSuccessfulSignIn/);
  assert.match(authContext.slice(authContext.indexOf('const googleLogin ='), authContext.indexOf('const resendVerification =')), /recordSuccessfulSignIn/);
  assert.match(script, /sendTinyTasksExistingSignInNotifications_/);
  assert.match(script, /New sign-in to your Tiny Tasks account/);
  assert.match(script, /CONFIG\.ADMIN_EMAIL/);
});

test('existing profiles can be baselined before the registration notification scheduler starts', () => {
  assert.match(script, /initializeTinyTasksRegistrationNotificationBaseline/);
  assert.match(setup, /run `initializeTinyTasksRegistrationNotificationBaseline` exactly once/);
});

test('new user notification waits for verified profile creation after sign-in', () => {
  assert.match(setup, /after the user's first successful sign-in/);
  assert.match(setup, /not an immediate Firebase Auth webhook/);
});

test('Very Important task email reminders include six pre-due milestones', () => {
  assert.match(script, /minutesBefore: 120, label: '2 hours'/);
  assert.match(script, /minutesBefore: 60, label: '1 hour'/);
  assert.match(script, /minutesBefore: 30, label: '30 minutes'/);
  assert.match(script, /minutesBefore: 10, label: '10 minutes', graceMinutes: 5/);
  assert.match(script, /minutesBefore: 5, label: '5 minutes', graceMinutes: 4/);
  assert.match(script, /minutesBefore: 1, label: '1 minute', graceMinutes: 1/);
  assert.match(script, /REMINDER_GRACE_MINUTES: 10/);
  assert.match(script, /task\.priority !== 'very-important'/);
  assert.match(script, /remainingMs <= 0/);
  assert.match(script, /function isTaskReminderStillEligibleForSend_/);
  assert.match(script, /preSendCheck: function \(\) \{/);
  assert.match(script, /task\.completed === true/);
  assert.match(script, /getDocument_\(\s*userDocumentPath_\(uid, 'tasks\/' \+ encodeURIComponent\(taskId\)\)/);
});

test('email sending uses MailApp with a daily quota guard and per-run cap', () => {
  assert.match(script, /MailApp\.getRemainingDailyQuota\(\)/);
  assert.match(script, /MailApp\.sendEmail\(/);
  assert.match(script, /function sendTinyTasksTestEmail\(\)/);
  assert.match(script, /MAX_EMAILS_PER_RUN: 10/);
  assert.match(script, /DAILY_QUOTA_RESERVE: 10/);
  assert.doesNotMatch(script, /GmailApp\.sendEmail/);
  assert.match(manifest, /script\.send_mail/);
  assert.doesNotMatch(manifest, /gmail\.send/);
});

test('email reminders respect the account preference and avoid duplicate sends per due-time version', () => {
  assert.match(script, /profile\.emailRemindersEnabled !== true/);
  assert.match(script, /!profile\.emailRemindersConsentAt/);
  assert.match(script, /sentTwoHoursScheduleKey/);
  assert.match(script, /sentOneHourScheduleKey/);
  assert.match(script, /sentThirtyMinutesScheduleKey/);
  assert.match(script, /sentTenMinutesScheduleKey/);
  assert.match(script, /sentFiveMinutesScheduleKey/);
  assert.match(script, /sentOneMinuteScheduleKey/);
});

test('scheduler cadence and email limitations are accurately documented', () => {
  assert.match(script, /everyMinutes\(1\)/);
  assert.match(setup, /one-minute time trigger/);
  assert.match(setup, /100 email recipients per day/);
  assert.match(setup, /six email recipients/);
});
