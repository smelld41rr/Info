import {
  ACCESS_GROUP_KEY,
  IDENTITY_KEYS,
  ROLE_PERMISSIONS,
  STANDARD_FIELDS,
  type FieldAuthorizer,
} from '../config/fieldPolicy.js';
import type { ExtraField, ExtraValue, Field, LookupQuery, NormalizedRecord, User } from '../types/index.js';
import { AppError } from '../utils/errors.js';
import { canonicalKey, toLabel } from '../utils/labels.js';
import { maskEmail, maskPhone } from '../utils/mask.js';
import { cleanText, containsLink, redactEmbedded } from '../utils/sanitize.js';

const MAX_RECORDS = 25;
const MAX_FIELDS = 60;
const MAX_ITEMS = 20;
const MAX_DEPTH = 4;
const EMPTY_TEXT = new Set(['', 'n/a', 'na', 'null', 'undefined', 'none', '-', '--']);

type Raw = Record<string, unknown>;
const isObject = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Validates the envelope and returns the raw records. Everything else in it is metadata and is dropped here. */
export function extractRecords(payload: unknown): Raw[] {
  if (!isObject(payload)) throw new AppError('UNEXPECTED_RESPONSE');
  const { status, result } = payload;
  const failed = status === false || (typeof status === 'string' && /^(false|fail(ed|ure)?|error)$/i.test(status));
  if (failed) throw new AppError('PROVIDER_ERROR');
  if (!('result' in payload)) throw new AppError('UNEXPECTED_RESPONSE');
  if (result === null) return [];
  const list = Array.isArray(result) ? result : [result];
  if (!list.every(isObject)) throw new AppError('UNEXPECTED_RESPONSE');
  return list;
}

/** Entitlement is fail-closed: a record without a group is visible to nobody. */
export function entitledRecords(records: Raw[], user: User): Raw[] {
  return records
    .filter((r) => typeof r[ACCESS_GROUP_KEY] === 'string' && user.groups.includes(r[ACCESS_GROUP_KEY]))
    .slice(0, MAX_RECORDS);
}

function readText(value: unknown): string | null {
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  const text = cleanText(String(value));
  return EMPTY_TEXT.has(text.toLowerCase()) ? null : text;
}

export function normalizeRecord(
  raw: Raw,
  index: number,
  query: LookupQuery,
  user: User,
  isApproved: FieldAuthorizer,
): NormalizedRecord {
  const permissions = ROLE_PERMISSIONS[user.role];
  // First occurrence wins, so fooBar and foo_bar cannot both appear.
  const entries = new Map<string, { key: string; value: unknown }>();
  for (const [key, value] of Object.entries(raw)) {
    const canonical = canonicalKey(key);
    const existing = entries.get(canonical);
    if (canonical && (!existing || isBlank(existing.value))) entries.set(canonical, { key, value });
  }

  const record: NormalizedRecord = {
    id: `record-${index + 1}`,
    title: null,
    personal: [],
    telecom: [],
    address: [],
    identity: null,
    additional: [],
    missing: [],
    withheldCount: 0,
  };
  const used = new Set<string>([ACCESS_GROUP_KEY]);
  const usedLabels = new Set<string>();

  for (const def of STANDARD_FIELDS) {
    let text: string | null = null;
    for (const source of def.sources) {
      used.add(source);
      text ??= readText(entries.get(source)?.value);
    }
    usedLabels.add(def.label.toLowerCase());
    if (text === null) {
      if (def.expected) record.missing.push(def.label);
      continue;
    }
    if (def.requires && !permissions.includes(def.requires)) {
      record.withheldCount += 1;
      continue;
    }
    const value =
      def.mask === 'phone' ? maskPhone(text, query.countryCode)
      : def.mask === 'email' ? maskEmail(text)
      : redactEmbedded(text);
    const field: Field = {
      key: def.key,
      label: def.label,
      value,
      technical: def.technical ?? false,
      masked: def.mask !== undefined,
      copyable: (def.copyable ?? false) && value === text,
    };
    record[def.section].push(field);
    if (def.key === 'name') record.title = value;
  }

  for (const key of IDENTITY_KEYS) {
    used.add(key);
    if (readText(entries.get(key)?.value) !== null) {
      record.identity = { label: 'Government identifier', status: 'restricted' };
    }
  }

  const withhold = () => {
    record.withheldCount += 1;
  };
  for (const [canonical, { key, value }] of entries) {
    if (used.has(canonical) || isBlank(value)) continue;
    const label = toLabel(key);
    if (usedLabels.has(label.toLowerCase())) continue;
    const safe = toExtraValue(value, [key], isApproved, withhold);
    if (!safe) continue;
    if (record.additional.length >= MAX_FIELDS) {
      withhold();
      continue;
    }
    usedLabels.add(label.toLowerCase());
    record.additional.push({ key: canonical, label, value: safe });
  }
  return record;
}

function isBlank(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value === 'string') return EMPTY_TEXT.has(cleanText(value).toLowerCase());
  if (Array.isArray(value)) return value.every(isBlank);
  if (isObject(value)) return Object.values(value).every(isBlank);
  return false;
}

/** Returns null when nothing may be shown. Calls `withhold` once per field held back. */
function toExtraValue(value: unknown, path: string[], isApproved: FieldAuthorizer, withhold: () => void): ExtraValue | null {
  if (isBlank(value)) return null;
  if (!isApproved(path) || path.length > MAX_DEPTH) {
    withhold();
    return null;
  }
  if (typeof value === 'boolean') return { type: 'boolean', value };
  if (typeof value === 'string' || typeof value === 'number') {
    const text = cleanText(String(value));
    if (containsLink(text)) {
      withhold();
      return null;
    }
    const redacted = redactEmbedded(text);
    if (typeof value === 'number' && Number.isFinite(value) && redacted === text) return { type: 'number', value };
    return { type: 'text', value: redacted };
  }
  if (Array.isArray(value)) {
    const items = value
      .slice(0, MAX_ITEMS)
      // Nested arrays are not a shape we approve.
      .filter((item) => !Array.isArray(item))
      .map((item) => toExtraValue(item, path, isApproved, withhold))
      .filter((item) => item !== null);
    return items.length ? { type: 'list', items } : null;
  }
  if (isObject(value)) {
    const fields: ExtraField[] = [];
    const seen = new Set<string>();
    for (const [key, child] of Object.entries(value).slice(0, MAX_FIELDS)) {
      const canonical = canonicalKey(key);
      if (!canonical || seen.has(canonical)) continue;
      const safe = toExtraValue(child, [...path, key], isApproved, withhold);
      if (!safe) continue;
      seen.add(canonical);
      fields.push({ key: canonical, label: toLabel(key), value: safe });
    }
    return fields.length ? { type: 'group', fields } : null;
  }
  return null;
}
