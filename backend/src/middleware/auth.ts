import type { RequestHandler } from 'express';
import { ROLE_PERMISSIONS } from '../config/fieldPolicy.js';
import type { SessionStore } from '../services/sessions.js';
import { DEMO_GROUPS, type UserService } from '../services/users.js';
import type { Audit } from '../services/audit.js';
import type { Permission } from '../types/index.js';
import { AppError } from '../utils/errors.js';

export const SESSION_COOKIE = 'numinfo_session';

function readCookie(header: string | undefined, name: string): string | null {
  for (const part of header?.split(';') ?? []) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return rest.join('=');
  }
  return null;
}

/** Attaches the user when there is a valid session. Does not reject on its own. */
export const loadSession = (sessions: SessionStore, users: UserService): RequestHandler => (req, _res, next) => {
  const id = readCookie(req.headers.cookie, SESSION_COOKIE);
  const userId = id && sessions.userId(id);
  const user = userId ? users.byId(userId) : undefined;
  if (id && user) {
    req.sessionId = id;
    req.user = user;
  }
  next();
};

/** Open mode: everyone gets full demo access. The id is per visitor so rate limits stay separate. */
export const openAccess = (audit: Audit): RequestHandler => (req, _res, next) => {
  req.user = {
    id: `open-${audit.pseudonym(req.ip ?? 'unknown')}`,
    username: 'open',
    displayName: 'Demo',
    role: 'analyst',
    groups: DEMO_GROUPS,
    passwordHash: '',
  };
  next();
};

export const requireAuth: RequestHandler = (req, _res, next) => {
  next(req.user ? undefined : new AppError('UNAUTHENTICATED'));
};

export const requirePermission = (permission: Permission): RequestHandler => (req, _res, next) => {
  const allowed = req.user && ROLE_PERMISSIONS[req.user.role].includes(permission);
  next(allowed ? undefined : new AppError('FORBIDDEN'));
};
