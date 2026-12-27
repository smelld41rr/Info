const ACRONYMS = new Set(['id', 'pin', 'sim', 'url', 'api', 'lrn', 'mnp', 'lte', 'gsm', 'cdma', 'kyc', 'utc']);

/** snake_case, camelCase and kebab-case to words. */
export function splitKey(key: string): string[] {
  return key
    .replace(/([a-z\d])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .split(/[^a-zA-Z\d]+/)
    .filter(Boolean)
    .map((w) => w.toLowerCase());
}

export const canonicalKey = (key: string): string => splitKey(key).join('_');

export function toLabel(key: string): string {
  return splitKey(key)
    .slice(0, 8)
    .map((w) => (ACRONYMS.has(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ')
    .slice(0, 60);
}
