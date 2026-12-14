import { ZodError } from 'zod';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

export function notFound(req, _res, next) {
  next(new AppError(`Route not found: ${req.originalUrl}`, 404));
}

export function errorHandler(err, _req, res, _next) {
  const isProduction = env.NODE_ENV === 'production';

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      status: 'error',
      message: err.message,
      ...(isProduction ? {} : { stack: err.stack }),
    });
  }

  if (err instanceof ZodError) {
    const errors = err.issues.map((issue) => ({
      field: issue.path.join('.') || 'root',
      message: issue.message,
    }));

    return res.status(400).json({
      status: 'error',
      message: 'Validation failed',
      errors,
    });
  }

  // Mongoose throws CastError when an ObjectId or typed field cannot be parsed.
  if (err.name === 'CastError') {
    return res.status(400).json({
      status: 'error',
      message: `Invalid ${err.path}: ${err.value}`,
    });
  }

  // Express body-parser throws entity.parse.failed on malformed JSON payloads.
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      status: 'error',
      message: 'Invalid JSON request body',
    });
  }

  if (!isProduction) {
    console.error('Unhandled error:', err);
  }

  return res.status(500).json({
    status: 'error',
    message: isProduction ? 'Internal server error' : err.message || 'Internal server error',
    ...(isProduction ? {} : { stack: err.stack }),
  });
}
