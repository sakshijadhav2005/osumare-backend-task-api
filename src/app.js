const express = require('express');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// Parse JSON request bodies (POST / PUT)
app.use(express.json());

// Simple health check to confirm the server is running
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', uptime: process.uptime() });
});

// Task routes will be mounted here in step 2:
// app.use('/tasks', taskRoutes);

// These two must stay last: unknown routes first, then the error handler
app.use(notFound);
app.use(errorHandler);

module.exports = app;
