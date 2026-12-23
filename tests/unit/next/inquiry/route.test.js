import { afterEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';

// POST /api/inquiry as Next.js calls it: a Request in, a Response out. The delivery adapter is chosen from the
// environment when the route module loads, so each test loads it fresh.
async function route(env = {}) {
  vi.resetModules();
  for (const [k, v] of Object.entries(env)) vi.stubEnv(k, v);
  return import('../../../../app/api/inquiry/route.ts');
}
const post = (body, type = 'application/json') =>
  new Request('http://localhost/api/inquiry', { method: 'POST', headers: { 'content-type': type }, body: typeof body === 'string' ? body : JSON.stringify(body) });
const inquiry = {
  idempotencyKey: '7c1e2a90-4b5d-4c3e-8f21-0a9b8c7d6e5f',
  locale: 'vi',
  product: 'dried-cassava-chips',
  contact: { company: 'Feed Co', email: 'buyer@example.com' },
  consent: { contact: true },
};

afterEach(() => vi.unstubAllEnvs());

test('without a configured delivery the API refuses to accept (503); invalid input is still a 400', async () => {
  vi.stubEnv('INQUIRY_DELIVERY', '');
  const { POST } = await route();
  assert.equal((await POST(post(inquiry))).status, 503);
  const invalid = await POST(post({ ...inquiry, contact: { company: 'Feed Co', email: 'nope' } }));
  assert.equal(invalid.status, 400);
  assert.deepEqual(await invalid.json(), { error: 'invalid', fields: ['contact.email'] });
});

test('with a delivery adapter: 201 and the inquiry reference', async () => {
  const info = vi.spyOn(console, 'info').mockImplementation(() => {});
  const { POST } = await route({ INQUIRY_DELIVERY: 'log', NODE_ENV: 'test' });
  const res = await POST(post(inquiry));
  assert.equal(res.status, 201);
  const { reference } = await res.json();
  assert.match(reference, /^HMV-\d{4}-[A-Z0-9]{6}$/);
  assert.match(info.mock.calls[0][0], new RegExp(reference));
});

test('bad requests: not JSON (415), unparsable (400) and oversized (413)', async () => {
  const { POST } = await route();
  assert.equal((await POST(post('company=x', 'application/x-www-form-urlencoded'))).status, 415);
  assert.equal((await POST(post('{not json'))).status, 400);
  assert.equal((await POST(post({ ...inquiry, notes: 'x'.repeat(25_000) }))).status, 413);
});

/** A streamed (chunked) request body: `chunks` of bytes, counting how many were pulled. */
function streamed(chunks, headers = {}) {
  const pulled = { count: 0 };
  // highWaterMark 0: nothing is pulled ahead, so `count` is what the reader actually asked for.
  const body = new ReadableStream({
    pull(controller) {
      if (pulled.count === chunks.length) return controller.close();
      controller.enqueue(chunks[pulled.count++]);
    },
  }, { highWaterMark: 0 });
  const request = new Request('http://localhost/api/inquiry', { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body, duplex: 'half' });
  return { request, pulled };
}

test('body limit (20 000 bytes): a larger Content-Length is refused unread; a chunked body is read only to the limit', async () => {
  const { POST } = await route();
  // Declared too large: 413 before any byte is read.
  const declared = streamed([new Uint8Array(10)], { 'content-length': '20001' });
  assert.equal((await POST(declared.request)).status, 413);
  assert.equal(declared.pulled.count, 0);
  // No length, 100 chunks of 1 000 bytes: refused once past 20 000, the rest never pulled.
  const chunked = streamed(Array.from({ length: 100 }, () => new Uint8Array(1000).fill(32)));
  assert.equal((await POST(chunked.request)).status, 413);
  assert.ok(chunked.pulled.count <= 22, `pulled ${chunked.pulled.count} chunks`);
});

test('body limit counts UTF-8 bytes; a multi-byte character split across chunks decodes intact', async () => {
  const { readBodyLimited } = await import('@/next/inquiry/body.js');
  const json = JSON.stringify({ ...inquiry, notes: 'Sắn lát khô — chất lượng ổn định' });
  const bytes = new TextEncoder().encode(json);
  const at = bytes.indexOf(0xe1); // the first byte of a 3-byte Vietnamese character
  const split = streamed([bytes.slice(0, at + 1), bytes.slice(at + 1)]);
  assert.equal(await readBodyLimited(split.request, 20_000), json);
  // 6 667 three-byte characters: 6 667 characters, 20 001 bytes: over the limit.
  const wide = streamed([new TextEncoder().encode('ắ'.repeat(6667))]);
  assert.equal(await readBodyLimited(wide.request, 20_000), null);
  const fits = streamed([new TextEncoder().encode('ắ'.repeat(6666))]);
  assert.equal((await readBodyLimited(fits.request, 20_000)).length, 6666);
});

test('the same idempotency key with another inquiry is a 409', async () => {
  vi.spyOn(console, 'info').mockImplementation(() => {});
  const { POST } = await route({ INQUIRY_DELIVERY: 'log', NODE_ENV: 'test' });
  assert.equal((await POST(post(inquiry))).status, 201);
  const changed = await POST(post({ ...inquiry, contact: { company: 'Other Co', email: 'other@example.com' } }));
  assert.equal(changed.status, 409);
  assert.deepEqual(await changed.json(), { error: 'conflict' });
});

test('INQUIRY_DELIVERY=cms: 201 with the reference the CMS issued; a CMS failure is a 502', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  let status = 201;
  vi.stubGlobal('fetch', vi.fn(async () => ({ status, json: async () => ({ reference: 'HMV-2026-7KQ4XM', duplicate: false }) })));
  const { POST } = await route({
    INQUIRY_DELIVERY: 'cms',
    CMS_INQUIRY_URL: 'https://cms.example/api/v1/integrations/trade-inquiries',
    CMS_INQUIRY_SECRET: 'route-test-secret-0123456789abcdef',
  });
  const res = await POST(post(inquiry));
  assert.equal(res.status, 201);
  assert.deepEqual(await res.json(), { reference: 'HMV-2026-7KQ4XM' });
  status = 503;
  const failed = await POST(post({ ...inquiry, idempotencyKey: 'another-key-0002' }));
  assert.equal(failed.status, 502);
  vi.unstubAllGlobals();
});

// POST /api/route-assessment: the same HTTP handling, the route assessment's service and the Trade Desk's adapter, unless
// that is the CMS.
async function assessmentRoute(env = {}) {
  vi.resetModules();
  for (const [k, v] of Object.entries(env)) vi.stubEnv(k, v);
  return import('../../../../app/api/route-assessment/route.ts');
}
const assessmentPost = body => new Request('http://localhost/api/route-assessment', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

test('route assessment: 201 with a delivery adapter, 400 with its fields, 503 without one or with the CMS', async () => {
  const { assessment } = await import('../../../fixtures/route-assessment/assessment.js');
  vi.spyOn(console, 'info').mockImplementation(() => {});
  const { POST } = await assessmentRoute({ INQUIRY_DELIVERY: 'log', NODE_ENV: 'test' });
  const res = await POST(assessmentPost(assessment));
  assert.equal(res.status, 201);
  assert.match((await res.json()).reference, /^HMV-\d{4}-[A-Z0-9]{6}$/);
  const invalid = await POST(assessmentPost({ ...assessment, cargo: '' }));
  assert.deepEqual([invalid.status, await invalid.json()], [400, { error: 'invalid', fields: ['cargo'] }]);
  vi.unstubAllEnvs();
  assert.equal((await (await assessmentRoute({ INQUIRY_DELIVERY: '' })).POST(assessmentPost(assessment))).status, 503);
  vi.unstubAllEnvs();
  const cms = await assessmentRoute({ INQUIRY_DELIVERY: 'cms', CMS_INQUIRY_URL: 'https://cms.example/api/v1/integrations/trade-inquiries', CMS_INQUIRY_SECRET: 'x'.repeat(32) });
  assert.equal((await cms.POST(assessmentPost(assessment))).status, 503);
});

// POST /api/logistics-inquiry: the same HTTP handling, the general logistics service.
async function logisticsRoute(env = {}) {
  vi.resetModules();
  for (const [k, v] of Object.entries(env)) vi.stubEnv(k, v);
  return import('../../../../app/api/logistics-inquiry/route.ts');
}
const logisticsPost = body => new Request('http://localhost/api/logistics-inquiry', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

test('general logistics endpoint: 201 with a reference, 400 with its fields, 409, and the route assessment contract refused', async () => {
  const { assessment } = await import('../../../fixtures/route-assessment/assessment.js');
  const request = { ...assessment, service: 'general-logistics-inquiry', destination: 'Rotterdam, Netherlands' };
  vi.spyOn(console, 'info').mockImplementation(() => {});
  const { POST } = await logisticsRoute({ INQUIRY_DELIVERY: 'log', NODE_ENV: 'test' });
  const res = await POST(logisticsPost(request));
  assert.equal(res.status, 201);
  assert.match((await res.json()).reference, /^HMV-\d{4}-[A-Z0-9]{6}$/);
  const invalid = await POST(logisticsPost({ ...request, cargo: '', idempotencyKey: 'another-key-0001' }));
  assert.deepEqual([invalid.status, await invalid.json()], [400, { error: 'invalid', fields: ['cargo'] }]);
  const conflict = await POST(logisticsPost({ ...request, notes: 'changed' }));
  assert.deepEqual([conflict.status, await conflict.json()], [409, { error: 'conflict' }]);
  const mismatched = await POST(logisticsPost({ ...assessment, idempotencyKey: 'another-key-0002' }));
  assert.deepEqual([mismatched.status, await mismatched.json()], [400, { error: 'invalid', fields: ['service'] }]);
  vi.unstubAllEnvs();
  assert.equal((await (await logisticsRoute({ INQUIRY_DELIVERY: '' })).POST(logisticsPost(request))).status, 503);
  // The existing endpoint does not take the new service.
  vi.unstubAllEnvs();
  const existing = await assessmentRoute({ INQUIRY_DELIVERY: 'log', NODE_ENV: 'test' });
  const wrong = await existing.POST(assessmentPost({ ...request, idempotencyKey: 'another-key-0003' }));
  assert.deepEqual([wrong.status, await wrong.json()], [400, { error: 'invalid', fields: ['service'] }]);
});

// POST /api/commerce-cargo: the cargo program's assessment, aggregated volumes only, through the logistics delivery modes.
async function cargoRoute(env = {}) {
  vi.resetModules();
  for (const [k, v] of Object.entries(env)) vi.stubEnv(k, v);
  return import('../../../../app/api/commerce-cargo/route.ts');
}
const cargoPost = body => new Request('http://localhost/api/commerce-cargo', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

test('cargo program endpoint: 201 for aggregates, 400 for seller data sent straight to the API, each logistics contract on its own endpoint, 503 without the logistics modes', async () => {
  const { cargoRequest, sellerAdditions } = await import('../../../fixtures/route-assessment/cargo.js');
  vi.spyOn(console, 'info').mockImplementation(() => {});
  const { POST } = await cargoRoute({ INQUIRY_DELIVERY: 'log', NODE_ENV: 'test' });
  const res = await POST(cargoPost(cargoRequest));
  assert.equal(res.status, 201);
  assert.match((await res.json()).reference, /^HMV-\d{4}-[A-Z0-9]{6}$/);
  for (const addition of sellerAdditions) {
    const refused = await POST(cargoPost({ ...cargoRequest, ...addition, idempotencyKey: 'seller-data-0001' }));
    assert.equal(refused.status, 400);
    assert.ok((await refused.json()).fields.includes('unexpected'));
  }
  // The general logistics endpoint does not take the program's request, nor the program's endpoint a free-text inquiry.
  const { assessment } = await import('../../../fixtures/route-assessment/assessment.js');
  const general = { ...assessment, service: 'general-logistics-inquiry', destination: 'Rotterdam, Netherlands', idempotencyKey: 'general-key-0001' };
  const freeText = await POST(cargoPost(general));
  assert.equal(freeText.status, 400);
  assert.ok((await freeText.json()).fields.includes('unexpected'));
  vi.unstubAllEnvs();
  const logistics = await logisticsRoute({ INQUIRY_DELIVERY: 'log', NODE_ENV: 'test' });
  const wrong = await logistics.POST(logisticsPost({ ...cargoRequest, idempotencyKey: 'cargo-key-0002' }));
  assert.equal(wrong.status, 400);
  assert.ok((await wrong.json()).fields.includes('service'));
  vi.unstubAllEnvs();
  const fetchImpl = vi.fn();
  vi.stubGlobal('fetch', fetchImpl);
  for (const env of [{ INQUIRY_DELIVERY: '' }, { INQUIRY_DELIVERY: 'webhook', INQUIRY_WEBHOOK_URL: 'https://n8n.example/webhook/x' }]) {
    assert.equal((await (await cargoRoute(env)).POST(cargoPost(cargoRequest))).status, 503);
    vi.unstubAllEnvs();
  }
  assert.equal(fetchImpl.mock.calls.length, 0);
  vi.unstubAllGlobals();
});

test('general logistics endpoint: webhook, sheets+webhook and cms answer 503 and call nothing; /api/inquiry and /api/route-assessment keep those modes', async () => {
  const { assessment } = await import('../../../fixtures/route-assessment/assessment.js');
  const logistics = { ...assessment, service: 'general-logistics-inquiry', destination: 'Rotterdam, Netherlands' };
  const sheetsEnv = {
    GOOGLE_SHEETS_CLIENT_EMAIL: 'hmv-leads@hmv-test.iam.gserviceaccount.com',
    GOOGLE_SHEETS_PRIVATE_KEY: '-----BEGIN PRIVATE KEY-----\\nabc\\n-----END PRIVATE KEY-----\\n',
    GOOGLE_SHEETS_LEADS_ID: 'a'.repeat(44),
    GOOGLE_SHEETS_LEADS_TAB: 'Leads',
    GOOGLE_SHEETS_CONSOL_ID: 'b'.repeat(44),
    GOOGLE_SHEETS_CONSOL_TAB: 'Leads',
  };
  const modes = {
    webhook: { INQUIRY_DELIVERY: 'webhook', INQUIRY_WEBHOOK_URL: 'https://n8n.example/webhook/x' },
    'sheets+webhook': { INQUIRY_DELIVERY: 'sheets+webhook', INQUIRY_WEBHOOK_URL: 'https://n8n.example/webhook/x', ...sheetsEnv },
    cms: { INQUIRY_DELIVERY: 'cms', CMS_INQUIRY_URL: 'https://cms.example/api/v1/integrations/trade-inquiries', CMS_INQUIRY_SECRET: 'x'.repeat(32) },
  };
  for (const [mode, env] of Object.entries(modes)) {
    const fetchImpl = vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ reference: 'HMV-2026-7KQ4XM' }) }));
    vi.stubGlobal('fetch', fetchImpl);
    const blocked = await (await logisticsRoute(env)).POST(logisticsPost(logistics));
    assert.deepEqual([mode, blocked.status, await blocked.json()], [mode, 503, { error: 'unavailable' }]);
    assert.equal(fetchImpl.mock.calls.length, 0, `${mode}: nothing is sent to the webhook, the CMS or Google`);
    // Invalid input is still a 400, before any delivery question.
    assert.equal((await (await logisticsRoute(env)).POST(logisticsPost({ ...logistics, cargo: '' }))).status, 400);
    vi.unstubAllEnvs();
  }
  // The webhook still takes a route assessment and a commodity inquiry: those endpoints are unchanged.
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, status: 200 })));
  const webhook = modes.webhook;
  assert.equal((await (await assessmentRoute(webhook)).POST(assessmentPost(assessment))).status, 201);
  vi.unstubAllEnvs();
  assert.equal((await (await route(webhook)).POST(post(inquiry))).status, 201);
  vi.unstubAllGlobals();
});
