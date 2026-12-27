import { createHmac } from 'node:crypto';
/** Records who looked something up without writing the number itself. */
export function createAudit(key, write = console.log) {
    return {
        pseudonym: (value) => createHmac('sha256', key).update(value).digest('hex').slice(0, 24),
        log: (event) => write(JSON.stringify({ at: new Date().toISOString(), ...event })),
    };
}
