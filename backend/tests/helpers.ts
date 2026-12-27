import type { AddressInfo } from 'node:net';
import { onTestFinished } from 'vitest';
import { createApp } from '../src/app.js';
import { parseConfig } from '../src/config/env.js';
import { createMockProvider } from '../src/providers/mockProvider.js';
import type { LookupProvider } from '../src/providers/types.js';

export const PASSWORD = 'test-only-password';

export const testConfig = (overrides: Record<string, string> = {}) =>
  parseConfig({
    NODE_ENV: 'test',
    AUTH_MODE: 'login',
    PORT: '1',
    AUDIT_HMAC_KEY: 'k'.repeat(32),
    DEMO_PASSWORD: PASSWORD,
    PROVIDER_TIMEOUT_MS: '80',
    ...overrides,
  });

export const fakeProvider = (lookup: LookupProvider['lookup']): LookupProvider => ({ name: 'fake', fictional: true, lookup });

export async function startApi(options: { env?: Record<string, string>; provider?: LookupProvider } = {}) {
  const logs: string[] = [];
  const app = createApp(testConfig(options.env), options.provider ?? createMockProvider(0), (l) => logs.push(l));
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  onTestFinished(() => void server.close());
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;

  const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
    fetch(base + path, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(body),
    });
  const login = async (username: string) => {
    const res = await post('/auth/login', { username, password: PASSWORD });
    return res.headers.get('set-cookie')!.split(';')[0]!;
  };
  const lookup = (number: string, cookie = '', countryCode = '+91') =>
    post('/lookup', { countryCode, number }, cookie ? { cookie } : {});
  return { base, logs, post, login, lookup };
}
