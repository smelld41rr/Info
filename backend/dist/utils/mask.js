import { COUNTRIES } from './phone.js';
const DOT = '•';
/** Shows only the last three digits, plus the country code when it is known. */
export function maskPhone(raw, countryCode) {
    let digits = raw.replace(/\D/g, '');
    let prefix = '';
    const national = COUNTRIES.find((c) => c.code === countryCode)?.length;
    if (countryCode && national && digits.length === national + countryCode.length && digits.startsWith(countryCode)) {
        digits = digits.slice(countryCode.length);
        prefix = `+${countryCode} `;
    }
    if (digits.length < 7)
        return DOT.repeat(6);
    const masked = DOT.repeat(digits.length - 3) + digits.slice(-3);
    return prefix + (masked.length === 10 ? `${masked.slice(0, 5)} ${masked.slice(5)}` : masked);
}
export function maskEmail(raw) {
    const at = raw.lastIndexOf('@');
    if (at < 1)
        return DOT.repeat(6);
    return `${raw[0]}${DOT.repeat(4)}${raw.slice(at)}`;
}
