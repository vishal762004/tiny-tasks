import { getLocalDateString, isValidDateOnly } from './dateOnly.js';

export function isValidTaskTime(value) {
  return value === null || value === undefined || value === ''
    || (typeof value === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value));
}

export function formatTaskTime(value, locale) {
  if (!isValidTaskTime(value) || !value) return '';
  const [hours, minutes] = value.split(':').map(Number);
  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString(locale, {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function getLocalTimeString(date = new Date()) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new TypeError('A valid Date instance is required.');
  }

  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

/**
 * A date-only task is due at the end of its due date. A task with an explicit
 * due time becomes overdue only after that local time has passed.
 */
export function isTaskOverdue(todo, now = new Date()) {
  if (!todo || typeof todo !== 'object' || todo.completed === true) return false;
  if (!(now instanceof Date) || Number.isNaN(now.getTime())) return false;
  if (!isValidDateOnly(todo.dueDate)) return false;

  const today = getLocalDateString(now);
  if (todo.dueDate < today) return true;
  if (todo.dueDate > today || !todo.dueTime) return false;
  if (!isValidTaskTime(todo.dueTime)) return false;

  const [hours, minutes] = todo.dueTime.split(':').map(Number);
  const dueAt = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    hours,
    minutes,
    0,
    0,
  );

  return dueAt.getTime() < now.getTime();
}
