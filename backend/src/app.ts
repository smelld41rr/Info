import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import type { Config } from './config/env.js';
import { createFieldAuthorizer } from './config/fieldPolicy.js';
import { loadSession, openAccess } from './middleware/auth.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { protectWrites, requestId, requireHttps } from './middleware/security.js';
import type { LookupProvider } from './providers/types.js';
import { authRoutes } from './routes/auth.js';
import { lookupRoutes } from './routes/lookup.js';
import { createAudit } from './services/audit.js';
import { createLookupService } from './services/lookup.js';
import { createSessionStore } from './services/sessions.js';
import { createUserService, loadUsers } from './services/users.js';

export function createApp(config: Config, provider: LookupProvider, writeLog?: (line: string) => void) {
  const users = createUserService(loadUsers(config, provider.fictional));
  const sessions = createSessionStore(config.SESSION_TTL_MINUTES * 60_000);
  const audit = createAudit(config.AUDIT_HMAC_KEY, writeLog);
  const lookup = createLookupService(
    provider,
    createFieldAuthorizer(config.APPROVED_EXTRA_FIELDS),
    config.PROVIDER_TIMEOUT_MS,
  );

  const app = express();
  app.set('trust proxy', config.TRUST_PROXY);
  app.use(helmet(), requestId);
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  if (config.NODE_ENV === 'production') app.use(requireHttps);
  app.use(cors({ origin: config.ALLOWED_ORIGINS, credentials: true, methods: ['GET', 'POST'], maxAge: 600 }));
  app.use(apiLimiter(), protectWrites(config.ALLOWED_ORIGINS), express.json({ limit: '4kb' }), config.AUTH_MODE === 'open' ? openAccess(audit) : loadSession(sessions, users));
  app.use('/api/auth', authRoutes({ config, users, sessions, audit, provider }));
  app.use('/api/lookup', lookupRoutes(config, lookup, audit));
  app.use(notFound, errorHandler);
  return app;
}
