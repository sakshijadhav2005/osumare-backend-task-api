import { useState } from 'react';
import TaskForm from './TaskForm';

function TaskItem({ task, canModify, onUpdate, onDelete }) {
  const [editing, setEditing] = useState(false);

  async function handleSave(changes) {
    await onUpdate(task, { ...changes, completed: task.completed });
    setEditing(false);
  }

  function handleToggle() {
    onUpdate(task, {
      title: task.title,
      description: task.description,
      completed: !task.completed,
    });
  }

  function handleDelete() {
    if (window.confirm(`Delete "${task.title}"?`)) {
      onDelete(task);
    }
  }

  if (editing) {
    return (
      <li className="task editing">
        <TaskForm
          id={`edit-${task.id}`}
          initialTask={task}
          submitLabel="Save"
          onSubmit={handleSave}
          onCancel={() => setEditing(false)}
        />
      </li>
    );
  }

  const created = new Date(task.createdAt).toLocaleString();

  return (
    <li className={task.completed ? 'task done' : 'task'}>
      <input
        type="checkbox"
        className="task-check"
        checked={task.completed}
        disabled={!canModify}
        onChange={handleToggle}
        aria-label={`Mark "${task.title}" as ${task.completed ? 'not done' : 'done'}`}
      />

      <div className="task-body">
        <h3 className="task-title">{task.title}</h3>
        <p className="task-description">{task.description}</p>
        <p className="task-meta">
          #{task.id} · created {created}
        </p>
      </div>

      {canModify && (
        <div className="task-actions">
          <button type="button" className="button small" onClick={() => setEditing(true)}>
            Edit
          </button>
          <button type="button" className="button small danger" onClick={handleDelete}>
            Delete
          </button>
        </div>
      )}
    </li>
  );
}

export default TaskItem;
