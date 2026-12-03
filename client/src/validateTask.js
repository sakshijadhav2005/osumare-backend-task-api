export const TITLE_MAX = 100;
export const DESCRIPTION_MAX = 500;

export function validateTask({ title, description }) {
  const errors = {};

  if (title.trim() === '') {
    errors.title = 'Title is required.';
  } else if (title.trim().length > TITLE_MAX) {
    errors.title = `Title must be at most ${TITLE_MAX} characters.`;
  }

  if (description.trim() === '') {
    errors.description = 'Description is required.';
  } else if (description.trim().length > DESCRIPTION_MAX) {
    errors.description = `Description must be at most ${DESCRIPTION_MAX} characters.`;
  }

  return errors;
}

export function serverErrors(error) {
  const errors = {};
  for (const detail of error.details || []) {
    errors[detail.field] = detail.message;
  }
  return errors;
}
