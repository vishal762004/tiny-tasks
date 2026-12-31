export const TASK_PRIORITIES = Object.freeze(['low', 'medium', 'high', 'very-important']);

export const TASK_PRIORITY_LABELS = Object.freeze({
  low: 'Low lift',
  medium: 'Worth doing',
  high: 'Important',
  'very-important': 'Very Important',
});

export function isValidTaskPriority(value) {
  return TASK_PRIORITIES.includes(value);
}
