import { createHmac } from 'node:crypto';

export interface AuditEvent {
  event: string;
  requestId: string;
  userId?: string;
  subject?: string;
  outcome: string;
  records?: number;
}

/** Records who looked something up without writing the number itself. */
export function createAudit(key: string, write: (line: string) => void = console.log) {
  return {
    pseudonym: (value: string) => createHmac('sha256', key).update(value).digest('hex').slice(0, 24),
    log: (event: AuditEvent) => write(JSON.stringify({ at: new Date().toISOString(), ...event })),
  };
}
export type Audit = ReturnType<typeof createAudit>;
