const pool = require('../utils/database');

// Keep the API field names consistent even though PostgreSQL uses snake_case.
const TODO_COLUMNS = `
  id,
  title,
  description,
  priority,
  due_date::text AS "dueDate",
  completed,
  completed_at AS "completedAt",
  created_at AS "createdAt",
  updated_at AS "updatedAt"
`;

// Build the filtered list query with parameterized values to avoid SQL injection.
async function getAllTodos({ search = '', status = 'all' } = {}) {
  const values = [];
  const conditions = [];

  if (status === 'active') conditions.push('completed = false');
  if (status === 'completed') conditions.push('completed = true');

  if (search) {
    values.push(`%${search}%`);
    conditions.push(`(title ILIKE $${values.length} OR description ILIKE $${values.length})`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const result = await pool.query(
    `SELECT ${TODO_COLUMNS} FROM todos ${where} ORDER BY completed ASC, created_at DESC`,
    values,
  );
  return result.rows;
}

// Fetch a single task by its numeric id.
async function getTodoById(id) {
  const result = await pool.query(
    `SELECT ${TODO_COLUMNS} FROM todos WHERE id = $1`,
    [id],
  );
  return result.rows[0];
}

// Insert a task and return the database-generated fields.
async function createTodo({ title, description, priority, dueDate }) {
  const result = await pool.query(
    `INSERT INTO todos (title, description, priority, due_date)
     VALUES ($1, $2, $3, $4)
     RETURNING ${TODO_COLUMNS}`,
    [title, description || null, priority || 'medium', dueDate || null],
  );
  return result.rows[0];
}

// Merge the partial update with the current row, then save the complete task.
async function updateTodo(id, data) {
  const current = await getTodoById(id);
  if (!current) return null;

  const next = {
    title: data.title ?? current.title,
    description: data.description ?? current.description,
    priority: data.priority ?? current.priority,
    dueDate: data.dueDate ?? current.dueDate,
    completed: data.completed ?? current.completed,
  };

  const completedAt = next.completed ? current.completedAt || new Date() : null;

  const result = await pool.query(
    `UPDATE todos
     SET title = $1,
         description = $2,
         priority = $3,
         due_date = $4,
         completed = $5,
         completed_at = $6,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = $7
     RETURNING ${TODO_COLUMNS}`,
    [next.title, next.description || null, next.priority, next.dueDate || null, next.completed, completedAt, id],
  );

  return result.rows[0];
}

// Delete one task and return its id so the controller can detect a missing row.
async function deleteTodo(id) {
  const result = await pool.query('DELETE FROM todos WHERE id = $1 RETURNING id', [id]);
  return result.rows[0];
}

// Remove completed tasks in one database operation.
async function clearCompletedTodos() {
  await pool.query('DELETE FROM todos WHERE completed = true');
}

// Limit the recent-task query to a safe range before sending it to PostgreSQL.
async function getRecentTodos(limit = 4) {
  const safeLimit = Math.min(Math.max(Number(limit) || 4, 1), 20);
  const result = await pool.query(
    `SELECT ${TODO_COLUMNS} FROM todos ORDER BY created_at DESC LIMIT $1`,
    [safeLimit],
  );
  return result.rows;
}

// Calculate dashboard totals in one aggregate query.
async function getStats() {
  const result = await pool.query(`
    SELECT
      COUNT(*)::int AS total,
      COUNT(*) FILTER (WHERE completed = FALSE)::int AS active,
      COUNT(*) FILTER (WHERE completed = TRUE)::int AS completed,
      COUNT(*) FILTER (WHERE completed = FALSE AND due_date IS NOT NULL AND due_date < CURRENT_DATE)::int AS overdue
    FROM todos
  `);

  const stats = result.rows[0];
  stats.completionRate = stats.total ? Math.round((stats.completed / stats.total) * 100) : 0;
  return stats;
}

module.exports = {
  getAllTodos,
  getTodoById,
  createTodo,
  updateTodo,
  deleteTodo,
  clearCompletedTodos,
  getRecentTodos,
  getStats,
};
