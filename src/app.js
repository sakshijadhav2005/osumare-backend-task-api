const express = require('express');
const taskRoutes = require('./routes/tasks');
const authRoutes = require('./routes/auth');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// Parse JSON request bodies (POST / PUT)
app.use(express.json());

// Simple health check to confirm the server is running
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', uptime: process.uptime() });
});

app.use('/auth', authRoutes);
app.use('/tasks', taskRoutes);

// These two must stay last: unknown routes first, then the error handler
app.use(notFound);
app.use(errorHandler);

module.exports = app;
