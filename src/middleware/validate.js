const TITLE_MAX = 100;
const DESCRIPTION_MAX = 500;

function badRequest(res, details) {
  return res.status(400).json({
    error: 'Bad Request',
    message: 'Validation failed',
    details,
  });
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function validateId(req, res, next) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return badRequest(res, [
      { field: 'id', message: 'id must be a positive integer' },
    ]);
  }
  next();
}

function checkText(value, name, max) {
  if (value === undefined || value === null) return `${name} is required`;
  if (typeof value !== 'string') return `${name} must be a string`;
  if (value.trim() === '') return `${name} cannot be empty`;
  if (value.trim().length > max) return `${name} must be at most ${max} characters`;
  return null;
}

function validateTask(req, res, next) {
  const body = req.body;

  if (!isObject(body)) {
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

  if (errors.length > 0) return badRequest(res, errors);

  req.body = {
    title: body.title.trim(),
    description: body.description.trim(),
    completed: body.completed === true,
  };
  next();
}

const SORT_FIELDS = ['id', 'title', 'createdAt', 'updatedAt'];
const MAX_LIMIT = 100;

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

  let completedValue;
  if (completed !== undefined) {
    completedValue = completed === 'true';
  }

  let searchValue;
  if (search) {
    searchValue = search.trim();
  }

  req.listOptions = {
    page: pageNum,
    limit: limitNum,
    completed: completedValue,
    search: searchValue,
    sort,
    order,
  };
  next();
}

const USERNAME_PATTERN = /^[a-zA-Z0-9_]{3,30}$/;
const PASSWORD_MIN = 8;
const PASSWORD_MAX = 72;

function passwordProblems(password) {
  const problems = [];
  if (password.length < PASSWORD_MIN) problems.push(`at least ${PASSWORD_MIN} characters`);
  if (password.length > PASSWORD_MAX) problems.push(`at most ${PASSWORD_MAX} characters`);
  if (!/[A-Z]/.test(password)) problems.push('an uppercase letter');
  if (!/[a-z]/.test(password)) problems.push('a lowercase letter');
  if (!/[0-9]/.test(password)) problems.push('a number');
  if (!/[^A-Za-z0-9]/.test(password)) problems.push('a special character');
  return problems;
}

function validateCredentials(req, res, next) {
  const body = req.body;
  if (!isObject(body)) {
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

  if (typeof password !== 'string') {
    errors.push({ field: 'password', message: 'password is required' });
  } else {
    const problems = passwordProblems(password);
    if (problems.length > 0) {
      errors.push({ field: 'password', message: `password needs ${problems.join(', ')}` });
    }
  }

  if (errors.length > 0) return badRequest(res, errors);

  req.body = { username, password };
  next();
}

function validateLogin(req, res, next) {
  const body = req.body;
  if (!isObject(body)) {
    return badRequest(res, [
      { field: 'body', message: 'Request body must be a JSON object' },
    ]);
  }

  const { username, password } = body;
  const errors = [];

  if (typeof username !== 'string' || username.trim() === '') {
    errors.push({ field: 'username', message: 'username is required' });
  }
  if (typeof password !== 'string' || password === '') {
    errors.push({ field: 'password', message: 'password is required' });
  }

  if (errors.length > 0) return badRequest(res, errors);

  req.body = { username: username.trim(), password };
  next();
}

module.exports = {
  validateId,
  validateTask,
  validateListQuery,
  validateCredentials,
  validateLogin,
};
