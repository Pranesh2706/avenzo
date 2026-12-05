import { rateLimit } from 'express-rate-limit';
import { ERROR_CODES } from '@avenzo/shared';
import { env } from '../config/env.js';

// Limits are off in automated tests, which make many requests quickly.
const skip = () => env.NODE_ENV === 'test';

const handler = (message: string) => ({
  error: { code: ERROR_CODES.RATE_LIMITED, message },
});

/** General limit for the whole API: 300 requests per minute per IP. */
export const apiLimiter = rateLimit({
  windowMs: 60_000,
  limit: 300,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip,
  message: handler('Too many requests. Please slow down.'),
});

/** Strict limit for login, register and password reset: 5 per minute per IP. */
export const authLimiter = rateLimit({
  windowMs: 60_000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip,
  message: handler('Too many attempts. Please wait a minute and try again.'),
});
