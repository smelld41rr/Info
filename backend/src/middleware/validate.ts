import type { RequestHandler } from 'express';
import { z } from 'zod';
import { AppError } from '../utils/errors.js';
import { parseNumber } from '../utils/phone.js';

const lookupBody = z.strictObject({
  countryCode: z.string().regex(/^\+?\d{1,3}$/).transform((v) => v.replace('+', '')),
  number: z.string().max(24),
});

export const validateLookup: RequestHandler = (req, _res, next) => {
  const body = lookupBody.safeParse(req.body);
  const number = body.success ? parseNumber(body.data.countryCode, body.data.number) : null;
  if (!body.success || !number) return next(new AppError('INVALID_NUMBER'));
  req.lookup = { countryCode: body.data.countryCode, number };
  next();
};
