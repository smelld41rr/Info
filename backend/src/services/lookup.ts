import type { FieldAuthorizer } from '../config/fieldPolicy.js';
import type { LookupProvider } from '../providers/types.js';
import type { LookupQuery, LookupResponse, User } from '../types/index.js';
import { AppError } from '../utils/errors.js';
import { maskPhone } from '../utils/mask.js';
import { parseNumber } from '../utils/phone.js';
import { entitledRecords, extractRecords, normalizeRecord } from './normalization.js';

export function createLookupService(provider: LookupProvider, isApproved: FieldAuthorizer, timeoutMs: number) {
  async function callProvider(query: LookupQuery): Promise<unknown> {
    const signal = AbortSignal.timeout(timeoutMs);
    // The race also covers a provider that ignores the signal.
    const timedOut = new Promise<never>((_, reject) => {
      signal.addEventListener('abort', () => reject(new AppError('PROVIDER_TIMEOUT')), { once: true });
    });
    try {
      return await Promise.race([provider.lookup(query, signal), timedOut]);
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(signal.aborted ? 'PROVIDER_TIMEOUT' : 'PROVIDER_ERROR');
    }
  }

  return async function lookup(query: LookupQuery, user: User): Promise<LookupResponse> {
    const started = performance.now();
    // Do not send a number upstream if this account has no record permissions.
    if (!provider.fictional && !user.groups.some((group) => group.trim())) {
      throw new AppError('FORBIDDEN');
    }
    const payload = await callProvider(query);
    const authorized = entitledRecords(extractRecords(payload), user);
    // A successful response can contain unrelated records. Verify the primary
    // number, not an alternate contact, before displaying any live fields.
    const matching = provider.fictional ? authorized : authorized.filter((raw) => {
      const primary = raw.num ?? raw.mobile ?? raw.mobile_number;
      return (typeof primary === 'string' || typeof primary === 'number')
        && parseNumber(query.countryCode, String(primary)) === query.number;
    });
    const records = matching.map((raw, i) =>
      normalizeRecord(raw, i, query, user, isApproved),
    );
    return {
      requestStatus: 'success',
      query: {
        countryCode: `+${query.countryCode}`,
        maskedNumber: `+${query.countryCode} ${maskPhone(query.number)}`,
      },
      totalRecords: records.length,
      responseTimeMs: Math.round(performance.now() - started),
      demoData: provider.fictional,
      records,
    };
  };
}
