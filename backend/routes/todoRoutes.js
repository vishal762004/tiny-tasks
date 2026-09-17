const express = require('express');
const todoController = require('../controllers/todoController');

const router = express.Router();

// Keep URL definitions here; controllers contain the request/response logic.

router.get('/stats', todoController.stats);
router.get('/recent', todoController.recentTodos);
router.delete('/completed', todoController.clearCompleted);
router.get('/', todoController.listTodos);
router.get('/:id', todoController.getTodo);
router.post('/', todoController.addTodo);
router.patch('/:id', todoController.editTodo);
router.delete('/:id', todoController.removeTodo);

module.exports = router;
