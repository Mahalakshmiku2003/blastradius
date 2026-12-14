import { rateLimit } from 'express-rate-limit';
import { AppError } from '../utils/AppError.js';

// Limit AI analysis requests to 30 per 15 minutes per IP to protect LLM quota and API costs.
export const analysisRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, _res, next) => {
    next(new AppError('Too many analysis requests. Please try again in a few minutes.', 429));
  },
});
