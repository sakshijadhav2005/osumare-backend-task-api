import { useState } from 'react';
import { validateTask, serverErrors, TITLE_MAX, DESCRIPTION_MAX } from '../validateTask';

function TaskForm({ id, initialTask, submitLabel, onSubmit, onCancel }) {
  const [title, setTitle] = useState(initialTask.title);
  const [description, setDescription] = useState(initialTask.description);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    const newErrors = validateTask({ title, description });
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) {
      return;
    }

    setSaving(true);
    try {
      await onSubmit({ title: title.trim(), description: description.trim() });
      if (!onCancel) {
        setTitle('');
        setDescription('');
      }
    } catch (err) {
      const fieldErrors = serverErrors(err);
      if (Object.keys(fieldErrors).length > 0) {
        setErrors(fieldErrors);
      } else {
        setErrors({ form: err.message });
      }
    }
    setSaving(false);
  }

  return (
    <form className="task-form" onSubmit={handleSubmit} noValidate>
      <label htmlFor={`${id}-title`}>Title</label>
      <input
        id={`${id}-title`}
        value={title}
        maxLength={TITLE_MAX}
        placeholder="What do you need to do?"
        aria-invalid={errors.title ? true : undefined}
        aria-describedby={errors.title ? `${id}-title-error` : undefined}
        onChange={(event) => setTitle(event.target.value)}
      />
      {errors.title && (
        <p id={`${id}-title-error`} className="error">
          {errors.title}
        </p>
      )}

      <label htmlFor={`${id}-description`}>Description</label>
      <textarea
        id={`${id}-description`}
        rows={3}
        value={description}
        maxLength={DESCRIPTION_MAX}
        placeholder="Add some details"
        aria-invalid={errors.description ? true : undefined}
        aria-describedby={errors.description ? `${id}-description-error` : undefined}
        onChange={(event) => setDescription(event.target.value)}
      />
      {errors.description && (
        <p id={`${id}-description-error`} className="error">
          {errors.description}
        </p>
      )}

      {errors.form && (
        <p className="error" role="alert">
          {errors.form}
        </p>
      )}

      <div className="form-actions">
        <button type="submit" className="button primary" disabled={saving}>
          {submitLabel}
        </button>
        {onCancel && (
          <button type="button" className="button" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

export default TaskForm;
