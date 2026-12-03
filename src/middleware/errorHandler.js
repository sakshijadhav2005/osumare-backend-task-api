// Central error handler. Express recognises it as an error handler
// because it takes 4 arguments (err, req, res, next).
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // Client sent invalid JSON, e.g. {"title": "abc",}
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: 'Bad Request',
      message: 'Request body is not valid JSON',
    });
  }

  // Errors we throw on purpose can carry their own status code
  const status = err.status || 500;

  if (status === 500) {
    console.error(err); // log the real problem for us, hide it from the client
  }

  res.status(status).json({
    error: status === 500 ? 'Internal Server Error' : err.name,
    message: status === 500 ? 'Something went wrong' : err.message,
  });
}

module.exports = errorHandler;
