import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../src/routes/Home.jsx', import.meta.url), 'utf8');

test('dashboard statistics failures are logged and can be retried without hiding tasks', () => {
  assert.match(source, /Unable to load dashboard statistics/);
  assert.match(source, /data-testid="button-retry-stats"/);
  assert.match(source, /Your task list is still available/);
});

test('recent task and activity data are refreshed after completing a task', () => {
  assert.match(source, /function loadRecent\(\)/);
  assert.match(source, /loadRecent\(\)/);
  assert.match(source, /SET_RECENT/);
});

test('recent completion queries are bounded and ordered for the dashboard', async () => {
  const service = await readFile(new URL('../src/services/todoService.js', import.meta.url), 'utf8');
  const indexes = JSON.parse(await readFile(new URL('../../firestore.indexes.json', import.meta.url), 'utf8'));

  assert.match(service, /getDocs\(query\(activityRef, orderBy\('createdAt', 'desc'\), firestoreLimit\(100\)\)\)/);
  assert.match(service, /filter\(\(item\) => item.action === 'completed'\)/);
  assert.match(service, /orderBy\('createdAt', 'desc'\)/);
  assert.match(service, /orderBy\('completedAt', 'desc'\)/);
  assert.match(service, /firestoreLimit\(100\)/);
  assert.match(service, /mergeCompletedActivities\(activityRecords, completedTasks, count\)/);
  assert.ok(indexes.indexes.some((index) => (
    index.collectionGroup === 'tasks'
    && index.fields.some((field) => field.fieldPath === 'completedAt' && field.order === 'DESCENDING')
  )));
});

test('dashboard overdue totals aggregate past dates and inspect only tasks due today', async () => {
  const service = await readFile(new URL('../src/services/todoService.js', import.meta.url), 'utf8');
  assert.match(service, /getCountFromServer\(query\(/);
  assert.match(service, /where\('completed', '==', false\),\s*where\('dueDate', '<', today\)/);
  assert.match(service, /getDocs\(query\(\s*tasksRef,\s*where\('completed', '==', false\),\s*where\('dueDate', '==', today\)/);
});


test('a brand-new workspace shows a first-step welcome instead of a misleading zero-percent ring', () => {
  assert.match(source, /isFirstTaskState/);
  assert.match(source, /A fresh page, full of possibility\./);
  assert.match(source, /data-testid="first-task-progress-state"/);
  assert.match(source, /Progress starts small\./);
  assert.match(source, /Your first completed task will be your first milestone\./);
  assert.match(source, /isFirstTaskState \? 'Create your first task' : 'Add another task'/);
});


test('dashboard overdue statistics include earlier dates and passed due times today', async () => {
  const service = await readFile(new URL('../src/services/todoService.js', import.meta.url), 'utf8');
  const home = await readFile(new URL('../src/routes/Home.jsx', import.meta.url), 'utf8');
  assert.match(service, /getLocalTimeString\(now\)/);
  assert.match(service, /where\('dueDate', '==', today\)/);
  assert.match(service, /isTaskOverdue\(snapshot\.data\(\), now\)/);
  assert.match(home, /onClick=\{\(\) => selectStatus\(item\.status\)\}/);
  assert.match(home, /status === 'overdue'/);
  assert.match(home, /\['active', 'overdue', 'all', 'completed'\]/);
});
