export function errorHandler(err, _req, res, _next) {
  const statusCode = err.statusCode || err.status || 500;
  if (statusCode >= 500) {
    console.error('[wap-server] error:', err);
  }
  res.status(statusCode).json({
    success: false,
    statusCode,
    message: err.message || 'Internal Server Error',
  });
}
