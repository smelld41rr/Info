import type { Request, RequestHandler } from 'express';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import type { Audit } from '../services/audit.js';
import { AppError } from '../utils/errors.js';

const limiter = (windowMs: number, limit: number, keyGenerator: (req: Request) => string): RequestHandler =>
  rateLimit({
    windowMs,
    limit,
    keyGenerator,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (req, _res, next) => {
      const resetTime = (req as Request & { rateLimit?: { resetTime?: Date } }).rateLimit?.resetTime;
      const seconds = resetTime ? Math.ceil((resetTime.getTime() - Date.now()) / 1000) : windowMs / 1000;
      next(new AppError('RATE_LIMITED', Math.max(1, seconds)));
    },
  });

const byIp = (req: Request) => ipKeyGenerator(req.ip ?? 'unknown');

export const apiLimiter = () => limiter(60_000, 240, byIp);
export const loginLimiter = () => limiter(15 * 60_000, 20, byIp);
export const lookupLimiter = (perMinute: number) => limiter(60_000, perMinute, (req) => req.user?.id ?? byIp(req));

/** Caps how many different numbers one account can try per day, which stops slow enumeration. */
export function distinctNumberQuota(perDay: number, audit: Audit): RequestHandler {
  let day = '';
  const seen = new Map<string, Set<string>>();
  return (req, _res, next) => {
    const today = new Date().toISOString().slice(0, 10);
    if (today !== day) {
      day = today;
      seen.clear();
    }
    const userId = req.user!.id;
    const numbers = seen.get(userId) ?? new Set<string>();
    seen.set(userId, numbers);
    const subject = audit.pseudonym(req.lookup!.countryCode + req.lookup!.number);
    if (!numbers.has(subject) && numbers.size >= perDay) {
      const midnight = Date.parse(`${today}T00:00:00Z`) + 86_400_000;
      return next(new AppError('QUOTA_EXCEEDED', Math.ceil((midnight - Date.now()) / 1000)));
    }
    numbers.add(subject);
    next();
  };
}
