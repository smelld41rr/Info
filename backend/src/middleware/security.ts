import { randomUUID } from 'node:crypto';
import type { RequestHandler } from 'express';
import { AppError } from '../utils/errors.js';

export const requestId: RequestHandler = (req, res, next) => {
  req.requestId = randomUUID();
  res.setHeader('X-Request-Id', req.requestId);
  res.setHeader('Cache-Control', 'no-store');
  next();
};

export const requireHttps: RequestHandler = (req, _res, next) => {
  next(req.secure ? undefined : new AppError('FORBIDDEN'));
};

/** Blocks cross-site writes: JSON only, and from the API's own host or an allowed origin. */
export const protectWrites = (allowedOrigins: string[]): RequestHandler => (req, _res, next) => {
  if (req.method !== 'POST') return next();
  if (!req.is('application/json')) return next(new AppError('BAD_REQUEST'));
  const origin = req.headers.origin;
  if (origin && !allowedOrigins.includes(origin)) {
    const host = URL.canParse(origin) ? new URL(origin).host : null;
    if (host !== req.headers.host) return next(new AppError('FORBIDDEN'));
  }
  next();
};
