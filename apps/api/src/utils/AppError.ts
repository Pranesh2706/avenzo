import { ERROR_CODES, type ErrorCode } from '@avenzo/shared';

/**
 * Throw this from services for errors the client should see.
 * Anything else becomes a generic 500 so internals never leak.
 */
export class AppError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: ErrorCode,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'AppError';
  }

  static badRequest(message: string, details?: unknown) {
    return new AppError(400, ERROR_CODES.VALIDATION_FAILED, message, details);
  }
  static unauthenticated(message = 'Please sign in to continue') {
    return new AppError(401, ERROR_CODES.UNAUTHENTICATED, message);
  }
  static forbidden(message = 'You do not have permission to do this') {
    return new AppError(403, ERROR_CODES.FORBIDDEN, message);
  }
  static notFound(what = 'Resource') {
    return new AppError(404, ERROR_CODES.NOT_FOUND, `${what} not found`);
  }
  static conflict(message: string) {
    return new AppError(409, ERROR_CODES.CONFLICT, message);
  }
}
