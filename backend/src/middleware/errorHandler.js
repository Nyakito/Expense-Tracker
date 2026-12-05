function notFoundHandler(req, res, next) {
  res.status(404).json({ message: `API route not found: ${req.method} ${req.originalUrl}` });
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  const statusCode = error.statusCode || (error.type === 'entity.parse.failed' ? 400 : 500);
  const message = statusCode === 500 ? 'An unexpected server error occurred' : error.message;

  if (statusCode === 500) console.error(error);
  res.status(statusCode).json({ message });
}

module.exports = { notFoundHandler, errorHandler };
