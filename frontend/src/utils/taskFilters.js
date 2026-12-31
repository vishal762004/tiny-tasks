import { isTaskOverdue } from './taskTime.js';

export function filterTaskPage(todos, { search = '', status = 'active', now = new Date() } = {}) {
  const normalizedSearch = String(search ?? '').trim().toLocaleLowerCase();
  const taskList = Array.isArray(todos) ? todos : [];

  return taskList.filter((todo) => {
    if (!todo || typeof todo !== 'object') return false;

    const matchesStatus = status === 'all'
      || (status === 'completed'
        ? todo.completed === true
        : status === 'overdue'
          ? isTaskOverdue(todo, now)
          : todo.completed !== true);

    const haystack = `${todo.title || ''} ${todo.description || ''}`.toLocaleLowerCase();
    return matchesStatus && (!normalizedSearch || haystack.includes(normalizedSearch));
  });
}
