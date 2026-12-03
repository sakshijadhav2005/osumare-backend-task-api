const store = require('../store/taskStore');
const { filterTasks, sortTasks, paginate } = require('../utils/taskQuery');

function sendTaskNotFound(res, id) {
  return res.status(404).json({
    error: 'Not Found',
    message: `Task with id ${id} not found`,
  });
}

function getTasks(req, res) {
  const { page, limit, completed, search, sort, order } = req.listOptions;

  let visible = store.getAll();
  if (req.user.role !== 'admin') {
    visible = visible.filter((task) => task.ownerId === req.user.id);
  }

  const filtered = filterTasks(visible, { completed, search });
  const sorted = sortTasks(filtered, sort, order);
  const result = paginate(sorted, page, limit);

  res.status(200).json(result);
}

function getTask(req, res) {
  const id = Number(req.params.id);
  const task = store.getById(id);
  if (!task) return sendTaskNotFound(res, req.params.id);

  res.status(200).json({ data: task });
}

function createTask(req, res) {
  const { title, description, completed } = req.body;
  const task = store.create({ title, description, completed }, req.user.id);

  res.status(201).json({ message: 'Task created', data: task });
}

function updateTask(req, res) {
  const id = Number(req.params.id);
  const { title, description, completed } = req.body;
  const task = store.update(id, { title, description, completed });
  if (!task) return sendTaskNotFound(res, req.params.id);

  res.status(200).json({ message: 'Task updated', data: task });
}

function deleteTask(req, res) {
  const id = Number(req.params.id);
  const task = store.remove(id);
  if (!task) return sendTaskNotFound(res, req.params.id);

  res.status(200).json({ message: 'Task deleted', data: task });
}

module.exports = { getTasks, getTask, createTask, updateTask, deleteTask };
