const jwt = require('jsonwebtoken');
const config = require('../config');
const tasks = require('../store/taskStore');

function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.slice(7);

  if (!header.startsWith('Bearer ') || !token) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Missing token. Send header: Authorization: Bearer <token>',
    });
  }

  try {
    const payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
    req.user = { id: payload.sub, username: payload.username, role: payload.role };
    next();
  } catch (err) {
    let message = 'Invalid token';
    if (err.name === 'TokenExpiredError') {
      message = 'Token has expired';
    }
    return res.status(401).json({ error: 'Unauthorized', message });
  }
}

function canAccessTask(req, res, next) {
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
      message: 'You can only access your own tasks',
    });
  }

  next();
}

module.exports = { authenticate, canAccessTask };
