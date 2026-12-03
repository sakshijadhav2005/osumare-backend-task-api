const express = require('express');
const {
  getTasks,
  getTask,
  createTask,
  updateTask,
  deleteTask,
} = require('../controllers/taskController');
const { validateId, validateTask, validateListQuery } = require('../middleware/validate');
const { authenticate, canModifyTask } = require('../middleware/auth');

const router = express.Router();

// Middleware runs left to right; the first one to send a response stops the chain.

// Public: anyone can read tasks
router.get('/', validateListQuery, getTasks);
router.get('/:id', validateId, getTask);

// Logged-in users only
router.post('/', authenticate, validateTask, createTask);

// Logged-in AND (owner of the task OR admin)
router.put('/:id', authenticate, validateId, canModifyTask, validateTask, updateTask);
router.delete('/:id', authenticate, validateId, canModifyTask, deleteTask);

module.exports = router;
