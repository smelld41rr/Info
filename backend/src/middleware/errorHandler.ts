import type { ErrorRequestHandler, RequestHandler } from 'express';
import { AppError } from '../utils/errors.js';

export const notFound: RequestHandler = (_req, _res, next) => next(new AppError('NOT_FOUND'));

export const errorHandler: ErrorRequestHandler = (error: unknown, req, res, next) => {
  if (res.headersSent) return next(error);
  let appError: AppError;
  if (error instanceof AppError) {
    appError = error;
  } else {
    const status = (error as { status?: unknown } | null)?.status;
    appError = new AppError(typeof status === 'number' && status >= 400 && status < 500 ? 'BAD_REQUEST' : 'INTERNAL');
  }
  if (appError.code === 'INTERNAL') {
    // The name only: messages and bodies can contain personal data.
    const name = error instanceof Error ? error.name : 'Unknown';
    console.error(JSON.stringify({ level: 'error', requestId: req.requestId, name }));
  }
  if (appError.retryAfterSeconds) res.setHeader('Retry-After', appError.retryAfterSeconds);
  res.status(appError.status).json({
    error: {
      code: appError.code,
      message: appError.message,
      requestId: req.requestId,
      ...(appError.retryAfterSeconds ? { retryAfterSeconds: appError.retryAfterSeconds } : {}),
    },
  });
};
