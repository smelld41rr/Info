import { maskEmail, maskPhone } from './mask.js';
const MAX_LENGTH = 400;
export const REDACTED = '[restricted]';
/** Plain text only: no markup, control characters or text-direction overrides. */
export function cleanText(input) {
    const text = input
        .normalize('NFC')
        .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, ' ')
        .replace(/<\/?[a-z!][^>]*>/gi, ' ')
        // eslint-disable-next-line no-control-regex
        .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    return text.length > MAX_LENGTH ? `${text.slice(0, MAX_LENGTH - 1)}…` : text;
}
const GOVERNMENT_ID = [
    /(?<!\d)\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}(?!\d)/g, // Aadhaar VID, payment cards
    /(?<!\d)\d{4}[\s-]?\d{4}[\s-]?\d{4}(?!\d)/g, // Aadhaar
    /\b[A-Z]{5}\d{4}[A-Z]\b/gi, // PAN
    /\b[A-Z]{3}\d{7}\b/gi, // Voter ID
];
const PHONE = /(?<!\d)(?:\+?91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}(?!\d)/g;
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
/** Catches identifiers that turn up inside otherwise permitted free text. */
export function redactEmbedded(text) {
    let out = text;
    // Longest identifiers first, and before phones, so no digits of an ID survive.
    for (const pattern of GOVERNMENT_ID)
        out = out.replace(pattern, REDACTED);
    out = out.replace(PHONE, (m) => maskPhone(m)).replace(EMAIL, (m) => maskEmail(m));
    return out;
}
export const containsLink = (text) => /(?:https?:|javascript:|data:|www\.|\bt\.me\/|\bwa\.me\/)/i.test(text);
