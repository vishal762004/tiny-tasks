export function latestCompletedActivities(activities = [], limit = 6) {
  if (!Array.isArray(activities)) return [];
  const requestedLimit = Number(limit);
  const safeLimit = Number.isFinite(requestedLimit)
    ? Math.min(Math.max(Math.trunc(requestedLimit), 0), 6)
    : 6;
  if (safeLimit === 0) return [];

  return activities
    .filter((item) => item?.action === 'completed' && Number.isFinite(Date.parse(item.createdAt)))
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, safeLimit);
}


export function mergeCompletedActivities(activityRecords = [], completedTasks = [], limit = 6) {
  const newestByTask = new Map();
  const add = (item) => {
    if (item?.action !== 'completed' || !Number.isFinite(Date.parse(item.createdAt))) return;
    const key = String(item.taskId || item.id || `${item.title}-${item.createdAt}`);
    const current = newestByTask.get(key);
    if (!current || Date.parse(item.createdAt) > Date.parse(current.createdAt)) {
      newestByTask.set(key, item);
    }
  };

  activityRecords.forEach(add);
  completedTasks.forEach((task) => add({
    id: `task-${task.id}`,
    taskId: task.id,
    action: 'completed',
    title: task.title,
    createdAt: task.completedAt || task.updatedAt || task.createdAt,
  }));

  return latestCompletedActivities([...newestByTask.values()], limit);
}
