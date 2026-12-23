export function notFound(req, res) {
  return res.status(404).json({
    success: false,
    message: 'Route not found',
  });
}

export function errorHandler(err, req, res, next) {
  // Avoid logging raw request bodies, SQL parameters, tokens or full error
  // objects. Keep only operational metadata for server-side diagnosis.
  console.error('BACKEND ERROR', {
    code: err.code || 'UNHANDLED',
    status: err.status || 500,
    method: req.method,
    path: req.originalUrl,
  });

  if (res.headersSent) return next(err);

  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({
      success: false,
      message: 'A record with the same unique value already exists.',
    });
  }

  if (err.code === 'ER_NO_REFERENCED_ROW_2') {
    return res.status(400).json({
      success: false,
      message: 'A selected related record does not exist.',
    });
  }

  if (err.code === 'ER_BAD_NULL_ERROR' || err.code === 'ER_NO_DEFAULT_FOR_FIELD') {
    return res.status(400).json({
      success: false,
      message: 'A required database field is missing.',
    });
  }

  const status = Number.isInteger(err.status) && err.status >= 400 && err.status < 500
    ? err.status
    : 500;

  return res.status(status).json({
    success: false,
    message: status === 500
      ? 'An unexpected server error occurred.'
      : err.message,
  });
}
