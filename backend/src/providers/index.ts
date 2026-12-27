import { createDimpiiixProvider } from './dimpiiix.js';
import type { LookupProvider } from './types.js';
import { createMockProvider } from './mockProvider.js';

/** Register a provider here only after completing the checklist in the README. */
const REGISTRY: Record<string, (key?: string) => LookupProvider> = {
  mock: () => createMockProvider(),
  dimpiiix: createDimpiiixProvider,
};

export function createProvider(name: string, key?: string): LookupProvider {
  const factory = Object.hasOwn(REGISTRY, name) ? REGISTRY[name] : undefined;
  if (!factory) {
    throw new Error(`Unknown PROVIDER "${name}". Available: ${Object.keys(REGISTRY).join(', ')}`);
  }
  return factory(key);
}
