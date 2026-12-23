import { afterEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { validateInquiry, LIMITS } from '@/features/trade-desk/validation.js';
import { SOURCING_CATEGORIES } from '@/features/trade-desk/rules.js';
import { createInquiryService, toRecord } from '@/next/inquiry/service.js';
import { cmsAdapter, failoverAdapter, memoryAdapter, webhookAdapter } from '@/next/inquiry/adapters.js';
import { inquiryResponse } from '@/next/inquiry/http.js';
import { TEST_COOKIE, isTestSession, recordTypeOf, testSecretOf, testSessionValue } from '@/next/inquiry/record-type.js';

// Sourcing requests for a product outside the catalogue (kind 'non-catalog') and the Record Type (TEST / PRODUCTION) the
// server decides: the contract of private-briefs HMV_NonCatalog_Sourcing_Contract_v2 (docs/inbound/TRADE_DESK_DELIVERY.md).

const KEY = '3a1f5c2e-8b4d-4f6a-9c1e-7d2b5a8c4f10';
const catalog = overrides => ({
  idempotencyKey: KEY,
  locale: 'en',
  product: 'dried-cassava-chips',
  destination: 'Qingdao',
  volume: { amount: '500', unit: 'mt_month' },
  contact: { company: 'Feed Co', email: 'buyer@example.com', name: 'Linh', phone: '0912345678' },
  consent: { contact: true },
  context: { page: '/ecosystem/agri-trade', landingPage: '/', referrer: '', utm: {} },
  ...overrides,
});
const sourcing = overrides => {
  const { product: _product, ...rest } = catalog();
  return { ...rest, kind: 'non-catalog', sourcing: { description: 'Recycled PET flakes, clear, hot-washed', category: 'industrial-materials' }, ...overrides };
};
const errors = body => {
  const result = validateInquiry(body);
  return result.ok ? [] : result.errors;
};
const SECRET = 's'.repeat(40);
const request = (cookie, url = 'https://www.hmv-global.com/api/inquiry') =>
  new Request(url, { method: 'POST', headers: { 'content-type': 'application/json', ...(cookie && { cookie }) }, body: '{}' });

afterEach(() => vi.restoreAllMocks());

test('a catalogue inquiry is unchanged: no kind means catalogue, and its value adds only kind and an empty sourcing', () => {
  const { ok, value } = validateInquiry(catalog());
  assert.ok(ok);
  assert.equal(value.kind, 'catalog');
  assert.equal(value.product, 'dried-cassava-chips');
  assert.equal(value.sourcing, null);
  assert.deepEqual(errors(catalog({ kind: 'catalog' })), []);
  // A sourcing object sent with a catalogue product is dropped, as any unknown key is.
  assert.equal(validateInquiry(catalog({ sourcing: { description: 'x', category: 'nope' } })).value.sourcing, null);
});

test('an unknown product is refused and never becomes a sourcing request', () => {
  assert.deepEqual(errors(catalog({ product: 'recycled-pet' })), ['product']);
  assert.deepEqual(errors(catalog({ product: 'recycled-pet', sourcing: { description: 'Recycled PET flakes', category: 'other-b2b' } })), ['product']);
});

test('a sourcing request: description and group checked on the server, destination required, volume optional', () => {
  const { ok, value } = validateInquiry(sourcing());
  assert.ok(ok);
  assert.deepEqual([value.kind, value.product, value.sourcing], ['non-catalog', null, { description: 'Recycled PET flakes, clear, hot-washed', category: 'industrial-materials' }]);
  assert.deepEqual(errors(sourcing({ volume: undefined })), []);
  assert.deepEqual(errors(sourcing({ volume: { amount: '20', unit: 'kg_month' } })), [], 'any unit of the contract');
  assert.deepEqual(errors(sourcing({ sourcing: { category: 'other-b2b' } })), ['sourcing.description']);
  assert.deepEqual(errors(sourcing({ sourcing: { description: 'ab', category: 'other-b2b' } })), ['sourcing.description']);
  assert.deepEqual(errors(sourcing({ sourcing: { description: 'x'.repeat(LIMITS['sourcing.description'] + 1), category: 'other-b2b' } })), ['sourcing.description']);
  assert.deepEqual(errors(sourcing({ sourcing: { description: 'x'.repeat(LIMITS['sourcing.description']), category: 'other-b2b' } })), []);
  assert.deepEqual(errors(sourcing({ sourcing: { description: 'Recycled PET', category: 'plastics' } })), ['sourcing.category']);
  assert.deepEqual(errors(sourcing({ sourcing: { description: 'Recycled PET', category: 'toString' } })), ['sourcing.category']);
  assert.deepEqual(errors(sourcing({ destination: '  ' })), ['destination']);
  assert.deepEqual(errors(sourcing({ volume: { amount: 'lots', unit: 'mt' } })), ['volume.amount']);
  assert.deepEqual(errors(sourcing({ volume: { amount: '5', unit: 'barrels' } })), ['volume.unit']);
  assert.deepEqual(errors(sourcing({ product: 'dried-cassava-chips' })), ['product'], 'a sourcing request names no catalogue product');
  assert.ok(errors(sourcing({ kind: 'service' })).includes('kind'));
  // The product-specific lists are not part of a sourcing request.
  const extra = validateInquiry(sourcing({ origin: 'vietnam', application: 'feed', transport: 'air', requirements: { incoterm: 'FOB' } })).value;
  assert.deepEqual([extra.origin, extra.application, extra.transport, extra.requirements], ['', '', '', {}]);
  // Seven product groups, each with English and Vietnamese names.
  assert.equal(Object.keys(SOURCING_CATEGORIES).length, 7);
  for (const label of Object.values(SOURCING_CATEGORIES)) assert.ok(label.en && label.vi);
});

test('the record of a sourcing request: no product, the description and the group, always a manual review', () => {
  const record = toRecord(validateInquiry(sourcing()).value, { reference: 'HMV-2026-ABCDEF', createdAt: '2026-12-23T08:00:00.000Z', recordType: 'PRODUCTION' });
  assert.deepEqual([record.kind, record.product, record.sourcing], ['non-catalog', null, { description: 'Recycled PET flakes, clear, hot-washed', category: { id: 'industrial-materials', name: 'Industrial raw materials' } }]);
  assert.deepEqual([record.origin, record.application, record.transport, record.requirements, record.volume], ['', '', '', [], '500 MT / month']);
  assert.equal(record.recordType, 'PRODUCTION');
});

test('a destination that cannot carry sourcing requests refuses them before sending anything (CMS, webhook): 503, no row', async () => {
  const fetchImpl = vi.fn();
  vi.spyOn(console, 'error').mockImplementation(() => {});
  for (const adapter of [cmsAdapter({ url: 'https://cms.example/api', secret: 'x'.repeat(32), fetchImpl }), webhookAdapter({ url: 'https://hook.example', fetchImpl })]) {
    const submit = createInquiryService({ adapter });
    assert.deepEqual(await submit(sourcing()), { status: 'unavailable' }, adapter.name);
  }
  assert.equal(fetchImpl.mock.calls.length, 0);
  // Logged by key, never with the buyer's data.
  for (const [line] of console.error.mock.calls) assert.ok(!/PET|buyer@|Feed Co/.test(line), line);
});

test('the sheet with the webhook as safety net: a sourcing request never falls back to the webhook; a catalogue one still does', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const failing = { name: 'sheets', kinds: ['catalog', 'non-catalog'], async deliver() { throw new Error('quota'); } };
  const net = memoryAdapter();
  const webhookLike = { ...net, kinds: ['catalog'] };
  const submit = createInquiryService({ adapter: failoverAdapter(failing, webhookLike) });
  assert.equal((await submit(sourcing())).status, 'failed');
  assert.equal(net.records.length, 0);
  assert.equal((await submit(catalog({ idempotencyKey: 'other-key-1234' }))).status, 'accepted');
  assert.equal(net.records.length, 1);
});

test('the local/memory destination carries both kinds; a resend with the same key is one delivery, other content a conflict', async () => {
  const adapter = memoryAdapter();
  const submit = createInquiryService({ adapter });
  const first = await submit(sourcing());
  assert.equal(first.status, 'accepted');
  assert.deepEqual(await submit(sourcing()), first);
  assert.deepEqual(await submit(sourcing({ sourcing: { description: 'Recycled PET flakes, green', category: 'industrial-materials' } })), { status: 'conflict' });
  assert.equal(adapter.records.length, 1);
  // The honeypot answers as accepted and delivers nothing, for a sourcing request too.
  assert.equal((await submit(sourcing({ idempotencyKey: 'honeypot-key-1', website: 'spam' }))).status, 'accepted');
  assert.equal(adapter.records.length, 1);
});

test('Record Type: decided by the server, never by the request; a possibly stored delivery is answered as unconfirmed', async () => {
  const adapter = memoryAdapter();
  const submit = createInquiryService({ adapter });
  await submit(catalog({ recordType: 'TEST', test: true }));
  assert.equal(adapter.records[0].recordType, 'PRODUCTION');
  await submit(catalog({ idempotencyKey: 'test-key-12345' }), { recordType: 'TEST' });
  assert.equal(adapter.records[1].recordType, 'TEST');

  vi.spyOn(console, 'error').mockImplementation(() => {});
  const stored = createInquiryService({ adapter: { name: 'sheets', kinds: ['catalog'], async deliver() { throw Object.assign(new Error('timeout'), { possiblyDelivered: true }); } } });
  assert.deepEqual(await stored(catalog()), { status: 'failed', unconfirmed: true });
  const response = await inquiryResponse(new Request('http://localhost/api/inquiry', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(catalog()) }), stored, {});
  assert.deepEqual([response.status, await response.json()], [502, { error: 'unconfirmed' }]);
});

test('recordTypeOf: Preview is TEST; Production is PRODUCTION unless a test session the server signed is present', () => {
  const now = 1_800_000_000;
  const valid = testSessionValue(SECRET, now + 60);
  assert.equal(recordTypeOf(request(), { VERCEL_ENV: 'preview' }, now), 'TEST');
  assert.equal(recordTypeOf(request(), { VERCEL_ENV: 'development' }, now), 'TEST');
  assert.equal(recordTypeOf(request(), { VERCEL_ENV: 'production', INQUIRY_TEST_SECRET: SECRET }, now), 'PRODUCTION');
  assert.equal(recordTypeOf(request(`a=1; ${TEST_COOKIE}=${valid}`), { VERCEL_ENV: 'production', INQUIRY_TEST_SECRET: SECRET }, now), 'TEST');
  // Outside Vercel (local, E2E build): production behaviour.
  assert.equal(recordTypeOf(request(), {}, now), 'PRODUCTION');
  // Expired, forged, signed with another secret, or a secret too short to be on: PRODUCTION.
  assert.equal(recordTypeOf(request(`${TEST_COOKIE}=${testSessionValue(SECRET, now - 1)}`), { VERCEL_ENV: 'production', INQUIRY_TEST_SECRET: SECRET }, now), 'PRODUCTION');
  assert.equal(recordTypeOf(request(`${TEST_COOKIE}=${now + 60}.${'0'.repeat(64)}`), { VERCEL_ENV: 'production', INQUIRY_TEST_SECRET: SECRET }, now), 'PRODUCTION');
  assert.equal(recordTypeOf(request(`${TEST_COOKIE}=${testSessionValue('o'.repeat(40), now + 60)}`), { VERCEL_ENV: 'production', INQUIRY_TEST_SECRET: SECRET }, now), 'PRODUCTION');
  assert.equal(testSecretOf({ INQUIRY_TEST_SECRET: 'short' }), '');
  assert.equal(isTestSession(valid, '', now), false);
  assert.equal(isTestSession('garbage', SECRET, now), false);
});

test('the response tells the page a TEST submission (no lead analytics); a PRODUCTION one carries only the reference', async () => {
  const submit = createInquiryService({ adapter: memoryAdapter() });
  const send = (env, idempotencyKey) => inquiryResponse(new Request('http://localhost/api/inquiry', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(catalog({ idempotencyKey })),
  }), submit, env);
  const preview = await (await send({ VERCEL_ENV: 'preview' }, 'preview-key-123')).json();
  assert.equal(preview.test, true);
  const live = await (await send({ VERCEL_ENV: 'production' }, 'live-key-12345')).json();
  assert.deepEqual(Object.keys(live), ['reference']);
});

test('GET /api/test-session: off without a long secret; the right password sets a signed HttpOnly cookie; ?end clears it', async () => {
  const load = async env => {
    vi.resetModules();
    vi.unstubAllEnvs();
    for (const [k, v] of Object.entries(env)) vi.stubEnv(k, v);
    return import('../../../../app/api/test-session/route.ts');
  };
  const get = (route, { password, end } = {}) => route.GET(new Request(`https://www.hmv-global.com/api/test-session${end ? '?end' : ''}`, {
    headers: password === undefined ? {} : { authorization: `Basic ${Buffer.from(`hmv:${password}`).toString('base64')}` },
  }));
  try {
    assert.equal((await get(await load({ INQUIRY_TEST_SECRET: '' }))).status, 404);
    assert.equal((await get(await load({ INQUIRY_TEST_SECRET: 'too-short' }), { password: 'too-short' })).status, 404);
    const route = await load({ INQUIRY_TEST_SECRET: SECRET });
    const refused = await get(route, { password: 'wrong' });
    assert.equal(refused.status, 401);
    assert.match(refused.headers.get('www-authenticate'), /^Basic /);
    assert.equal(refused.headers.get('set-cookie'), null);
    const opened = await get(route, { password: SECRET });
    assert.equal(opened.status, 200);
    const cookie = opened.headers.get('set-cookie');
    assert.match(cookie, new RegExp(`^${TEST_COOKIE}=\\d+\\.[0-9a-f]{64}; Path=/api; Max-Age=7200; HttpOnly; Secure; SameSite=Strict$`));
    const value = cookie.split(';')[0].split('=')[1];
    assert.equal(recordTypeOf(request(`${TEST_COOKIE}=${value}`), { VERCEL_ENV: 'production', INQUIRY_TEST_SECRET: SECRET }), 'TEST');
    assert.match((await get(route, { end: true })).headers.get('set-cookie'), new RegExp(`^${TEST_COOKIE}=; Path=/api; Max-Age=0`));
  } finally {
    vi.unstubAllEnvs();
  }
});
