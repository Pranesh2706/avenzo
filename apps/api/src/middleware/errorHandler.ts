import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import { ERROR_CODES, type ApiErrorBody } from '@avenzo/shared';
import { AppError } from '../utils/AppError.js';
import { isProd } from '../config/env.js';

export const notFound: RequestHandler = (req, _res, next) => {
  next(new AppError(404, ERROR_CODES.NOT_FOUND, `No route for ${req.method} ${req.path}`));
};

/** Turns every error into the same JSON shape: { error: { code, message, details?, requestId } } */
export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  const requestId = String(req.id ?? '');
  let status = 500;
  let body: ApiErrorBody['error'] = {
    code: ERROR_CODES.INTERNAL,
    message: 'Something went wrong. Please try again.',
  };

  if (err instanceof AppError) {
    status = err.status;
    body = { code: err.code, message: err.message, details: err.details };
  } else if (err instanceof ZodError) {
    status = 400;
    body = {
      code: ERROR_CODES.VALIDATION_FAILED,
      message: 'Some fields are invalid',
      details: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    };
  } else if (isDatabaseDown(err)) {
    status = 503;
    body = {
      code: ERROR_CODES.SERVICE_UNAVAILABLE,
      message: isProd
        ? 'We are having a temporary problem. Please try again in a minute.'
        : 'The API cannot reach PostgreSQL. Make sure the database service is running.',
    };
  } else if (isBodyParserError(err)) {
    status = err.status;
    body = {
      code: ERROR_CODES.VALIDATION_FAILED,
      message:
        err.type === 'entity.too.large' ? 'Request body is too large' : 'Malformed JSON body',
    };
  }

  if (status >= 500) {
    req.log?.error({ err }, 'Unhandled error');
    if (!isProd && err instanceof Error) body.details = { stack: err.stack };
  }

  res.status(status).json({ error: { ...body, requestId } } satisfies ApiErrorBody);
};

function isBodyParserError(err: unknown): err is { status: number; type: string } {
  return (
    typeof err === 'object' &&
    err !== null &&
    'type' in err &&
    'status' in err &&
    typeof (err as { status: unknown }).status === 'number' &&
    (err as { status: number }).status < 500
  );
}

/** Prisma errors that mean the database is down or unreachable, not a bug in our code. */
const DB_DOWN_CODES = new Set(['P1000', 'P1001', 'P1002', 'P1017', 'P2024']);
function isDatabaseDown(err: unknown): boolean {
  if (typeof err !== 'object' || err === null) return false;
  const e = err as { code?: unknown; name?: unknown; message?: unknown };
  if (typeof e.code === 'string' && DB_DOWN_CODES.has(e.code)) return true;
  if (e.name === 'PrismaClientInitializationError') return true;
  return (
    typeof e.message === 'string' &&
    /Can't reach database server|DatabaseNotReachable/.test(e.message)
  );
}
