const app = require('./app');
const config = require('./config');
const users = require('./store/userStore');

async function start() {
  // Create the admin account (users live in memory, so this runs on every start)
  await users.create({
    username: config.adminUsername,
    password: config.adminPassword,
    role: 'admin',
  });

  app.listen(config.port, () => {
    console.log(`Task API running on http://localhost:${config.port}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
