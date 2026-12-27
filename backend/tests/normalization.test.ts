import { describe, expect, it } from 'vitest';
import { createFieldAuthorizer } from '../src/config/fieldPolicy.js';
import { MOCK_PAYLOADS } from '../src/providers/mockData.js';
import { extractRecords, normalizeRecord } from '../src/services/normalization.js';
import type { User } from '../src/types/index.js';
import { toLabel } from '../src/utils/labels.js';
import { redactEmbedded } from '../src/utils/sanitize.js';

const user: User = { id: 'u', username: 'u', displayName: 'U', role: 'analyst', groups: [], passwordHash: '' };
const normalize = (raw: Record<string, unknown>, approved: string[] = []) =>
  normalizeRecord(raw, 0, { countryCode: '91', number: '9000000001' }, user, createFieldAuthorizer(approved));
const mock = (number: string) => normalize(extractRecords(MOCK_PAYLOADS[number])[0]!);

describe('standard fields', () => {
  it('reports missing values without inventing any', () => {
    const r = mock('9000000003');
    expect(r.personal.map((f) => f.key)).toEqual(['name', 'num']);
    expect(r.address).toEqual([]);
    expect(r.missing).toEqual(["Father's Name", 'Alternate Number', 'Email Address', 'Address']);
  });

  it('strips markup and redacts identifiers inside free text', () => {
    const r = mock('9000000005');
    expect(r.title).toBe('Neel Specimen Rao');
    expect(r.address[0]!.value).toBe('22 Test Colony, contact ••••• ••599, ID [restricted]');
  });

  it('leaves no digits of long identifiers behind', () => {
    expect(redactEmbedded('0000 1111 2222 3333')).toBe('[restricted]');
    expect(redactEmbedded('919000001111')).toBe('[restricted]');
    expect(redactEmbedded('AAAAA0000A')).toBe('[restricted]');
  });
});

describe('additional information', () => {
  it('withholds unknown and sensitive fields and links', () => {
    const r = mock('9000000005');
    expect(r.additional.map((f) => f.key)).toEqual(['record_id', 'data_source']);
    expect(r.withheldCount).toBe(5);
  });

  it('supports nested values and withholds unapproved children', () => {
    const r = mock('9000000004');
    const find = (key: string) => r.additional.find((f) => f.key === key)?.value;
    expect(find('confidence_score')).toEqual({ type: 'number', value: 0.94 });
    expect(find('ported')).toEqual({ type: 'boolean', value: false });
    expect(find('tags')).toMatchObject({ type: 'list' });
    expect(find('service_plan')).toMatchObject({ type: 'group', fields: [{ label: 'Name' }, { label: 'Renewal' }, { label: 'Add Ons' }] });
    expect(JSON.stringify(r)).not.toMatch(/Hidden Person|officer/i);
    expect(r.withheldCount).toBe(1);
  });

  it('shows newly approved fields from configuration alone', () => {
    expect(normalize({ simSlot: 2 }).additional).toEqual([]);
    expect(normalize({ simSlot: 2 }, ['sim_slot']).additional).toEqual([
      { key: 'sim_slot', label: 'SIM Slot', value: { type: 'number', value: 2 } },
    ]);
  });

  it('blocks sensitive fields even when approved', () => {
    const r = normalize({ pan_number: 'x', service_plan: { bank_account: '1' } }, ['pan_number', 'service_plan.bank_account']);
    expect(r.additional).toEqual([]);
    expect(r.withheldCount).toBe(2);
  });

  it('removes duplicates and empty values', () => {
    const r = normalize({ recordId: 'A', record_id: 'B', tags: [], data_source: null, last_updated: ' ', verification: { method: '' } });
    expect(r.additional).toHaveLength(1);
    expect(r.withheldCount).toBe(0);
  });
});

it('builds readable labels', () => {
  expect(toLabel('verificationStatus')).toBe('Verification Status');
  expect(toLabel('record_id')).toBe('Record ID');
});

it('rejects unreadable envelopes', () => {
  for (const bad of [null, 'text', [], {}, { result: 'x' }, { result: [1] }]) {
    expect(() => extractRecords(bad)).toThrow(/could not read safely/);
  }
  expect(() => extractRecords({ status: false, result: [] })).toThrow(/could not complete/);
  expect(extractRecords({ status: 'success', result: null })).toEqual([]);
});
