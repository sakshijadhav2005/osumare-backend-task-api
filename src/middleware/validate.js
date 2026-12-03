// Validation middleware: runs before the controller and stops bad
// requests early with a 400, so controllers only see clean data.

const TITLE_MAX = 100;
const DESCRIPTION_MAX = 500;

function badRequest(res, details) {
  return res.status(400).json({
    error: 'Bad Request',
    message: 'Validation failed',
    details,
  });
}

// :id must be a positive whole number, e.g. /tasks/3 (not /tasks/abc or /tasks/1.5)
function validateId(req, res, next) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return badRequest(res, [
      { field: 'id', message: 'id must be a positive integer' },
    ]);
  }
  next();
}

// Checks one required text field and returns an error message, or null if valid
function checkText(value, name, max) {
  if (value === undefined || value === null) return `${name} is required`;
  if (typeof value !== 'string') return `${name} must be a string`;
  if (value.trim() === '') return `${name} cannot be empty`;
  if (value.trim().length > max) return `${name} must be at most ${max} characters`;
  return null;
}

// Body for POST and PUT: title and description required, completed optional
function validateTask(req, res, next) {
  const body = req.body;

  // No body, or the body is not a JSON object (e.g. an array or a plain string)
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return badRequest(res, [
      { field: 'body', message: 'Request body must be a JSON object' },
    ]);
  }

  const errors = [];

  const titleError = checkText(body.title, 'title', TITLE_MAX);
  if (titleError) errors.push({ field: 'title', message: titleError });

  const descError = checkText(body.description, 'description', DESCRIPTION_MAX);
  if (descError) errors.push({ field: 'description', message: descError });

  if (body.completed !== undefined && typeof body.completed !== 'boolean') {
    errors.push({ field: 'completed', message: 'completed must be true or false' });
  }

  // Report every problem at once, not just the first one
  if (errors.length > 0) return badRequest(res, errors);

  // Keep only the fields we know about, with spaces trimmed
  req.body = {
    title: body.title.trim(),
    description: body.description.trim(),
    completed: body.completed ?? false,
  };
  next();
}

module.exports = { validateId, validateTask };
