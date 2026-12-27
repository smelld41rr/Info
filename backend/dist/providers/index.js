import { createDimpiiixProvider } from './dimpiiix.js';
import { createMockProvider } from './mockProvider.js';
/** Register a provider here only after completing the checklist in the README. */
const REGISTRY = {
    mock: () => createMockProvider(),
    dimpiiix: createDimpiiixProvider,
};
export function createProvider(name, key) {
    const factory = Object.hasOwn(REGISTRY, name) ? REGISTRY[name] : undefined;
    if (!factory) {
        throw new Error(`Unknown PROVIDER "${name}". Available: ${Object.keys(REGISTRY).join(', ')}`);
    }
    return factory(key);
}
