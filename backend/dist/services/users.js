import { randomBytes, scrypt, scryptSync, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { z } from 'zod';
const scryptAsync = promisify(scrypt);
export function hashPassword(password) {
    const salt = randomBytes(16);
    return `scrypt$${salt.toString('hex')}$${scryptSync(password, salt, 64).toString('hex')}`;
}
const userSchema = z.object({
    id: z.string().min(1),
    username: z.string().min(1).transform((v) => v.toLowerCase()),
    displayName: z.string().min(1),
    role: z.enum(['analyst', 'viewer', 'guest']),
    groups: z.array(z.string().min(1)),
    passwordHash: z.string().regex(/^scrypt\$[\da-f]{32}\$[\da-f]{128}$/),
});
export const DEMO_GROUPS = ['demo-north', 'demo-south', 'demo-west'];
export function loadUsers(config, fictionalProvider) {
    if (config.AUTH_MODE === 'open') {
        if (!fictionalProvider)
            throw new Error('AUTH_MODE=open is only allowed with fictional data. Set AUTH_MODE=login.');
        return [];
    }
    if (config.USERS_JSON)
        return z.array(userSchema).min(1).parse(JSON.parse(config.USERS_JSON));
    if (!fictionalProvider || !config.DEMO_PASSWORD) {
        throw new Error('Set USERS_JSON, or DEMO_PASSWORD when using the mock provider.');
    }
    const passwordHash = hashPassword(config.DEMO_PASSWORD);
    return [
        { id: 'demo-analyst', username: 'analyst', displayName: 'Demo Analyst', role: 'analyst', groups: DEMO_GROUPS, passwordHash },
        { id: 'demo-viewer', username: 'viewer', displayName: 'Demo Viewer', role: 'viewer', groups: ['demo-west'], passwordHash },
        { id: 'demo-guest', username: 'guest', displayName: 'Demo Guest', role: 'guest', groups: [], passwordHash },
    ];
}
export function createUserService(users) {
    const decoy = hashPassword(randomBytes(16).toString('hex'));
    return {
        byId: (id) => users.find((u) => u.id === id),
        /** Does the same work for unknown usernames so timing does not reveal them. */
        async verify(username, password) {
            const user = users.find((u) => u.username === username.toLowerCase());
            const [, salt = '', hash = ''] = (user?.passwordHash ?? decoy).split('$');
            const actual = await scryptAsync(password, Buffer.from(salt, 'hex'), 64);
            return timingSafeEqual(actual, Buffer.from(hash, 'hex')) && user ? user : null;
        },
    };
}
