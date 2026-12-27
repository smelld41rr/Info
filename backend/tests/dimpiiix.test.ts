import { afterEach, expect, it, vi } from 'vitest';
import { createProvider } from '../src/providers/index.js';
import { entitledRecords, extractRecords } from '../src/services/normalization.js';
import { hashPassword } from '../src/services/users.js';
import { PASSWORD, startApi } from './helpers.js';

const query = { countryCode: '91', number: '9000000001' };
const signal = new AbortController().signal;
const provider = createProvider('dimpiiix', 'test&key');

afterEach(() => { vi.unstubAllGlobals(); });

it('requires a key and rejects other country codes before sending', async () => {
  const request = vi.fn();
  vi.stubGlobal('fetch', request);
  expect(() => createProvider('dimpiiix')).toThrow(/DIMPIIIX_API_KEY/);
  expect(provider.fictional).toBe(false);
  await expect(provider.lookup({ ...query, countryCode: '1' }, signal)).rejects.toMatchObject({ code: 'INVALID_NUMBER' });
  await expect(provider.lookup({ ...query, number: '0000000000' }, signal)).rejects.toMatchObject({ code: 'INVALID_NUMBER' });
  expect(request).not.toHaveBeenCalled();
});

it('enforces login, provider groups and an exact number match through the API', async () => {
  const account = { role: 'viewer', displayName: 'Test', passwordHash: hashPassword(PASSWORD) };
  const api = await startApi({ provider, env: {
    USERS_JSON: JSON.stringify([
      { ...account, id: 'u1', username: 'reader', groups: ['fixture'] },
      { ...account, id: 'u2', username: 'pending', groups: [] },
    ]),
  } });
  const local = globalThis.fetch;
  const upstream = vi.fn(() => Response.json({ status: 'success', result: [
    { num: '+91 90000 00001', name: 'Allowed', access_group: 'fixture' },
    { num: query.number, name: 'Other account', access_group: 'other' },
    { num: query.number, name: 'No permissions' },
    { num: '9000000002', name: 'Wrong number', access_group: 'fixture' },
    { alt: query.number, name: 'Alternate only', access_group: 'fixture' },
  ] }));
  vi.stubGlobal('fetch', async (url: string | URL, options?: RequestInit) => {
    if (String(url).startsWith(api.base + '/')) return local(url, options);
    expect(new URL(url).hostname).toBe('dimpiiix-num-info.vercel.app');
    return upstream();
  });
  expect((await api.lookup(query.number)).status).toBe(401);
  expect((await api.lookup(query.number, await api.login('pending'))).status).toBe(403);
  expect(upstream).not.toHaveBeenCalled();
  const cookie = await api.login('reader');
  const response = await api.lookup(query.number, cookie);
  expect(response.status).toBe(200);
  const body = await response.json();
  expect(body).toMatchObject({ demoData: false, totalRecords: 1, records: [{ title: 'Allowed' }] });
  expect(JSON.stringify(body) + api.logs.join()).not.toMatch(/9000000001|test&key|test%26key|Wrong number|No permissions/);
  upstream.mockImplementationOnce(() => Response.json({ status: 'success', result: [{ num: query.number }] }));
  expect(await (await api.lookup(query.number, cookie)).json()).toMatchObject({ totalRecords: 0, records: [] });
});

it('encodes the query and preserves record permissions', async () => {
  const record = { access_group: 'north', name: 'Sample' };
  const request = vi.fn(async (_url: URL, _options: RequestInit) =>
    Response.json({ status: true, result: [record, { name: 'No group' }] }));
  vi.stubGlobal('fetch', request);
  const records = extractRecords(await provider.lookup(query, signal));
  const [url, options] = request.mock.calls[0]!;
  expect(url.href).toBe('https://dimpiiix-num-info.vercel.app/search/number?number=9000000001&key=test%26key');
  expect(options).toMatchObject({ signal, redirect: 'error' });
  expect(entitledRecords(records, { id: '1', username: 'test', displayName: 'Test', role: 'analyst', groups: ['north'], passwordHash: '' })).toEqual([record]);
});

it.each([[429, 'PROVIDER_RATE_LIMITED'], [500, 'PROVIDER_ERROR'], [200, 'UNEXPECTED_RESPONSE']] as const)(
  'handles HTTP %i with non-JSON content', async (status, code) => {
    vi.stubGlobal('fetch', async () => new Response('invalid', { status }));
    await expect(provider.lookup(query, signal)).rejects.toMatchObject({ code });
  },
);
