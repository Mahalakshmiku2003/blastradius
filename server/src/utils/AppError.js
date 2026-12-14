export class AppError extends Error {
  /**
   * Custom operational error with an HTTP status code.
   * @param {string} message
   * @param {number} statusCode
   */
  constructor(message, statusCode = 500) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    // Flag used to distinguish expected operational errors from unexpected bugs.
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}
