const express = require('express');
const {
  getTasks,
  getTask,
  createTask,
  updateTask,
  deleteTask,
} = require('../controllers/taskController');
const { validateId, validateTask, validateListQuery } = require('../middleware/validate');
const { authenticate, canAccessTask } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

router.get('/', validateListQuery, getTasks);
router.get('/:id', validateId, canAccessTask, getTask);
router.post('/', validateTask, createTask);
router.put('/:id', validateId, canAccessTask, validateTask, updateTask);
router.delete('/:id', validateId, canAccessTask, deleteTask);

module.exports = router;
