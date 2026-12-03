// In-memory storage for tasks.
// A Map gives O(1) lookup/update/delete by id and keeps insertion order,
// which an array would only give us with an O(n) search.
// Data is lost when the server restarts (as required: no database).

const tasks = new Map();
let nextId = 1;

function getAll() {
  return Array.from(tasks.values());
}

function getById(id) {
  return tasks.get(id); // undefined if not found
}

// ownerId = id of the user who created the task (used for authorization)
function create({ title, description, completed = false }, ownerId) {
  const now = new Date().toISOString();
  const task = {
    id: nextId++,
    title,
    description,
    completed,
    ownerId,
    createdAt: now,
    updatedAt: now,
  };
  tasks.set(task.id, task);
  return task;
}

// PUT replaces the editable fields; id, ownerId and createdAt never change
function update(id, { title, description, completed = false }) {
  const existing = tasks.get(id);
  if (!existing) return undefined;

  const updated = {
    ...existing,
    title,
    description,
    completed,
    updatedAt: new Date().toISOString(),
  };
  tasks.set(id, updated);
  return updated;
}

function remove(id) {
  const task = tasks.get(id);
  if (!task) return undefined;
  tasks.delete(id);
  return task;
}

module.exports = { getAll, getById, create, update, remove };
