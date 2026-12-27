import type { LookupQuery } from '../types/index.js';

/**
 * A data source. Providers return the raw payload; masking, field policy and
 * entitlement checks all happen afterwards in the normalization service.
 */
export interface LookupProvider {
  readonly name: string;
  /** True when every record is fictional. */
  readonly fictional: boolean;
  /** Demo numbers to suggest in the interface. */
  readonly samples?: ReadonlyArray<{ number: string; label: string }>;
  lookup(query: LookupQuery, signal: AbortSignal): Promise<unknown>;
}
