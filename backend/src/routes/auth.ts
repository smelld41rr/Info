import { Router, type CookieOptions } from 'express';
import { z } from 'zod';
import type { Config } from '../config/env.js';
import { ROLE_PERMISSIONS } from '../config/fieldPolicy.js';
import { SESSION_COOKIE } from '../middleware/auth.js';
import { loginLimiter } from '../middleware/rateLimit.js';
import type { LookupProvider } from '../providers/types.js';
import type { Audit } from '../services/audit.js';
import type { SessionStore } from '../services/sessions.js';
import type { UserService } from '../services/users.js';
import type { User } from '../types/index.js';
import { AppError } from '../utils/errors.js';

const credentials = z.strictObject({ username: z.string().min(1).max(80), password: z.string().min(1).max(200) });

export function authRoutes(deps: {
  config: Config;
  users: UserService;
  sessions: SessionStore;
  audit: Audit;
  provider: LookupProvider;
}) {
  const { config, users, sessions, audit, provider } = deps;
  const router = Router();
  const cookie: CookieOptions = {
    httpOnly: true,
    sameSite: config.COOKIE_SAMESITE,
    secure: config.NODE_ENV === 'production' || config.COOKIE_SAMESITE === 'none',
    path: '/',
  };
  const describe = (user: User | undefined) => ({
    user: user
      ? { displayName: user.displayName, role: user.role, canLookup: ROLE_PERMISSIONS[user.role].includes('lookup') }
      : null,
    loginRequired: config.AUTH_MODE === 'login',
    demo: provider.fictional,
    samples: user && provider.fictional ? (provider.samples ?? []) : [],
  });

  router.get('/session', (req, res) => {
    res.json(describe(req.user));
  });

  if (config.AUTH_MODE === 'open') return router;

  router.post('/login', loginLimiter(), async (req, res) => {
    const body = credentials.safeParse(req.body);
    const user = body.success ? await users.verify(body.data.username, body.data.password) : null;
    audit.log({ event: 'login', requestId: req.requestId, userId: user?.id, outcome: user ? 'success' : 'rejected' });
    if (!user) throw new AppError('INVALID_CREDENTIALS');
    if (req.sessionId) sessions.destroy(req.sessionId);
    res.cookie(SESSION_COOKIE, sessions.create(user.id), { ...cookie, maxAge: sessions.ttlMs });
    res.json(describe(user));
  });

  router.post('/logout', (req, res) => {
    if (req.sessionId) sessions.destroy(req.sessionId);
    res.clearCookie(SESSION_COOKIE, cookie);
    res.json(describe(undefined));
  });

  return router;
}
