import { createHash, randomBytes } from 'node:crypto';
/** In memory, so it suits a single instance. Swap for a shared store before scaling out. */
export function createSessionStore(ttlMs) {
    const sessions = new Map();
    const digest = (id) => createHash('sha256').update(id).digest('hex');
    return {
        ttlMs,
        create(userId) {
            const now = Date.now();
            for (const [key, s] of sessions)
                if (s.expiresAt <= now)
                    sessions.delete(key);
            const id = randomBytes(32).toString('base64url');
            sessions.set(digest(id), { userId, expiresAt: now + ttlMs });
            return id;
        },
        userId(id) {
            const session = sessions.get(digest(id));
            return session && session.expiresAt > Date.now() ? session.userId : null;
        },
        destroy: (id) => void sessions.delete(digest(id)),
    };
}
