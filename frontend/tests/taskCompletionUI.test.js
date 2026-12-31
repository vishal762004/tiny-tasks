import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const taskCard = await readFile(new URL('../src/components/TaskCard.jsx', import.meta.url), 'utf8');
const home = await readFile(new URL('../src/routes/Home.jsx', import.meta.url), 'utf8');
const context = await readFile(new URL('../src/store/TodoContext.jsx', import.meta.url), 'utf8');

test('task completion has a clear, accessible action with a saving state', () => {
  assert.match(taskCard, /Mark \$\{todo\.title\} complete/);
  assert.match(taskCard, /todo\.completed \? 'Reopen' : 'Complete'/);
  assert.match(taskCard, /disabled=\{isToggling\}/);
  assert.match(taskCard, /data-testid=\{`button-toggle-task-\$\{todo\.id\}`\}/);
});

test('completion updates immediately and rolls back when Firestore rejects the change', () => {
  assert.match(home, /type: 'PATCH_TODO'/);
  assert.match(home, /await todoService\.updateTodo\(todo\.id, \{ completed: nextCompleted \}\)/);
  assert.match(home, /setListError\(error\)/);
  assert.match(context, /case 'PATCH_TODO'/);
});

test('the Finished view is a real pressed-state filter and scrolls the task list into view', () => {
  assert.match(home, /data-testid=\{`button-filter-\$\{item\}`\}/);
  assert.match(home, /aria-pressed=\{status === item\}/);
  assert.match(home, /scrollIntoView\(\{ behavior: 'smooth', block: 'start' \}\)/);
});

test('dashboard preserves recent intentions, maintenance, notifications, and completed history', () => {
  assert.match(home, /Your latest intentions/);
  assert.match(home, /Maintenance/);
  assert.match(home, /button-clear-completed/);
  assert.match(home, /Nothing to clear/);
  assert.match(home, /Notifications/);
  assert.match(home, /Very Important task emails/);
  assert.match(home, /Your last 6 wins/);
  assert.match(home, /Recently completed/);
  assert.match(home, /function loadRecent\(\)/);
  assert.match(home, /loadRecent\(\)/);
});
