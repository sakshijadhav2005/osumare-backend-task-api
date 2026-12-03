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

const SORT_FIELDS = ['id', 'title', 'createdAt', 'updatedAt'];
const MAX_LIMIT = 100;

// Query string for GET /tasks, e.g.
// /tasks?page=2&limit=5&completed=true&search=milk&sort=title&order=desc
// The checked values go to req.listOptions (req.query is read-only in Express 5).
function validateListQuery(req, res, next) {
  const { page = '1', limit = '10', completed, search, sort = 'id', order = 'asc' } = req.query;
  const errors = [];

  const pageNum = Number(page);
  if (!Number.isInteger(pageNum) || pageNum < 1) {
    errors.push({ field: 'page', message: 'page must be a positive integer' });
  }

  const limitNum = Number(limit);
  if (!Number.isInteger(limitNum) || limitNum < 1 || limitNum > MAX_LIMIT) {
    errors.push({ field: 'limit', message: `limit must be an integer from 1 to ${MAX_LIMIT}` });
  }

  if (completed !== undefined && completed !== 'true' && completed !== 'false') {
    errors.push({ field: 'completed', message: 'completed must be true or false' });
  }

  if (search !== undefined && typeof search !== 'string') {
    errors.push({ field: 'search', message: 'search must be a single text value' });
  }

  if (!SORT_FIELDS.includes(sort)) {
    errors.push({ field: 'sort', message: `sort must be one of: ${SORT_FIELDS.join(', ')}` });
  }

  if (order !== 'asc' && order !== 'desc') {
    errors.push({ field: 'order', message: 'order must be asc or desc' });
  }

  if (errors.length > 0) return badRequest(res, errors);

  req.listOptions = {
    page: pageNum,
    limit: limitNum,
    completed: completed === undefined ? undefined : completed === 'true',
    search: search ? search.trim() : undefined,
    sort,
    order,
  };
  next();
}

const USERNAME_PATTERN = /^[a-zA-Z0-9_]{3,30}$/;
const PASSWORD_MIN = 6;
const PASSWORD_MAX = 72; // bcrypt only uses the first 72 bytes

// Body for /auth/register and /auth/login
function validateCredentials(req, res, next) {
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return badRequest(res, [
      { field: 'body', message: 'Request body must be a JSON object' },
    ]);
  }

  const { username, password } = body;
  const errors = [];

  if (typeof username !== 'string' || !USERNAME_PATTERN.test(username)) {
    errors.push({
      field: 'username',
      message: 'username must be 3-30 characters: letters, numbers or _',
    });
  }

  if (
    typeof password !== 'string' ||
    password.length < PASSWORD_MIN ||
    password.length > PASSWORD_MAX
  ) {
    errors.push({
      field: 'password',
      message: `password must be ${PASSWORD_MIN}-${PASSWORD_MAX} characters`,
    });
  }

  if (errors.length > 0) return badRequest(res, errors);

  req.body = { username, password };
  next();
}

module.exports = { validateId, validateTask, validateListQuery, validateCredentials };
