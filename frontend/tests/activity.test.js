import test from 'node:test';
import assert from 'node:assert/strict';
import { latestCompletedActivities, mergeCompletedActivities } from '../src/utils/activity.js';

const entry = (id, action, minute) => ({ id, action, title: `Task ${id}`, createdAt: `2026-12-12T00:${String(minute).padStart(2, '0')}:00.000Z` });

test('shows only the six newest completed task events', () => {
  const events = [
    entry('a', 'created', 1), entry('b', 'completed', 2), entry('c', 'deleted', 3),
    entry('d', 'completed', 4), entry('e', 'reopened', 5), entry('f', 'completed', 6),
    entry('g', 'completed', 7), entry('h', 'completed', 8), entry('i', 'completed', 9),
    entry('j', 'completed', 10), entry('k', 'completed', 11),
  ];
  assert.deepEqual(latestCompletedActivities(events).map((item) => item.id), ['k', 'j', 'i', 'h', 'g', 'f']);
});

test('returns an empty list when no task has been completed', () => {
  assert.deepEqual(latestCompletedActivities([entry('a', 'created', 1), entry('b', 'deleted', 2)]), []);
});

test('ignores malformed activity records and caps the requested history', () => {
  const records = [
    entry('a', 'completed', 1),
    { id: 'bad-date', action: 'completed', title: 'Bad date', createdAt: 'not-a-date' },
    entry('b', 'completed', 2),
  ];
  assert.deepEqual(latestCompletedActivities(records, 99).map((item) => item.id), ['b', 'a']);
  assert.deepEqual(latestCompletedActivities(records, 0), []);
  assert.deepEqual(latestCompletedActivities(null), []);
});

test('selects the newest six from a large activity history', () => {
  const events = Array.from({ length: 10_000 }, (_, index) => ({
    id: String(index),
    action: 'completed',
    title: `Task ${index}`,
    createdAt: new Date(Date.UTC(2026, 0, 1, 0, index)).toISOString(),
  }));
  assert.deepEqual(
    latestCompletedActivities(events).map((item) => item.id),
    ['9999', '9998', '9997', '9996', '9995', '9994'],
  );
});


test('merges activity events with completed tasks and removes duplicate task entries', () => {
  const merged = mergeCompletedActivities(
    [{ id: 'event-1', taskId: 'task-1', action: 'completed', title: 'First', createdAt: '2026-12-20T10:00:00.000Z' }],
    [
      { id: 'task-1', title: 'First', completedAt: '2026-12-20T10:00:00.000Z' },
      { id: 'task-2', title: 'Second', completedAt: '2026-12-21T10:00:00.000Z' },
    ],
    6,
  );

  assert.equal(merged.length, 2);
  assert.deepEqual(merged.map((item) => item.taskId), ['task-2', 'task-1']);
  assert.equal(merged[1].id, 'event-1');
});

test('uses a completed task timestamp fallback when completedAt is absent', () => {
  const merged = mergeCompletedActivities([], [{
    id: 'task-3', title: 'Legacy completed task', completedAt: null,
    updatedAt: '2026-12-22T10:00:00.000Z',
  }]);
  assert.equal(merged.length, 1);
  assert.equal(merged[0].createdAt, '2026-12-22T10:00:00.000Z');
});
