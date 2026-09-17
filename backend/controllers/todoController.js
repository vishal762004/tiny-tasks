const todoModel = require('../models/todoModel');

// Route parameters arrive as strings, so validate and normalize task ids once.
function parseId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// Read filters from the request and ask the model for matching tasks.
async function listTodos(req, res, next) {
  try {
    const todos = await todoModel.getAllTodos({
      search: String(req.query.search || ''),
      status: String(req.query.status || 'all'),
    });
    res.json({ todos });
  } catch (error) {
    next(error);
  }
}

// Return one task for the edit dialog or another client that needs task details.
async function getTodo(req, res, next) {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'A valid task id is required.' });

    const todo = await todoModel.getTodoById(id);
    if (!todo) return res.status(404).json({ error: 'Task not found.' });
    res.json({ todo });
  } catch (error) {
    next(error);
  }
}

// Validate user input before it reaches the database layer.
async function addTodo(req, res, next) {
  try {
    const { title, description, priority, dueDate } = req.body || {};
    const cleanTitle = String(title || '').trim();

    if (!cleanTitle) return res.status(400).json({ error: 'A task title is required.' });
    if (cleanTitle.length > 160) {
      return res.status(400).json({ error: 'Task title must be 160 characters or fewer.' });
    }
    if (!['low', 'medium', 'high'].includes(priority || 'medium')) {
      return res.status(400).json({ error: 'Priority must be low, medium or high.' });
    }
    const cleanDescription = String(description || '').trim();
    if (cleanDescription.length > 300) {
      return res.status(400).json({ error: 'Description must be 300 characters or fewer.' });
    }
    if (dueDate !== null && dueDate !== undefined && dueDate !== '' && !/^\d{4}-\d{2}-\d{2}$/.test(String(dueDate))) {
      return res.status(400).json({ error: 'Due date must use YYYY-MM-DD format.' });
    }

    const todo = await todoModel.createTodo({
      title: cleanTitle,
      description: cleanDescription || null,
      priority: priority || 'medium',
      dueDate: dueDate || null,
    });

    res.status(201).json({ todo });
  } catch (error) {
    next(error);
  }
}

// Apply a partial update while rejecting unsupported or invalid values.
async function editTodo(req, res, next) {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'A valid task id is required.' });
    if (!req.body || Object.keys(req.body).length === 0) {
      return res.status(400).json({ error: 'At least one task field is required.' });
    }

    // Only fields supported by the task model may be changed.
    const allowedFields = ['title', 'description', 'priority', 'dueDate', 'completed'];
    const data = Object.fromEntries(
      Object.entries(req.body).filter(([key]) => allowedFields.includes(key)),
    );
    if (Object.keys(data).length === 0) {
      return res.status(400).json({ error: 'No supported task fields were provided.' });
    }

    if ('title' in data) {
      data.title = String(data.title || '').trim();
      if (!data.title) return res.status(400).json({ error: 'A task title is required.' });
      if (data.title.length > 160) {
        return res.status(400).json({ error: 'Task title must be 160 characters or fewer.' });
      }
    }
    if ('description' in data) {
      data.description = String(data.description || '').trim() || null;
      if (data.description && data.description.length > 300) {
        return res.status(400).json({ error: 'Description must be 300 characters or fewer.' });
      }
    }
    if ('priority' in data && !['low', 'medium', 'high'].includes(data.priority)) {
      return res.status(400).json({ error: 'Priority must be low, medium or high.' });
    }
    if ('dueDate' in data && data.dueDate !== null && data.dueDate !== '' && !/^\d{4}-\d{2}-\d{2}$/.test(String(data.dueDate))) {
      return res.status(400).json({ error: 'Due date must use YYYY-MM-DD format.' });
    }
    if ('completed' in data && typeof data.completed !== 'boolean') {
      return res.status(400).json({ error: 'Completed must be true or false.' });
    }

    const todo = await todoModel.updateTodo(id, data);
    if (!todo) return res.status(404).json({ error: 'Task not found.' });
    res.json({ todo });
  } catch (error) {
    next(error);
  }
}

// Delete a single task and return 404 when the id does not exist.
async function removeTodo(req, res, next) {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'A valid task id is required.' });

    const todo = await todoModel.deleteTodo(id);
    if (!todo) return res.status(404).json({ error: 'Task not found.' });
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

// Permanently remove all completed tasks.
async function clearCompleted(req, res, next) {
  try {
    await todoModel.clearCompletedTodos();
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

// Return the newest tasks for the dashboard.
async function recentTodos(req, res, next) {
  try {
    const todos = await todoModel.getRecentTodos(req.query.limit);
    res.json({ todos });
  } catch (error) {
    next(error);
  }
}

// Return aggregate counts used by the dashboard.
async function stats(req, res, next) {
  try {
    const stats = await todoModel.getStats();
    res.json({ stats });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  listTodos,
  getTodo,
  addTodo,
  editTodo,
  removeTodo,
  clearCompleted,
  recentTodos,
  stats,
};
