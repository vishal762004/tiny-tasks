import test from 'node:test';
import assert from 'node:assert/strict';
import { isValidTaskPriority, TASK_PRIORITY_LABELS } from '../src/utils/taskPriority.js';

test('accepts the four supported task priorities', () => {
  for (const priority of ['low', 'medium', 'high', 'very-important']) {
    assert.equal(isValidTaskPriority(priority), true);
  }
});

test('rejects unknown or malformed priorities', () => {
  for (const priority of ['', 'urgent', 'Very Important', null, undefined]) {
    assert.equal(isValidTaskPriority(priority), false);
  }
});

test('has a user-facing label for every supported priority', () => {
  for (const priority of ['low', 'medium', 'high', 'very-important']) {
    assert.equal(typeof TASK_PRIORITY_LABELS[priority], 'string');
    assert.ok(TASK_PRIORITY_LABELS[priority].length > 0);
  }
});
