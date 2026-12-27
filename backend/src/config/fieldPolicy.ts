import type { Permission, Role, SectionName } from '../types/index.js';
import { canonicalKey, splitKey } from '../utils/labels.js';

export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  analyst: ['lookup', 'personal.details', 'address.line'],
  viewer: ['lookup'],
  guest: [],
};

export interface StandardField {
  /** Canonical source keys, in order of preference. */
  sources: string[];
  key: string;
  label: string;
  section: SectionName;
  mask?: 'phone' | 'email';
  technical?: boolean;
  copyable?: boolean;
  /** The user needs this permission to see the field. */
  requires?: Permission;
  /** List under "Not provided" when absent. */
  expected?: boolean;
}

export const STANDARD_FIELDS: StandardField[] = [
  { key: 'name', sources: ['name', 'full_name'], label: 'Full Name', section: 'personal', copyable: true, expected: true },
  { key: 'fname', sources: ['fname', 'father_name', 'fathers_name'], label: "Father's Name", section: 'personal', requires: 'personal.details', expected: true },
  { key: 'num', sources: ['num', 'mobile', 'mobile_number'], label: 'Mobile Number', section: 'personal', mask: 'phone', technical: true, expected: true },
  { key: 'alt', sources: ['alt', 'alternate', 'alternate_number', 'alt_number'], label: 'Alternate Number', section: 'personal', mask: 'phone', technical: true, requires: 'personal.details', expected: true },
  { key: 'email', sources: ['email', 'email_address'], label: 'Email Address', section: 'personal', mask: 'email', technical: true, expected: true },

  { key: 'circle', sources: ['circle', 'telecom_circle'], label: 'Telecom Circle', section: 'telecom', copyable: true, expected: true },
  { key: 'country_code', sources: ['country_code'], label: 'Country Code', section: 'telecom', technical: true, copyable: true },
  { key: 'operator', sources: ['operator', 'network_operator', 'carrier'], label: 'Network Operator', section: 'telecom', copyable: true },
  { key: 'number_type', sources: ['number_type', 'line_type'], label: 'Number Type', section: 'telecom', copyable: true },

  { key: 'address', sources: ['address'], label: 'Address', section: 'address', requires: 'address.line', expected: true },
  { key: 'city', sources: ['city'], label: 'City', section: 'address', copyable: true },
  { key: 'district', sources: ['district'], label: 'District', section: 'address', copyable: true },
  { key: 'state', sources: ['state'], label: 'State', section: 'address', copyable: true },
  { key: 'pin_code', sources: ['pin_code', 'pincode', 'pin', 'postal_code', 'zip'], label: 'PIN Code', section: 'address', technical: true, copyable: true },
];

export const IDENTITY_KEYS = new Set(['aadhar', 'aadhaar', 'aadhar_number', 'aadhaar_number']);

/** Used by the server for entitlement checks; never shown. */
export const ACCESS_GROUP_KEY = 'access_group';

/** Credits, promotion and envelope data. Kept apart from personal records and not sent to clients. */
export const METADATA_WORDS = new Set([
  'developer', 'credit', 'credits', 'channel', 'telegram', 'whatsapp', 'instagram', 'youtube',
  'promo', 'promotion', 'advert', 'advertisement', 'sponsor', 'website', 'link', 'url', 'join', 'powered',
]);

/** Approved Additional Information fields. Extend with APPROVED_EXTRA_FIELDS; no frontend change is needed. */
const APPROVED_EXTRAS = [
  'record_id',
  'verification_status',
  'data_source',
  'last_updated',
  'is_active',
  'ported',
  'confidence_score',
  'tags',
  'languages',
  'service_plan',
  'service_plan.*',
  'verification',
  'verification.method',
  'verification.checked_on',
  'verification.passed',
];

/** A key containing any of these words is blocked even when someone approves it by mistake. */
const SENSITIVE_WORDS = new Set([
  'aadhar', 'aadhaar', 'uid', 'uidai', 'vid', 'pan', 'passport', 'voter', 'epic', 'ssn', 'licence', 'license', 'ration',
  'dob', 'birth', 'birthday', 'age', 'gender', 'sex', 'religion', 'caste', 'health', 'medical', 'disability', 'biometric',
  'fingerprint', 'photo', 'signature', 'bank', 'account', 'ifsc', 'upi', 'card', 'cvv', 'salary', 'income', 'credit_score',
  'password', 'passcode', 'otp', 'secret', 'token', 'apikey', 'key', 'mpin', 'imei', 'imsi', 'iccid', 'mac', 'ip',
  'lat', 'latitude', 'lng', 'lon', 'longitude', 'gps', 'location', 'coordinates', 'mother', 'spouse', 'husband', 'wife',
  'children', 'relative', 'relatives',
]);

export const isSensitiveKey = (key: string): boolean => splitKey(key).some((w) => SENSITIVE_WORDS.has(w));
export const isMetadataKey = (key: string): boolean => splitKey(key).some((w) => METADATA_WORDS.has(w));

export type FieldAuthorizer = (path: string[]) => boolean;

/** Default deny: a path is visible only when it is approved and no part of it is sensitive. */
export function createFieldAuthorizer(approvedByConfig: string[] = []): FieldAuthorizer {
  const normalize = (path: string) =>
    path.split('.').map((p) => (p === '*' ? '*' : canonicalKey(p))).join('.');
  const approved = new Set([...APPROVED_EXTRAS, ...approvedByConfig].map(normalize));
  return (path) => {
    if (path.some((p) => isSensitiveKey(p) || isMetadataKey(p))) return false;
    const keys = path.map(canonicalKey);
    if (approved.has(keys.join('.'))) return true;
    return keys.some((_, i) => i > 0 && approved.has(`${keys.slice(0, i).join('.')}.*`));
  };
}
