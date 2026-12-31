import test from 'node:test';
import assert from 'node:assert/strict';
import { formatTaskTime, getLocalTimeString, isTaskOverdue, isValidTaskTime } from '../src/utils/taskTime.js';

test('accepts optional and valid 24-hour task times', () => {
  for (const value of [null, undefined, '', '00:00', '08:00', '13:45', '23:59']) {
    assert.equal(isValidTaskTime(value), true, String(value));
  }
});

test('rejects malformed or impossible task times', () => {
  for (const value of ['8:00', '24:00', '12:60', 'morning', '2026-12-12', 800]) {
    assert.equal(isValidTaskTime(value), false, String(value));
  }
});

test('formats an exact task time for display', () => {
  assert.equal(formatTaskTime('08:00', 'en-US'), '8:00 AM');
  assert.equal(formatTaskTime('20:30', 'en-US'), '8:30 PM');
  assert.equal(formatTaskTime(null), '');
});


test('formats local time as a stable 24-hour value for Firestore comparisons', () => {
  const now = new Date(2026, 11, 30, 9, 7, 45);
  assert.equal(getLocalTimeString(now), '09:07');
});

test('date-only tasks become overdue after their due date ends', () => {
  const now = new Date(2026, 11, 30, 0, 1);
  assert.equal(isTaskOverdue({ dueDate: '2026-12-29', completed: false }, now), true);
  assert.equal(isTaskOverdue({ dueDate: '2026-12-30', completed: false }, now), false);
  assert.equal(isTaskOverdue({ dueDate: '2026-12-31', completed: false }, now), false);
});

test('tasks with a due time become overdue only after that local time has passed', () => {
  const beforeDueTime = new Date(2026, 11, 30, 9, 29, 59);
  const atDueTime = new Date(2026, 11, 30, 9, 30, 0);
  const afterDueTime = new Date(2026, 11, 30, 9, 30, 1);
  const task = { dueDate: '2026-12-30', dueTime: '09:30', completed: false };

  assert.equal(isTaskOverdue(task, beforeDueTime), false);
  assert.equal(isTaskOverdue(task, atDueTime), false);
  assert.equal(isTaskOverdue(task, afterDueTime), true);
});

test('completed tasks and invalid due values are never classified as overdue', () => {
  const now = new Date(2026, 11, 30, 10, 0);
  assert.equal(isTaskOverdue({ dueDate: '2026-12-29', completed: true }, now), false);
  assert.equal(isTaskOverdue({ dueDate: '2026-02-30', completed: false }, now), false);
  assert.equal(isTaskOverdue({ dueDate: '2026-12-30', dueTime: '25:00', completed: false }, now), false);
});
