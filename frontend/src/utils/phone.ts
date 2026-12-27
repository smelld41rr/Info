/** Keep in step with backend/src/utils/phone.ts. The server validates again; this copy gives instant feedback. */
export const COUNTRIES = [
  { code: '91', iso: 'IN', name: 'India', pattern: /^[6-9]\d{9}$/, length: 10 },
  { code: '1', iso: 'US', name: 'United States', pattern: /^[2-9]\d{2}[2-9]\d{6}$/, length: 10 },
  { code: '44', iso: 'GB', name: 'United Kingdom', pattern: /^7\d{9}$/, length: 10 },
  { code: '61', iso: 'AU', name: 'Australia', pattern: /^4\d{8}$/, length: 9 },
  { code: '65', iso: 'SG', name: 'Singapore', pattern: /^[89]\d{7}$/, length: 8 },
  { code: '971', iso: 'AE', name: 'United Arab Emirates', pattern: /^5\d{8}$/, length: 9 },
] as const;

/** Returns the national number as digits, or null when it is not valid. */
export function parseNumber(countryCode: string, input: string): string | null {
  const country = COUNTRIES.find((c) => c.code === countryCode);
  if (!country || !/^[\d\s()+.-]+$/.test(input)) return null;
  const hasPlus = input.trim().startsWith('+');
  let digits = input.replace(/\D/g, '');
  if (digits.length === country.length + country.code.length && digits.startsWith(country.code)) {
    digits = digits.slice(country.code.length);
  } else if (hasPlus) {
    return null;
  } else if (digits.length === country.length + 1 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  return country.pattern.test(digits) ? digits : null;
}
