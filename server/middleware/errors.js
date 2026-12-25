export function fail(status, message) {
  const error = new Error(message);
  error.status = status;
  throw error;
}

// Express 5 passes thrown errors from async controllers here.
export function handleError(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON.' });
  if (error.status === 413) return res.status(413).json({ error: 'Request body too large.' });
  if (error.code === '23505') {
    const message = error.constraint === 'unique_application'
      ? 'You already track this role at this company.' : 'This email is already registered.';
    return res.status(409).json({ error: message });
  }
  if (error.status >= 400 && error.status < 500) {
    return res.status(error.status).json({ error: error.message });
  }
  console.error('Unexpected error:', error.message);
  res.status(500).json({ error: 'Server error. Please try again.' });
}
