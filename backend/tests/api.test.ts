import { describe, expect, it } from 'vitest';
import type { LookupResponse } from '../src/types/index.js';
import { createProvider } from '../src/providers/index.js';
import { fakeProvider, PASSWORD, startApi } from './helpers.js';

const json = async (res: Response) => (await res.json()) as LookupResponse & { error: { code: string; retryAfterSeconds?: number } };

describe('authentication and authorization', () => {
  it('rejects lookups without a session', async () => {
    const api = await startApi();
    const res = await api.lookup('9000000001');
    expect(res.status).toBe(401);
    expect((await json(res)).error.code).toBe('UNAUTHENTICATED');
  });

  it('rejects a wrong password and an unknown user identically', async () => {
    const api = await startApi();
    for (const username of ['analyst', 'nobody']) {
      const res = await api.post('/auth/login', { username, password: 'wrong' });
      expect(res.status).toBe(401);
      expect((await json(res)).error.code).toBe('INVALID_CREDENTIALS');
    }
  });

  it('sets an HttpOnly cookie and invalidates it on sign-out', async () => {
    const api = await startApi();
    const res = await api.post('/auth/login', { username: 'analyst', password: PASSWORD });
    expect(res.headers.get('set-cookie')).toMatch(/HttpOnly/i);
    const cookie = await api.login('analyst');
    await api.post('/auth/logout', {}, { cookie });
    expect((await api.lookup('9000000001', cookie)).status).toBe(401);
  });

  it('refuses accounts without the lookup permission', async () => {
    const api = await startApi();
    const res = await api.lookup('9000000001', await api.login('guest'));
    expect(res.status).toBe(403);
  });

  it('hides records outside the entitlement, including their count', async () => {
    const api = await startApi();
    const analyst = await api.login('analyst');
    expect((await json(await api.lookup('9000000002', analyst))).totalRecords).toBe(2);
    expect((await json(await api.lookup('9000000011', analyst))).totalRecords).toBe(0);
    expect((await json(await api.lookup('9000000002', await api.login('viewer')))).totalRecords).toBe(0);
  });

  it('gives viewers fewer fields than analysts', async () => {
    const api = await startApi();
    const text = await (await api.lookup('9000000001', await api.login('viewer'))).text();
    expect(text).toContain('Pune');
    expect(text).not.toContain('Sample Residency');
    expect(text).not.toContain('Vikram');
  });

  it('blocks writes from other origins and non-JSON bodies', async () => {
    const api = await startApi();
    const cookie = await api.login('analyst');
    const body = { countryCode: '+91', number: '9000000001' };
    expect((await api.post('/lookup', body, { cookie, origin: 'https://evil.example' })).status).toBe(403);
    expect((await api.post('/lookup', body, { cookie, 'content-type': 'text/plain' })).status).toBe(400);
  });

  it('requires HTTPS in production', async () => {
    const api = await startApi({ env: { NODE_ENV: 'production', TRUST_PROXY: '1' } });
    expect((await fetch(`${api.base}/auth/session`)).status).toBe(403);
    expect((await fetch(`${api.base}/auth/session`, { headers: { 'x-forwarded-proto': 'https' } })).status).toBe(200);
  });
});

describe('lookups', () => {
  it('returns a masked single record', async () => {
    const api = await startApi();
    const res = await api.lookup('90000 00001', await api.login('analyst'));
    expect(res.headers.get('cache-control')).toBe('no-store');
    const text = await res.clone().text();
    const body = await json(res);
    expect(body.totalRecords).toBe(1);
    expect(body.query.maskedNumber).toBe('+91 ••••• ••001');
    expect(body.records[0]!.identity).toEqual({ label: 'Government identifier', status: 'restricted' });
    for (const secret of ['9000000001', '9000000214', 'aarav.demo@', '000011112222', 'demo-west', 'join-us', 'Example Developer']) {
      expect(text).not.toContain(secret);
    }
  });

  it('never writes the phone number to the audit log', async () => {
    const api = await startApi();
    await api.lookup('9000000001', await api.login('analyst'));
    const line = api.logs.find((l) => l.includes('"lookup"'))!;
    expect(line).toContain('demo-analyst');
    expect(api.logs.join()).not.toContain('9000000001');
  });

  it.each([['12345'], ['0000000000'], ['90000abcde'], [''], ['+1 9000000001']])('rejects invalid number %j', async (number) => {
    const api = await startApi();
    const res = await api.lookup(number, await api.login('analyst'));
    expect(res.status).toBe(400);
    expect((await json(res)).error.code).toBe('INVALID_NUMBER');
  });

  it.each([
    ['9000000007', 504, 'PROVIDER_TIMEOUT'],
    ['9000000008', 503, 'PROVIDER_RATE_LIMITED'],
    ['9000000009', 502, 'PROVIDER_ERROR'],
    ['9000000010', 502, 'UNEXPECTED_RESPONSE'],
  ])('maps the failure for %s', async (number, status, code) => {
    const api = await startApi();
    const res = await api.lookup(number, await api.login('analyst'));
    expect(res.status).toBe(status);
    expect((await json(res)).error.code).toBe(code);
  });

  it('times out a provider that ignores the abort signal', async () => {
    const api = await startApi({ provider: fakeProvider(() => new Promise(() => {})) });
    expect((await api.lookup('9000000001', await api.login('analyst'))).status).toBe(504);
  });

  it('does not echo provider error text', async () => {
    const api = await startApi({ provider: fakeProvider(async () => { throw new Error('key=abc123 9000000001'); }) });
    expect(await (await api.lookup('9000000001', await api.login('analyst'))).text()).not.toMatch(/abc123|9000000001/);
  });
});

describe('limits', () => {
  it('limits lookups per minute', async () => {
    const api = await startApi({ env: { LOOKUPS_PER_MINUTE: '2' } });
    const cookie = await api.login('analyst');
    await api.lookup('9000000001', cookie);
    await api.lookup('9000000001', cookie);
    const res = await api.lookup('9000000001', cookie);
    expect(res.status).toBe(429);
    expect(Number(res.headers.get('retry-after'))).toBeGreaterThan(0);
  });

  it('limits different numbers per day but allows repeats', async () => {
    const api = await startApi({ env: { DISTINCT_NUMBERS_PER_DAY: '1' } });
    const cookie = await api.login('analyst');
    expect((await api.lookup('9000000001', cookie)).status).toBe(200);
    expect((await api.lookup('9000000001', cookie)).status).toBe(200);
    expect((await json(await api.lookup('9000000002', cookie))).error.code).toBe('QUOTA_EXCEEDED');
  });
});

describe('open mode', () => {
  it('allows lookups without a session and still masks and limits them', async () => {
    const api = await startApi({ env: { AUTH_MODE: 'open', DEMO_PASSWORD: '', LOOKUPS_PER_MINUTE: '1' } });
    const res = await api.lookup('9000000001');
    const text = await res.text();
    expect(res.status).toBe(200);
    expect(text).not.toMatch(/9000000001|000011112222/);
    expect((await api.lookup('9000000001')).status).toBe(429);
    expect((await api.post('/auth/login', { username: 'analyst', password: PASSWORD })).status).toBe(404);
  });

  it('refuses to start with real data', async () => {
    const real = { ...fakeProvider(async () => ({})), fictional: false };
    await expect(startApi({ env: { AUTH_MODE: 'open' }, provider: real })).rejects.toThrow(/AUTH_MODE=login/);
  });
});

it('refuses to start with an unregistered provider', () => {
  expect(() => createProvider('http')).toThrow(/Unknown PROVIDER/);
  expect(() => createProvider('constructor')).toThrow(/Unknown PROVIDER/);
});
