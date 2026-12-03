// All settings in one place. Values come from environment variables
// (see .env.example); the fallbacks are only meant for local testing.

const config = {
  port: process.env.PORT || 3000,
  jwtSecret: process.env.JWT_SECRET || 'dev-only-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1h',
  adminUsername: process.env.ADMIN_USERNAME || 'admin',
  adminPassword: process.env.ADMIN_PASSWORD || 'admin123',
};

if (!process.env.JWT_SECRET) {
  console.warn('Warning: JWT_SECRET is not set, using an insecure development secret.');
}

module.exports = config;
