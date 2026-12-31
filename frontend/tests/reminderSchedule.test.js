import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTaskReminderSchedule, TASK_REMINDER_MILESTONES } from '../src/utils/reminderSchedule.js';

const baseTask = {
  id: 'task-123',
  title: 'Submit assignment',
  priority: 'very-important',
  completed: false,
  dueDate: '2027-01-02',
  dueTime: '12:00',
};

test('Very Important tasks receive six local reminder milestones when all are still in the future', () => {
  const schedule = buildTaskReminderSchedule(baseTask, new Date('2027-01-02T08:00:00'));
  assert.equal(schedule.length, 6);
  assert.deepEqual(schedule.map((item) => item.label), ['2 hours', '1 hour', '30 minutes', '10 minutes', '5 minutes', '1 minute']);
  assert.deepEqual(TASK_REMINDER_MILESTONES.map((item) => item.minutesBefore), [120, 60, 30, 10, 5, 1]);
});

test('completed and non-Very-Important tasks do not schedule reminders', () => {
  assert.deepEqual(buildTaskReminderSchedule({ ...baseTask, completed: true }, new Date('2027-01-02T08:00:00')), []);
  assert.deepEqual(buildTaskReminderSchedule({ ...baseTask, priority: 'high' }, new Date('2027-01-02T08:00:00')), []);
});

test('only remaining future milestones are scheduled for a task created shortly before it is due', () => {
  const schedule = buildTaskReminderSchedule(baseTask, new Date('2027-01-02T11:45:00'));
  assert.deepEqual(schedule.map((item) => item.label), ['10 minutes', '5 minutes', '1 minute']);
});

test('notification IDs remain stable for the same task and milestone', () => {
  const first = buildTaskReminderSchedule(baseTask, new Date('2027-01-02T08:00:00'));
  const second = buildTaskReminderSchedule(baseTask, new Date('2027-01-02T08:05:00'));
  assert.deepEqual(first.map((item) => item.id), second.map((item) => item.id));
});

test('invalid due dates or times do not create device notifications', () => {
  assert.deepEqual(buildTaskReminderSchedule({ ...baseTask, dueDate: '2027-13-45' }, new Date('2027-01-02T08:00:00')), []);
  assert.deepEqual(buildTaskReminderSchedule({ ...baseTask, dueTime: '29:80' }, new Date('2027-01-02T08:00:00')), []);
});
