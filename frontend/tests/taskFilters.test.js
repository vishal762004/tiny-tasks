import test from 'node:test';
import assert from 'node:assert/strict';
import { filterTaskPage } from '../src/utils/taskFilters.js';

const tasks = [
  { id: '1', title: 'Write report', description: 'Quarterly results', completed: false },
  { id: '2', title: 'Read a book', description: 'Personal time', completed: true },
  { id: '3', title: 'Prepare report', description: 'Client notes', completed: false },
];

test('filters active, completed, and all task states', () => {
  assert.deepEqual(filterTaskPage(tasks).map((task) => task.id), ['1', '3']);
  assert.deepEqual(filterTaskPage(tasks, { status: 'completed' }).map((task) => task.id), ['2']);
  assert.deepEqual(filterTaskPage(tasks, { status: 'all' }).map((task) => task.id), ['1', '2', '3']);
});

test('search is trimmed and case-insensitive across title and description', () => {
  assert.deepEqual(filterTaskPage(tasks, { status: 'all', search: '  QUARTERLY  ' }).map((task) => task.id), ['1']);
  assert.deepEqual(filterTaskPage(tasks, { status: 'all', search: 'book' }).map((task) => task.id), ['2']);
});

test('returns an empty array for malformed page data or an unmatched query', () => {
  assert.deepEqual(filterTaskPage(null), []);
  assert.deepEqual(filterTaskPage([null, undefined, 'invalid']), []);
  assert.deepEqual(filterTaskPage(tasks, { status: 'all', search: 'not present' }), []);
});

test('filters a large page without losing the matching item', () => {
  const largePage = Array.from({ length: 25_000 }, (_, index) => ({
    id: String(index),
    title: `Task ${index}`,
    description: index === 24_999 ? 'needle at the end' : '',
    completed: index % 2 === 0,
  }));
  assert.deepEqual(
    filterTaskPage(largePage, { status: 'all', search: 'needle' }).map((task) => task.id),
    ['24999'],
  );
});


test('filters overdue tasks using the supplied local clock and excludes completed tasks', () => {
  const now = new Date(2026, 11, 30, 12, 0);
  const datedTasks = [
    { id: 'past', title: 'Past date', dueDate: '2026-12-29', completed: false },
    { id: 'today-past-time', title: 'Past time', dueDate: '2026-12-30', dueTime: '11:00', completed: false },
    { id: 'today-future-time', title: 'Future time', dueDate: '2026-12-30', dueTime: '13:00', completed: false },
    { id: 'today-no-time', title: 'Today all day', dueDate: '2026-12-30', completed: false },
    { id: 'completed-past', title: 'Already done', dueDate: '2026-12-29', completed: true },
  ];

  assert.deepEqual(
    filterTaskPage(datedTasks, { status: 'overdue', now }).map((task) => task.id),
    ['past', 'today-past-time'],
  );
});
