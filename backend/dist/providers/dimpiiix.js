import { AppError } from '../utils/errors.js';
import { parseNumber } from '../utils/phone.js';
export function createDimpiiixProvider(key) {
    if (!key)
        throw new Error('Set DIMPIIIX_API_KEY for the dimpiiix provider.');
    return {
        name: 'dimpiiix',
        fictional: false,
        async lookup({ countryCode, number }, signal) {
            // The supplied endpoint takes a national number without a calling code.
            if (countryCode !== '91' || parseNumber(countryCode, number) !== number) {
                throw new AppError('INVALID_NUMBER');
            }
            const url = new URL('https://dimpiiix-num-info.vercel.app/search/number');
            url.searchParams.set('number', number);
            url.searchParams.set('key', key);
            const response = await fetch(url, {
                signal,
                redirect: 'error',
                cache: 'no-store',
                headers: { Accept: 'application/json' },
            });
            if (!response.ok) {
                await response.body?.cancel();
                throw new AppError(response.status === 429 ? 'PROVIDER_RATE_LIMITED' : 'PROVIDER_ERROR');
            }
            try {
                return await response.json();
            }
            catch (error) {
                if (error instanceof SyntaxError)
                    throw new AppError('UNEXPECTED_RESPONSE');
                throw error;
            }
        },
    };
}
