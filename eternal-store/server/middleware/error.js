const multer = require('multer');
const env = require('../config/env');

const notFound = (req, res) => res.status(404).json({ error: 'NOT_FOUND', message: 'Not found' });

// Every error leaves as { error, message } (plus details/fields where the client uses them).
// In production a 5xx never carries a stack, a driver message or any other internal detail:
// the details go to the server log, the client gets a generic message.
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  const where = `${req.method} ${req.originalUrl}`;

  if (err instanceof multer.MulterError) {
    const tooBig = err.code === 'LIMIT_FILE_SIZE';
    return res.status(tooBig ? 413 : 400).json({
      error: tooBig ? 'FILE_TOO_LARGE' : 'UPLOAD_ERROR',
      message: tooBig ? 'Each image must be 5 MB or smaller' : err.message,
    });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'BAD_JSON', message: 'Malformed JSON body' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'PAYLOAD_TOO_LARGE', message: 'Request body is too large' });
  }
  if (err.code === 11000) {
    return res.status(409).json({ error: 'DUPLICATE', message: 'A record with this unique value already exists', fields: Object.keys(err.keyPattern || {}) });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ error: 'INVALID_ID', message: 'Invalid id' });
  }
  if (err.name === 'ValidationError') {
    return res.status(400).json({ error: 'VALIDATION_ERROR', message: err.message });
  }
  if (err.status && err.status < 500) {
    return res.status(err.status).json({ error: err.code || 'ERROR', message: err.message });
  }
  // A 5xx we deliberately describe to the client (e.g. image storage unavailable). Never a stack.
  if (err.expose === true && err.status) {
    return res.status(err.status).json({ error: err.code || 'ERROR', message: err.message });
  }

  // Anything unexpected: full detail to the server log, nothing internal to the client.
  console.error(`[error] ${where}`, env.isProd ? err.stack || err : err);
  res.status(500).json({ error: 'SERVER_ERROR', message: 'Something went wrong' });
};

module.exports = { notFound, errorHandler };
