const jwt = require('jsonwebtoken');
const config = require('../config');
const users = require('../store/userStore');

function createToken(user) {
  return jwt.sign(
    { sub: user.id, username: user.username, role: user.role },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
}

async function register(req, res) {
  const { username, password } = req.body;

  if (users.findByUsername(username)) {
    return res.status(409).json({
      error: 'Conflict',
      message: 'Username is already taken',
    });
  }

  const user = await users.create({ username, password });
  res.status(201).json({
    message: 'User registered',
    data: users.toPublic(user),
    token: createToken(user),
  });
}

async function login(req, res) {
  const { username, password } = req.body;
  const user = users.findByUsername(username);

  if (!user || !(await users.checkPassword(user, password))) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Invalid username or password',
    });
  }

  res.status(200).json({
    message: 'Login successful',
    data: users.toPublic(user),
    token: createToken(user),
  });
}

module.exports = { register, login };
