const store = require('../store/taskStore');

// Same 404 body everywhere a task id is not found
function sendTaskNotFound(res, id) {
  return res.status(404).json({
    error: 'Not Found',
    message: `Task with id ${id} not found`,
  });
}

// GET /tasks
function getTasks(req, res) {
  const tasks = store.getAll();
  res.status(200).json({ total: tasks.length, data: tasks });
}

// GET /tasks/:id
function getTask(req, res) {
  const id = Number(req.params.id);
  const task = store.getById(id);
  if (!task) return sendTaskNotFound(res, req.params.id);

  res.status(200).json({ data: task });
}

// POST /tasks
function createTask(req, res) {
  const { title, description, completed } = req.body;
  const task = store.create({ title, description, completed });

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
