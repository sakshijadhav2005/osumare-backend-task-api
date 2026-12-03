const bcrypt = require('bcryptjs');

const users = [];
let nextId = 1;

function findByUsername(username) {
  return users.find((user) => user.username.toLowerCase() === username.toLowerCase());
}

async function create({ username, password, role = 'user' }) {
  const passwordHash = await bcrypt.hash(password, 10);
  const user = {
    id: nextId,
    username,
    passwordHash,
    role,
    createdAt: new Date().toISOString(),
  };
  nextId = nextId + 1;
  users.push(user);
  return user;
}

function checkPassword(user, password) {
  return bcrypt.compare(password, user.passwordHash);
}

function toPublic(user) {
  return { id: user.id, username: user.username, role: user.role };
}

module.exports = { findByUsername, create, checkPassword, toPublic };
