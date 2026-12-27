// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import * as backendPhone from '../../backend/src/utils/phone.ts';
import { App } from '../src/App';
import { ToastProvider } from '../src/components/Toast';
import type { ExtraField, LookupRecord } from '../src/types/api';
import * as phone from '../src/utils/phone';

beforeAll(() => {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.open = true;
  };
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const session = {
  user: { displayName: 'Demo Analyst', role: 'analyst', canLookup: true },
  loginRequired: true,
  demo: true,
  samples: [{ number: '9000000001', label: 'Complete record' }],
};
const extra = (key: string, value: ExtraField['value']): ExtraField => ({ key, label: key, value });
const record = (over: Partial<LookupRecord> = {}): LookupRecord => ({
  id: 'record-1',
  title: 'Aarav Demo',
  personal: [{ key: 'name', label: 'Full Name', value: 'Aarav Demo', technical: false, masked: false, copyable: true }],
  telecom: [],
  address: [],
  identity: null,
  additional: [],
  missing: [],
  withheldCount: 0,
  ...over,
});
const success = (...records: LookupRecord[]) => ({
  requestStatus: 'success',
  query: { countryCode: '+91', maskedNumber: '+91 ••••• ••001' },
  totalRecords: records.length,
  responseTimeMs: 12,
  demoData: true,
  records,
});
const failure = (code: string, message = 'Message from server') => ({ error: { code, message } });

function setup(lookup: { status?: number; body: unknown }, sessionBody: unknown = session) {
  const fetchMock = vi.fn(async (url: string, _init?: RequestInit) =>
    url.endsWith('/lookup')
      ? new Response(JSON.stringify(lookup.body), { status: lookup.status ?? 200 })
      : new Response(JSON.stringify(sessionBody)),
  );
  vi.stubGlobal('fetch', fetchMock);
  render(<ToastProvider><App /></ToastProvider>);
  return { user: userEvent.setup(), lookups: () => fetchMock.mock.calls.filter(([url]) => url.endsWith('/lookup')) };
}
async function searchFor(user: ReturnType<typeof userEvent.setup>, number = '9000000001') {
  await user.type(await screen.findByLabelText('Phone number'), `${number}{Enter}`);
}

it('searches with Enter and shows the summary and record', async () => {
  const { user, lookups } = setup({ body: success(record()) });
  await searchFor(user);
  expect(await screen.findByRole('heading', { name: 'Aarav Demo' })).toBeTruthy();
  expect(screen.getByText('12 ms')).toBeTruthy();
  expect(JSON.parse(String(lookups()[0]![1]!.body))).toEqual({ countryCode: '+91', number: '9000000001' });
  expect(lookups()[0]![0]).not.toContain('900');
  expect(localStorage.length).toBe(0);
});

it('opens straight on search when login is not required', async () => {
  setup({ body: success() }, { ...session, loginRequired: false });
  expect(await screen.findByLabelText('Phone number')).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Sign out' })).toBeNull();
  expect(screen.queryByLabelText('Password')).toBeNull();
});

it('stops invalid numbers before any request', async () => {
  const { user, lookups } = setup({ body: success() });
  await searchFor(user, '12345');
  expect((await screen.findByRole('alert')).textContent).toMatch(/valid 10-digit/);
  expect(lookups()).toHaveLength(0);
});

it('clears the previous result when the next number is invalid', async () => {
  const { user } = setup({ body: success(record()) });
  await searchFor(user);
  await screen.findByRole('article');
  await user.type(screen.getByLabelText('Phone number'), '99{Enter}');
  expect(screen.queryByRole('article')).toBeNull();
});

it('shows one card per record, first one open', async () => {
  const { user } = setup({ body: success(record(), record({ id: 'record-2', title: 'Second Demo' })) });
  await searchFor(user);
  const toggle = await screen.findByRole('button', { name: 'Expand record for Second Demo' });
  expect(screen.getAllByRole('article')).toHaveLength(2);
  await user.click(toggle);
  expect(toggle.getAttribute('aria-expanded')).toBe('true');
});

it('lists missing values and hides empty sections', async () => {
  const { user } = setup({ body: success(record({ missing: ['Email Address'] })) });
  await searchFor(user);
  expect(await screen.findByText('Not provided by the source: Email Address.')).toBeTruthy();
  expect(screen.queryByText('Additional Information')).toBeNull();
  expect(screen.queryByRole('heading', { name: 'Address' })).toBeNull();
});

it('renders unknown nested fields and toggles them', async () => {
  const additional = [
    extra('One', { type: 'text', value: '<img src=x onerror=alert(1)>' }),
    extra('Two', { type: 'number', value: 7 }),
    extra('Three', { type: 'boolean', value: false }),
    extra('Four', { type: 'group', fields: [extra('Inner', { type: 'list', items: [{ type: 'text', value: 'A' }, { type: 'text', value: 'B' }] })] }),
  ];
  const { user } = setup({ body: success(record({ additional })) });
  await searchFor(user);
  expect(await screen.findByText('4 fields')).toBeTruthy();
  expect(document.querySelector('img')).toBeNull();
  expect(screen.queryByText('A, B')).toBeNull();
  await user.click(screen.getByRole('button', { name: 'Show 1 more' }));
  expect(screen.getByText('A, B')).toBeTruthy();
  await user.click(screen.getByRole('button', { name: 'Show less' }));
  await waitFor(() => expect(screen.queryByText('A, B')).toBeNull());
});

it.each([
  ['PROVIDER_TIMEOUT', 504, 'The search timed out'],
  ['RATE_LIMITED', 429, 'Too many searches'],
  ['FORBIDDEN', 403, 'You do not have access'],
  ['INTERNAL', 500, 'The search could not be completed'],
])('explains %s', async (code, status, title) => {
  const { user } = setup({ status, body: failure(code) });
  await searchFor(user);
  expect(await within(await screen.findByRole('alert')).findByText(title)).toBeTruthy();
});

it('treats a malformed response as unreadable', async () => {
  const { user } = setup({ body: { requestStatus: 'success', records: 'nope' } });
  await searchFor(user);
  expect(await screen.findByText('We could not read the response')).toBeTruthy();
});

it('returns to sign-in when the session expires', async () => {
  const { user } = setup({ status: 401, body: failure('UNAUTHENTICATED', 'Your session has ended.') });
  await searchFor(user);
  expect(await screen.findByRole('heading', { name: 'Sign in to Void Lookup' })).toBeTruthy();
  expect(screen.getByText('Your session has ended.')).toBeTruthy();
});

it('shows no records, then clears the search', async () => {
  const { user } = setup({ body: success() });
  await searchFor(user);
  expect(await screen.findByText('No records found')).toBeTruthy();
  await user.click(screen.getByRole('button', { name: 'Clear search' }));
  expect(screen.getByText('Search a number to see its records')).toBeTruthy();
});

it('explains record permissions when a live search returns no visible results', async () => {
  const { user } = setup({ body: { ...success(), demoData: false } }, { ...session, demo: false, samples: [] });
  await searchFor(user);
  expect(await screen.findByText('No records available to this account')).toBeTruthy();
  expect(screen.getByText(/provider access group/)).toBeTruthy();
});

it('uses the same phone rules as the backend', () => {
  expect(String(phone.parseNumber)).toBe(String(backendPhone.parseNumber));
  expect(phone.COUNTRIES).toEqual(backendPhone.COUNTRIES);
});
