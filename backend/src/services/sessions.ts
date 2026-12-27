import { createHash, randomBytes } from 'node:crypto';

/** In memory, so it suits a single instance. Swap for a shared store before scaling out. */
export function createSessionStore(ttlMs: number) {
  const sessions = new Map<string, { userId: string; expiresAt: number }>();
  const digest = (id: string) => createHash('sha256').update(id).digest('hex');

  return {
    ttlMs,
    create(userId: string): string {
      const now = Date.now();
      for (const [key, s] of sessions) if (s.expiresAt <= now) sessions.delete(key);
      const id = randomBytes(32).toString('base64url');
      sessions.set(digest(id), { userId, expiresAt: now + ttlMs });
      return id;
    },
    userId(id: string): string | null {
      const session = sessions.get(digest(id));
      return session && session.expiresAt > Date.now() ? session.userId : null;
    },
    destroy: (id: string) => void sessions.delete(digest(id)),
  };
}
export type SessionStore = ReturnType<typeof createSessionStore>;
