import { afterEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { createVerify, generateKeyPairSync } from 'node:crypto';
import { assessment } from '../../features/route-assessment/fixtures/assessment.js';
import { validateInquiry } from '../../features/trade-desk/validation.js';
import { createInquiryService, toRecord } from './service.js';
import { createRouteAssessmentService } from './route-assessment.js';
import { deliveryAdapterFromEnv, failoverAdapter, memoryAdapter } from './adapters.js';
import { columnLetter, inspectHeader, sheetsAdapter } from './sheets.js';

const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048, publicKeyEncoding: { type: 'spki', format: 'pem' }, privateKeyEncoding: { type: 'pkcs8', format: 'pem' } });
const EMAIL = 'hmv-leads@hmv-test.iam.gserviceaccount.com';
const LEADS = { id: 'a'.repeat(44), tab: 'Inbound Leads' };
const CONSOL = { id: 'b'.repeat(44), tab: "Consol Leads" };
const HEADER = ['Received At', 'Reference', 'Language', 'Product', 'Destination', 'Volume', 'Company', 'Contact Name', 'Business Email', 'WhatsApp / Phone', 'Source Page', 'Referrer', 'UTM Source', 'Notes', 'Status', 'Owner', 'Idempotency Key', 'Raw Payload'];
const CONSOL_HEADER = ['Received At', 'Reference', 'Service', 'Cargo', 'Frequency', 'Business Email', 'CTA Source', 'Idempotency Key'];

const inquiry = overrides => ({
  idempotencyKey: '0f3b6d2e-1c4a-4e8b-9a77-2f1d3c4b5a69',
  locale: 'vi',
  product: 'dried-cassava-chips',
  origin: '',
  destination: 'Singapore',
  volume: { amount: '500', unit: 'mt_month' },
  requirements: {},
  notes: '=HYPERLINK("http://evil.example")',
  contact: { company: 'Example Co', email: 'buyer@example.com', name: 'Linh', phone: '0912345678' },
  consent: { contact: true },
  context: { page: '/vi/san-pham/san-lat-kho', landingPage: '/vi', referrer: 'https://www.google.com', utm: { source: 'li', medium: '', campaign: '' } },
  ...overrides,
});
const route = () => ({ ...assessment, frequency: 'Weekly', cargo: 'Electronic components' });

/** Google, in memory: the token endpoint and the Sheets values API of the sheets in `books` ({ id: { tab: rows } }). */
function google(books, { appendStatus = 200, confirm = true } = {}) {
  const calls = [];
  const fetchImpl = vi.fn(async (url, init = {}) => {
    const u = new URL(url);
    calls.push({ method: init.method ?? 'GET', path: decodeURIComponent(u.pathname), search: u.search, init });
    const reply = (status, body) => ({ ok: status < 400, status, json: async () => body });
    if (u.origin + u.pathname === 'https://oauth2.googleapis.com/token') {
      const [header, claims, signature] = new URLSearchParams(init.body).get('assertion').split('.');
      assert.ok(createVerify('RSA-SHA256').update(`${header}.${claims}`).verify(publicKey, signature, 'base64url'));
      return reply(200, { access_token: 'token-1', expires_in: 3600 });
    }
    assert.equal(init.headers.authorization, 'Bearer token-1');
    const [, id, kind] = decodeURIComponent(u.pathname).match(/spreadsheets\/([^/]+)\/(.*)$/);
    const book = books[id];
    if (!book) return reply(404, { error: { status: 'NOT_FOUND' } });
    const tabOf = a1 => a1.match(/^'((?:[^']|'')+)'!/)[1].replaceAll("''", "'");
    if (kind.endsWith(':append')) {
      if (appendStatus !== 200) return reply(appendStatus, { error: { status: 'PERMISSION_DENIED', message: 'private text' } });
      const rows = book[tabOf(kind.slice('values/'.length))];
      rows.push(...JSON.parse(init.body).values);
      return reply(200, confirm ? { updates: { updatedRows: 1 } } : {});
    }
    if (kind === 'values:batchGet') {
      return reply(200, { valueRanges: u.searchParams.getAll('ranges').map(r => {
        const col = r.match(/!([A-Z]+)2:/)[1].split('').reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;
        const values = book[tabOf(r)].slice(1).map(row => row[col] ?? '');
        while (values.at(-1) === '') values.pop();
        return values.length ? { values: [values] } : {};
      }) });
    }
    const rows = book[tabOf(kind.slice('values/'.length))];
    return reply(200, rows ? { values: [rows[0]] } : {});
  });
  return { fetchImpl, calls };
}
const adapter = (fetchImpl, targets = { leads: LEADS, consol: CONSOL }) => sheetsAdapter({ email: EMAIL, privateKey, targets, fetchImpl });
const books = () => ({ [LEADS.id]: { [LEADS.tab]: [HEADER] }, [CONSOL.id]: { [CONSOL.tab]: [CONSOL_HEADER] } });
const now = () => new Date('2026-11-29T08:00:00Z');
const cell = (rows, header, name, row = 1) => rows[row][header.indexOf(name)];

afterEach(() => vi.restoreAllMocks());

test('an inquiry is one row under the sheet\'s own headers; unknown columns stay blank, the phone and "=" stay text', async () => {
  const data = books();
  const { fetchImpl, calls } = google(data);
  const submit = createInquiryService({ adapter: adapter(fetchImpl), now });
  const result = await submit(inquiry());
  assert.equal(result.status, 'accepted');
  const rows = data[LEADS.id][LEADS.tab];
  assert.equal(rows.length, 2);
  assert.equal(rows[1].length, HEADER.length);
  assert.equal(cell(rows, HEADER, 'Reference'), result.reference);
  assert.equal(cell(rows, HEADER, 'Received At'), '2026-11-29T08:00:00.000Z');
  assert.deepEqual(['Language', 'Product', 'Destination', 'Volume', 'Company', 'Contact Name', 'Business Email', 'Source Page', 'Referrer', 'UTM Source'].map(h => cell(rows, HEADER, h)),
    ['vi', 'Dried cassava chips', 'Singapore', '500 MT / month', 'Example Co', 'Linh', 'buyer@example.com', '/vi/san-pham/san-lat-kho', 'https://www.google.com', 'li']);
  assert.equal(cell(rows, HEADER, 'WhatsApp / Phone'), '0912345678');
  assert.equal(cell(rows, HEADER, 'Notes'), '=HYPERLINK("http://evil.example")');
  assert.deepEqual([cell(rows, HEADER, 'Status'), cell(rows, HEADER, 'Owner')], ['', '']);
  assert.equal(cell(rows, HEADER, 'Idempotency Key'), inquiry().idempotencyKey);
  const payload = JSON.parse(cell(rows, HEADER, 'Raw Payload'));
  assert.deepEqual([payload.reference, payload.contact.phone, payload.product.id], [result.reference, '0912345678', 'dried-cassava-chips']);
  // RAW: Sheets stores the strings as given, so no leading zero is lost and nothing is evaluated.
  assert.match(calls.find(c => c.path.endsWith(':append')).search, /valueInputOption=RAW/);
});

test('a retry of the same inquiry appends nothing and answers with the reference stored in the sheet', async () => {
  const data = books();
  const { fetchImpl } = google(data);
  const sheet = adapter(fetchImpl);
  const first = await createInquiryService({ adapter: sheet, now })(inquiry());
  // Another server instance (no shared cache) gets the same inquiry again.
  const again = await createInquiryService({ adapter: sheet, now: () => new Date('2026-11-29T08:05:00Z') })(inquiry());
  assert.equal(data[LEADS.id][LEADS.tab].length, 2);
  assert.deepEqual([again.status, again.reference], ['accepted', first.reference]);
  // A different submission is a second row.
  await createInquiryService({ adapter: sheet, now })(inquiry({ idempotencyKey: '11111111-2222-4333-8444-555555555555' }));
  assert.equal(data[LEADS.id][LEADS.tab].length, 3);
});

test('a stored row without a valid reference is not answered with an invented one: it fails until the row is repaired', async () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  const data = books();
  data[LEADS.id][LEADS.tab].push(HEADER.map(h => (h === 'Idempotency Key' ? inquiry().idempotencyKey : '')));
  const result = await createInquiryService({ adapter: adapter(google(data).fetchImpl), now })(inquiry());
  assert.equal(result.status, 'failed');
  assert.equal(data[LEADS.id][LEADS.tab].length, 2);
  assert.match(error.mock.calls[0][0], /stored row 2 of "Inbound Leads" has no valid Reference: repair it/);
});

test('a header that does not start in A1 is refused before anything is written', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const data = books();
  data[LEADS.id][LEADS.tab] = [['', ...HEADER]];
  assert.equal((await createInquiryService({ adapter: adapter(google(data).fetchImpl), now })(inquiry())).status, 'failed');
  assert.equal(data[LEADS.id][LEADS.tab].length, 1);
});

test('a write that may have been stored is flagged; one that was certainly refused is not', async () => {
  const record = toRecord(validateInquiry(inquiry()).value, { reference: 'HMV-2026-ABCDEF', createdAt: '2026-11-29T08:00:00.000Z' });
  const outcome = async options => adapter(google(books(), options).fetchImpl).deliver(record, { idempotencyKey: 'k' }).catch(e => e);
  assert.equal((await outcome({ confirm: false })).possiblyDelivered, true);
  assert.equal((await outcome({ appendStatus: 503 })).possiblyDelivered, true);
  assert.equal((await outcome({ appendStatus: 403 })).possiblyDelivered, false);
  const sheet = google(books());
  const lost = vi.fn(async (url, init) => { if (String(url).includes(':append')) throw new TypeError('socket closed'); return sheet.fetchImpl(url, init); });
  assert.equal((await adapter(lost).deliver(record, { idempotencyKey: 'k' }).catch(e => e)).possiblyDelivered, true);
});

test('a route assessment goes to the Consol sheet, never the commodity sheet; without one it is refused', async () => {
  const data = books();
  const { fetchImpl } = google(data);
  const result = await createRouteAssessmentService(adapter(fetchImpl), { now })(route());
  assert.equal(result.status, 'accepted');
  const rows = data[CONSOL.id][CONSOL.tab];
  assert.deepEqual(['Service', 'Cargo', 'Frequency', 'Business Email', 'CTA Source'].map(h => cell(rows, CONSOL_HEADER, h)),
    ['Vietnam–Cambodia Consolidation', 'Electronic components', 'Weekly', 'buyer@example.com', 'vi_route_assessment']);
  assert.equal(data[LEADS.id][LEADS.tab].length, 1);

  vi.spyOn(console, 'error').mockImplementation(() => {});
  const refused = await createRouteAssessmentService(adapter(fetchImpl, { leads: LEADS }), { now })(route());
  assert.equal(refused.status, 'failed');
  assert.equal(data[CONSOL.id][CONSOL.tab].length, 2);
});

test('failures are not delivered and say nothing about the lead: an unconfirmed row, a denied write, a sheet without the keys, an unknown sheet', async () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  const run = async (data, options, targets) => createInquiryService({ adapter: adapter(google(data, options).fetchImpl, targets), now })(inquiry());
  assert.equal((await run(books(), { confirm: false })).status, 'failed');
  assert.equal((await run(books(), { appendStatus: 403 })).status, 'failed');
  const keyless = books();
  keyless[LEADS.id][LEADS.tab] = [HEADER.filter(h => h !== 'Idempotency Key')];
  assert.equal((await run(keyless)).status, 'failed');
  assert.equal((await run(books(), {}, { leads: { id: 'c'.repeat(44), tab: 'x' } })).status, 'failed');
  const logged = error.mock.calls.flat().join('\n');
  assert.match(logged, /Sheets append responded 403 PERMISSION_DENIED/);
  assert.match(logged, /needs the headers "Reference" and "Idempotency Key"/);
  assert.doesNotMatch(logged, /buyer@example\.com|0912345678|private text/);
});

test('the access token is requested once and reused; the sheet is opened with it only', async () => {
  const { fetchImpl, calls } = google(books());
  const sheet = adapter(fetchImpl);
  const submit = createInquiryService({ adapter: sheet, now });
  await submit(inquiry());
  await submit(inquiry({ idempotencyKey: '11111111-2222-4333-8444-555555555555' }));
  assert.equal(calls.filter(c => c.path === '/token').length, 1);
});

test('a rejected token request fails the delivery without writing', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const fetchImpl = vi.fn(async () => ({ ok: false, status: 400, json: async () => ({ error: 'invalid_grant' }) }));
  assert.equal((await createInquiryService({ adapter: adapter(fetchImpl), now })(inquiry())).status, 'failed');
  assert.equal(fetchImpl.mock.calls.length, 1);
});

test('column letters follow the sheet: Z, AA, AB, AZ, BA', () => {
  assert.deepEqual([0, 25, 26, 27, 51, 52].map(columnLetter), ['A', 'Z', 'AA', 'AB', 'AZ', 'BA']);
});

test('the setup check reports what the sheet fills, leaves blank and lacks', async () => {
  const { fetchImpl } = google(books());
  const report = await inspectHeader({ email: EMAIL, privateKey, ...LEADS, fetchImpl });
  assert.deepEqual(report.left_blank, ['Status', 'Owner']);
  assert.deepEqual(report.missing_required, []);
  assert.ok(report.filled.includes('Idempotency Key') && report.not_in_sheet.includes('Cargo'));
  const bare = books();
  bare[LEADS.id][LEADS.tab] = [['Name']];
  assert.deepEqual((await inspectHeader({ email: EMAIL, privateKey, ...LEADS, fetchImpl: google(bare).fetchImpl })).missing_required, ['Reference', 'Idempotency Key']);
  const shifted = books();
  shifted[LEADS.id][LEADS.tab] = [['', ...HEADER]];
  assert.deepEqual((await inspectHeader({ email: EMAIL, privateKey, ...LEADS, fetchImpl: google(shifted).fetchImpl })).missing_required, ['a header in cell A1']);
  const empty = books();
  delete empty[LEADS.id][LEADS.tab];
  assert.deepEqual((await inspectHeader({ email: EMAIL, privateKey, ...LEADS, fetchImpl: google(empty).fetchImpl })).filled, []);
});

test('failover: the secondary gets the inquiry only when the primary fails, and the failure is logged without contact details', async () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  const primary = memoryAdapter();
  const secondary = memoryAdapter();
  const both = failoverAdapter(primary, secondary);
  const record = { contact: { email: 'buyer@example.com' } };
  await both.deliver(record, { idempotencyKey: 'k1' });
  assert.deepEqual([primary.records.length, secondary.records.length], [1, 0]);
  primary.deliver = async () => { throw new Error('sheet down'); };
  await both.deliver(record, { idempotencyKey: 'k2' });
  assert.equal(secondary.records.length, 1);
  assert.equal(both.name, 'memory');
  assert.match(error.mock.calls[0][0], /inquiry k2: memory failed \(sheet down\), trying memory/);
  assert.doesNotMatch(error.mock.calls[0][0], /buyer@example\.com/);
  // An unanswered write may be stored: no second delivery.
  primary.deliver = async () => { throw Object.assign(new Error('timed out'), { possiblyDelivered: true }); };
  await assert.rejects(both.deliver(record, { idempotencyKey: 'k4' }), /timed out/);
  assert.equal(secondary.records.length, 1);
  primary.deliver = async () => { throw new Error('sheet down'); };
  secondary.deliver = async () => { throw new Error('webhook down'); };
  await assert.rejects(both.deliver(record, { idempotencyKey: 'k3' }), /webhook down/);
});

test('INQUIRY_DELIVERY=sheets and sheets+webhook: complete variables or no adapter', () => {
  const env = {
    INQUIRY_DELIVERY: 'sheets',
    GOOGLE_SHEETS_CLIENT_EMAIL: EMAIL,
    GOOGLE_SHEETS_PRIVATE_KEY: privateKey.replaceAll('\n', '\\n'),
    GOOGLE_SHEETS_LEADS_ID: LEADS.id,
    GOOGLE_SHEETS_LEADS_TAB: LEADS.tab,
  };
  assert.equal(deliveryAdapterFromEnv(env).name, 'sheets');
  assert.equal(deliveryAdapterFromEnv({ ...env, GOOGLE_SHEETS_CONSOL_ID: CONSOL.id, GOOGLE_SHEETS_CONSOL_TAB: CONSOL.tab }).name, 'sheets');
  for (const missing of ['GOOGLE_SHEETS_CLIENT_EMAIL', 'GOOGLE_SHEETS_PRIVATE_KEY', 'GOOGLE_SHEETS_LEADS_ID', 'GOOGLE_SHEETS_LEADS_TAB']) {
    assert.equal(deliveryAdapterFromEnv({ ...env, [missing]: undefined }), null, missing);
  }
  assert.equal(deliveryAdapterFromEnv({ ...env, GOOGLE_SHEETS_LEADS_ID: 'not a sheet id/../' }), null);
  const withWebhook = { ...env, INQUIRY_DELIVERY: 'sheets+webhook', INQUIRY_WEBHOOK_URL: 'https://n8n.example/webhook/x' };
  assert.equal(deliveryAdapterFromEnv(withWebhook).name, 'sheets');
  assert.equal(deliveryAdapterFromEnv({ ...withWebhook, INQUIRY_WEBHOOK_URL: 'http://n8n.example/x' }), null);
  assert.equal(deliveryAdapterFromEnv({ ...withWebhook, GOOGLE_SHEETS_LEADS_TAB: '' }), null);
});
