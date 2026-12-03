const express = require('express');
const {
  getTasks,
  getTask,
  createTask,
  updateTask,
  deleteTask,
} = require('../controllers/taskController');
const { validateId, validateTask } = require('../middleware/validate');

const router = express.Router();

// Middleware runs left to right: validation first, controller last
router.get('/', getTasks);
router.get('/:id', validateId, getTask);
router.post('/', validateTask, createTask);
router.put('/:id', validateId, validateTask, updateTask);
router.delete('/:id', validateId, deleteTask);

module.exports = router;
