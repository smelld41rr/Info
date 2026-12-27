import { setTimeout as sleep } from 'node:timers/promises';
import { AppError } from '../utils/errors.js';
import { MOCK_PAYLOADS, MOCK_SAMPLES } from './mockData.js';
export function createMockProvider(latencyMs = 450) {
    return {
        name: 'mock',
        fictional: true,
        samples: MOCK_SAMPLES,
        async lookup({ countryCode, number }, signal) {
            await sleep(latencyMs, undefined, { signal });
            if (countryCode === '91') {
                if (number === '9000000007')
                    await sleep(60_000, undefined, { signal });
                if (number === '9000000008')
                    throw new AppError('PROVIDER_RATE_LIMITED', 30);
                if (number === '9000000009')
                    throw new Error('Simulated provider failure');
                if (Object.hasOwn(MOCK_PAYLOADS, number))
                    return structuredClone(MOCK_PAYLOADS[number]);
            }
            return { status: 'success', result: [] };
        },
    };
}
