// In-memory user storage. Two Maps:
//   users       id -> user        (lookup when we know the id)
//   byUsername  username -> id    (O(1) lookup at login / to check duplicates)
// Passwords are never stored as plain text, only as bcrypt hashes.

const bcrypt = require('bcryptjs');

const SALT_ROUNDS = 10;

const users = new Map();
const byUsername = new Map();
let nextId = 1;

function findByUsername(username) {
  const id = byUsername.get(username.toLowerCase());
  return id === undefined ? undefined : users.get(id);
}

async function create({ username, password, role = 'user' }) {
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = {
    id: nextId++,
    username,
    passwordHash,
    role,
    createdAt: new Date().toISOString(),
  };
  users.set(user.id, user);
  byUsername.set(username.toLowerCase(), user.id); // usernames are case-insensitive
  return user;
}

function checkPassword(user, password) {
  return bcrypt.compare(password, user.passwordHash);
}

// What we can safely send back to a client (no password hash)
function toPublic(user) {
  return { id: user.id, username: user.username, role: user.role };
}

module.exports = { findByUsername, create, checkPassword, toPublic };
