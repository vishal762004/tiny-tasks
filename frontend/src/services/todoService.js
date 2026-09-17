// Keep all HTTP details in one place so UI components only call task-specific functions.
async function request(url, options = {}) {
  const response = await fetch(url, {
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
    },
    ...options,
  });

  if (!response.ok) {
    let message = 'Something went wrong.';
    try {
      const data = await response.json();
      message = data.error || data.message || message;
    } catch {
      // Keep the default message when the server did not send JSON.
    }
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  if (response.status === 204) return null;
  return response.json();
}

// Fetch tasks with optional search and status filters.
// Fetch one task when the editor needs the latest server data.
export function getTodos({ search = '', status = 'active' } = {}) {
  const params = new URLSearchParams();
  if (search.trim()) params.set('search', search.trim());
  if (status && status !== 'all') params.set('status', status);
  const query = params.toString();
  return request(`/api/todos${query ? `?${query}` : ''}`);
}

// Fetch one task when the editor needs the latest server data.
export function getTodo(id) {
  return request(`/api/todos/${id}`);
}

// Fetch dashboard totals such as active, completed, and overdue tasks.
export function getStats() {
  return request('/api/todos/stats');
}

// Fetch the newest tasks for the dashboard's recent section.
export function getRecentTodos(limit = 4) {
  return request(`/api/todos/recent?limit=${limit}`);
}

// Create a new task.
export function createTodo(data) {
  return request('/api/todos', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

// Update only the fields supplied by the caller.
export function updateTodo(id, data) {
  return request(`/api/todos/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

// Delete one task by id.
export function deleteTodo(id) {
  return request(`/api/todos/${id}`, { method: 'DELETE' });
}

// Delete all completed tasks.
export function clearCompletedTodos() {
  return request('/api/todos/completed', { method: 'DELETE' });
}
