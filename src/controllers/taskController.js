const store = require('../store/taskStore');
const { filterTasks, sortTasks, paginate } = require('../utils/taskQuery');

// Same 404 body everywhere a task id is not found
function sendTaskNotFound(res, id) {
  return res.status(404).json({
    error: 'Not Found',
    message: `Task with id ${id} not found`,
  });
}

// GET /tasks  (supports ?page, limit, completed, search, sort, order)
function getTasks(req, res) {
  const { page, limit, completed, search, sort, order } = req.listOptions;

  const filtered = filterTasks(store.getAll(), { completed, search });
  const sorted = sortTasks(filtered, sort, order);
  const result = paginate(sorted, page, limit);

  res.status(200).json(result);
}

// GET /tasks/:id
function getTask(req, res) {
  const id = Number(req.params.id);
  const task = store.getById(id);
  if (!task) return sendTaskNotFound(res, req.params.id);

  res.status(200).json({ data: task });
}

// POST /tasks  (logged-in users; the task belongs to whoever created it)
function createTask(req, res) {
  const { title, description, completed } = req.body;
  const task = store.create({ title, description, completed }, req.user.id);

  res.status(201).json({ message: 'Task created', data: task });
}

// PUT /tasks/:id
function updateTask(req, res) {
  const id = Number(req.params.id);
  const { title, description, completed } = req.body;
  const task = store.update(id, { title, description, completed });
  if (!task) return sendTaskNotFound(res, req.params.id);

  res.status(200).json({ message: 'Task updated', data: task });
}

// DELETE /tasks/:id
function deleteTask(req, res) {
  const id = Number(req.params.id);
  const task = store.remove(id);
  if (!task) return sendTaskNotFound(res, req.params.id);

  res.status(200).json({ message: 'Task deleted', data: task });
}

module.exports = { getTasks, getTask, createTask, updateTask, deleteTask };
