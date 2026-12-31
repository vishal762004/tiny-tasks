export const TASK_REMINDER_MILESTONES = Object.freeze([
  { key: 'two-hours', label: '2 hours', minutesBefore: 120 },
  { key: 'one-hour', label: '1 hour', minutesBefore: 60 },
  { key: 'thirty-minutes', label: '30 minutes', minutesBefore: 30 },
  { key: 'ten-minutes', label: '10 minutes', minutesBefore: 10 },
  { key: 'five-minutes', label: '5 minutes', minutesBefore: 5 },
  { key: 'one-minute', label: '1 minute', minutesBefore: 1 },
]);

function stableNotificationId(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) || 1;
}

/**
 * Builds the local notification schedule shared by the future Android and Windows clients.
 * `now` is injectable so all timing rules can be tested without waiting for real time.
 */
export function buildTaskReminderSchedule(task, now = new Date()) {
  if (!task || task.priority !== 'very-important' || task.completed === true || !task.id) return [];

  const dueDate = String(task.dueDate || '');
  const dueTime = String(task.dueTime || '09:00');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate) || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(dueTime)) return [];

  const [year, month, day] = dueDate.split('-').map(Number);
  const [hour, minute] = dueTime.split(':').map(Number);
  const dueAt = new Date(year, month - 1, day, hour, minute, 0, 0);
  if (!Number.isFinite(dueAt.getTime())
    || dueAt.getFullYear() !== year
    || dueAt.getMonth() !== month - 1
    || dueAt.getDate() !== day
    || dueAt.getHours() !== hour
    || dueAt.getMinutes() !== minute) return [];
  const nowMs = now instanceof Date ? now.getTime() : Number(now);
  if (!Number.isFinite(nowMs)) return [];

  const title = String(task.title || 'Very Important task').slice(0, 160);
  return TASK_REMINDER_MILESTONES
    .map((milestone) => {
      const scheduledAt = new Date(dueAt.getTime() - milestone.minutesBefore * 60_000);
      const notificationId = stableNotificationId(`${task.id}:${milestone.key}`);
      return {
        id: notificationId,
        taskId: String(task.id),
        milestone: milestone.key,
        label: milestone.label,
        title: 'Tiny Tasks reminder',
        body: `${title} is due in ${milestone.label}.`,
        scheduledAt,
      };
    })
    .filter((reminder) => reminder.scheduledAt.getTime() > nowMs);
}
