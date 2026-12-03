const jwt = require('jsonwebtoken');
const config = require('../config');
const tasks = require('../store/taskStore');

function unauthorized(res, message) {
  return res.status(401).json({ error: 'Unauthorized', message });
}

// Authentication: "who are you?"
// Expects the header  Authorization: Bearer <token>
function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return unauthorized(res, 'Missing token. Send header: Authorization: Bearer <token>');
  }

  try {
    const payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
    req.user = { id: payload.sub, username: payload.username, role: payload.role };
    next();
  } catch (err) {
    const message = err.name === 'TokenExpiredError' ? 'Token has expired' : 'Invalid token';
    return unauthorized(res, message);
  }
}

// Authorization: "are you allowed to change THIS task?"
// Only the user who created the task, or an admin, may update/delete it.
// Must run after authenticate and validateId.
function canModifyTask(req, res, next) {
  const task = tasks.getById(Number(req.params.id));

  if (!task) {
    return res.status(404).json({
      error: 'Not Found',
      message: `Task with id ${req.params.id} not found`,
    });
  }

  const isOwner = task.ownerId === req.user.id;
  const isAdmin = req.user.role === 'admin';

  if (!isOwner && !isAdmin) {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'You can only modify your own tasks',
    });
  }
  next();
}

module.exports = { authenticate, canModifyTask };
