import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const script = await readFile(new URL('../../email-reminders/Code.gs', import.meta.url), 'utf8');

function createScriptContext() {
  const context = vm.createContext({
    console: { log() {}, error() {} },
    Date,
    encodeURIComponent,
    isNaN,
  });
  vm.runInContext(script, context, { filename: 'Code.gs' });
  return context;
}

test('a task completed after the initial scan fails the final pre-send eligibility check', () => {
  const context = createScriptContext();
  const reads = [];
  context.getDocument_ = (path) => {
    reads.push(path);
    if (path === 'users/user-1') {
      return {
        fields: {
          email: { stringValue: 'test@example.com' },
          emailVerified: { booleanValue: true },
          emailRemindersEnabled: { booleanValue: true },
          emailRemindersConsentAt: { timestampValue: '2026-12-30T10:00:00.000Z' },
        },
      };
    }
    if (path === 'users/user-1/tasks/task-1') {
      return {
        fields: {
          priority: { stringValue: 'very-important' },
          completed: { booleanValue: true },
          dueDate: { stringValue: '2026-12-31' },
          dueTime: { stringValue: '12:00' },
        },
      };
    }
    return null;
  };

  const eligible = context.isTaskReminderStillEligibleForSend_(
    'user-1',
    'task-1',
    '2026-12-31T12:00',
    'test@example.com',
  );

  assert.equal(eligible, false);
  assert.deepEqual(reads, ['users/user-1', 'users/user-1/tasks/task-1']);
});

test('a failed final eligibility check prevents MailApp send and releases its sending claim', () => {
  const context = createScriptContext();
  let sendCount = 0;
  const patches = [];
  context.getDocument_ = () => null;
  context.fields_ = (value) => value || {};
  context.canSendEmail_ = () => true;
  context.Utilities = { getUuid: () => 'attempt-1' };
  context.patchDocumentFields_ = (path, values) => patches.push({ path, values });
  context.sendEmail_ = () => {
    sendCount += 1;
    return true;
  };

  const sent = context.sendTrackedEmail_({ sent: 0 }, {
    statePath: 'users/user-1/reminderState/task-1',
    sentField: 'sentOneMinuteScheduleKey',
    sentValue: '2026-12-31T12:00',
    sentAtField: 'sentOneMinuteScheduleKeyAt',
    sendingField: 'sentOneMinuteScheduleKeySendingAt',
    attemptField: 'sentOneMinuteScheduleKeyAttemptId',
    recipient: 'test@example.com',
    subject: 'Reminder',
    body: 'Task due soon',
    preSendCheck: () => false,
  });

  assert.equal(sent, false);
  assert.equal(sendCount, 0, 'the email provider must not be called');
  assert.equal(patches.length, 2, 'claim is written then cleared');
  assert.deepEqual(JSON.parse(JSON.stringify(patches[1].values)), {
    sentOneMinuteScheduleKeySendingAt: { nullValue: null },
    sentOneMinuteScheduleKeyAttemptId: { nullValue: null },
  });
});
