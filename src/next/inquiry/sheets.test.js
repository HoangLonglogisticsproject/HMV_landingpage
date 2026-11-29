import { afterEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { createVerify, generateKeyPairSync } from 'node:crypto';
import { assessment } from '../../features/route-assessment/fixtures/assessment.js';
import { validateInquiry } from '../../features/trade-desk/validation.js';
import { createInquiryService, toRecord } from './service.js';
import { createRouteAssessmentService } from './route-assessment.js';
import { deliveryAdapterFromEnv, failoverAdapter, memoryAdapter } from './adapters.js';
import { REQUIRED, columnLetter, findDuplicates, inspectHeader, readStored, sheetsAdapter } from './sheets.js';
import { verifySheets } from './sheets-verify.js';

const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048, publicKeyEncoding: { type: 'spki', format: 'pem' }, privateKeyEncoding: { type: 'pkcs8', format: 'pem' } });
const EMAIL = 'hmv-leads@hmv-test.iam.gserviceaccount.com';
const LEADS = { id: 'a'.repeat(44), tab: 'Inbound Leads' };
const CONSOL = { id: 'b'.repeat(44), tab: 'Consol Leads' };
// The sheets' own columns: the required ones among sales-management columns (Status, Owner) the adapter never fills.
const HEADER = ['Received At', 'Reference', 'Language', 'Product', 'Destination', 'Volume', 'Company', 'Contact Name', 'Business Email', 'WhatsApp / Phone', 'Source Page', 'Referrer', 'UTM Source', 'UTM Medium', 'UTM Campaign', 'Notes', 'Status', 'Owner', 'Idempotency Key', 'Raw Payload'];
const CONSOL_HEADER = ['Received At', 'Reference', 'Service', 'Origin', 'Destination', 'Volume', 'Cargo', 'Frequency', 'Company', 'Business Email', 'WhatsApp / Phone', 'Source Page', 'CTA Source', 'Referrer', 'UTM Source', 'UTM Medium', 'UTM Campaign', 'Idempotency Key', 'Raw Payload'];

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

/**
 * Google, in memory: the token endpoint and the Sheets values API of the sheets in `books` ({ id: { tab: rows } }).
 * `appendStatus`: the append's HTTP status; `confirm`: whether it says it updated a row; `store`: whether it keeps the row;
 * `clearStatus`: the clear's HTTP status.
 */
function google(books, { appendStatus = 200, confirm = true, store = true, clearStatus = 200 } = {}) {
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
    const letters = column => column.split('').reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;
    const a1 = kind.replace(/^values\//, '').replace(/:(append|clear)$/, '');
    const tab = a1.match(/^'((?:[^']|'')+)'!/)?.[1].replaceAll("''", "'");
    const rows = book[tab];
    if (kind.endsWith(':append')) {
      if (appendStatus !== 200) return reply(appendStatus, { error: { status: 'PERMISSION_DENIED', message: 'private text' } });
      if (store) rows.push(...JSON.parse(init.body).values);
      return reply(200, confirm ? { updates: { updatedRows: 1, updatedRange: `'${tab}'!A${rows.length}:Z${rows.length}` } } : {});
    }
    if (kind.endsWith(':clear')) {
      if (clearStatus !== 200) return reply(clearStatus, { error: { status: 'INTERNAL' } });
      const n = Number(a1.match(/!A(\d+):/)[1]);
      rows[n - 1] = rows[n - 1].map(() => '');
      return reply(200, {});
    }
    if (kind === 'values:batchGet') {
      return reply(200, { valueRanges: u.searchParams.getAll('ranges').map(r => {
        const col = letters(r.match(/!([A-Z]+)2:/)[1]);
        const values = book[r.match(/^'((?:[^']|'')+)'!/)[1].replaceAll("''", "'")].slice(1).map(row => row[col] ?? '');
        while (values.at(-1) === '') values.pop();
        return values.length ? { values: [values] } : {};
      }) });
    }
    const target = a1.slice(a1.indexOf('!') + 1);
    const wholeRow = target.match(/^(\d+):\d+$/);
    if (wholeRow) return reply(200, rows?.[wholeRow[1] - 1] ? { values: [rows[wholeRow[1] - 1]] } : {});
    const [, column, n] = target.match(/^([A-Z]+)(\d+)$/);
    const value = rows?.[n - 1]?.[letters(column)];
    return reply(200, value ? { values: [[value]] } : {});
  });
  return { fetchImpl, calls };
}
const adapter = (fetchImpl, targets = { leads: LEADS, consol: CONSOL }) => sheetsAdapter({ email: EMAIL, privateKey, targets, fetchImpl });
const books = () => ({ [LEADS.id]: { [LEADS.tab]: [HEADER] }, [CONSOL.id]: { [CONSOL.tab]: [CONSOL_HEADER] } });
const now = () => new Date('2026-11-29T08:00:00Z');
const cell = (rows, header, name, row = 1) => rows[row][header.indexOf(name)];
const record = () => toRecord(validateInquiry(inquiry()).value, { reference: 'HMV-2026-ABCDEF', createdAt: '2026-11-29T08:00:00.000Z' });

afterEach(() => vi.restoreAllMocks());

test('an inquiry is one row under the sheet\'s own headers; unknown columns stay blank, the phone and "=" stay text', async () => {
  const data = books();
  const { fetchImpl, calls } = google(data);
  const result = await createInquiryService({ adapter: adapter(fetchImpl), now })(inquiry());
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

test('a retry appends nothing and answers with the reference stored in the sheet, from any instance', async () => {
  const data = books();
  const { fetchImpl } = google(data);
  const sheet = adapter(fetchImpl);
  const first = await createInquiryService({ adapter: sheet, now })(inquiry());
  const again = await createInquiryService({ adapter: sheet, now: () => new Date('2026-11-29T08:05:00Z') })(inquiry());
  assert.equal(data[LEADS.id][LEADS.tab].length, 2);
  assert.deepEqual([again.status, again.reference], ['accepted', first.reference]);
  await createInquiryService({ adapter: sheet, now })(inquiry({ idempotencyKey: '11111111-2222-4333-8444-555555555555' }));
  assert.equal(data[LEADS.id][LEADS.tab].length, 3);
});

test('the same key with another inquiry is a conflict (409), from any instance, and stores nothing', async () => {
  const data = books();
  const { fetchImpl } = google(data);
  const sheet = adapter(fetchImpl);
  await createInquiryService({ adapter: sheet, now })(inquiry());
  const other = await createInquiryService({ adapter: sheet, now })(inquiry({ destination: 'Tokyo' }));
  assert.deepEqual(other, { status: 'conflict' });
  assert.equal(data[LEADS.id][LEADS.tab].length, 2);
  // Neither does the safety net take it: the key is stored.
  const net = memoryAdapter();
  const both = failoverAdapter(sheet, net);
  await assert.rejects(both.deliver({ ...record(), destination: 'Tokyo' }, { idempotencyKey: inquiry().idempotencyKey }), /another inquiry/);
  assert.equal(net.records.length, 0);
});

test('a stored row without a valid reference fails, repairs are manual, and the safety net is not used for it', async () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  const data = books();
  data[LEADS.id][LEADS.tab].push(HEADER.map(h => (h === 'Idempotency Key' ? inquiry().idempotencyKey : '')));
  const sheet = adapter(google(data).fetchImpl);
  assert.equal((await createInquiryService({ adapter: sheet, now })(inquiry())).status, 'failed');
  assert.equal(data[LEADS.id][LEADS.tab].length, 2);
  assert.match(error.mock.calls[0][0], /row 2 of "Inbound Leads" holds the key but no valid Reference: repair it/);
  const net = memoryAdapter();
  await assert.rejects(failoverAdapter(sheet, net).deliver(record(), { idempotencyKey: inquiry().idempotencyKey }), /repair it/);
  assert.equal(net.records.length, 0);
});

test('two instances delivering one key at once: one row remains, both answer with its reference', async () => {
  const data = books();
  const { fetchImpl } = google(data);
  const [a, b] = await Promise.all([1, 2].map(() => createInquiryService({ adapter: adapter(fetchImpl), now })(inquiry())));
  assert.deepEqual([a.status, b.status], ['accepted', 'accepted']);
  assert.equal(a.reference, b.reference);
  const rows = data[LEADS.id][LEADS.tab].slice(1);
  assert.equal(rows.length, 2);
  const kept = rows.filter(r => r[HEADER.indexOf('Idempotency Key')] === inquiry().idempotencyKey);
  assert.equal(kept.length, 1);
  assert.equal(kept[0][HEADER.indexOf('Reference')], a.reference);
  assert.ok(rows.some(r => r.every(c => c === '')));
  assert.deepEqual(await findDuplicates({ target: LEADS, email: EMAIL, privateKey, fetchImpl }), []);
});

test('a duplicate that cannot be cleared stays, is logged by key and row, and the inquiry is still delivered', async () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  const data = books();
  const { fetchImpl } = google(data, { clearStatus: 500 });
  const [a, b] = await Promise.all([1, 2].map(() => createInquiryService({ adapter: adapter(fetchImpl), now })(inquiry())));
  assert.deepEqual([a.status, b.status], ['accepted', 'accepted']);
  assert.match(error.mock.calls.flat().join('\n'), /inquiry 0f3b6d2e\S* duplicate row 3 of "Inbound Leads" left in the sheet \(Sheets clear responded 500 INTERNAL\): reconcile by Idempotency Key/);
  assert.deepEqual(await findDuplicates({ target: LEADS, email: EMAIL, privateKey, fetchImpl }), [{ key: inquiry().idempotencyKey, rows: [2, 3] }]);
});

test('a write the sheet does not hold afterwards is not delivered and is flagged as possibly stored', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const data = books();
  const failure = await adapter(google(data, { store: false }).fetchImpl).deliver(record(), { idempotencyKey: 'k' }).catch(e => e);
  assert.match(failure.message, /is not in the sheet after it was confirmed/);
  assert.equal(failure.possiblyDelivered, true);
});

test('a write that may have been stored is flagged; one that was certainly refused is not', async () => {
  const outcome = async options => adapter(google(books(), options).fetchImpl).deliver(record(), { idempotencyKey: 'k' }).catch(e => e);
  assert.equal((await outcome({ confirm: false })).possiblyDelivered, true);
  assert.equal((await outcome({ appendStatus: 503 })).possiblyDelivered, true);
  assert.equal((await outcome({ appendStatus: 403 })).possiblyDelivered, false);
  const sheet = google(books());
  const lost = vi.fn(async (url, init) => { if (String(url).includes(':append')) throw new TypeError('socket closed'); return sheet.fetchImpl(url, init); });
  assert.equal((await adapter(lost).deliver(record(), { idempotencyKey: 'k' }).catch(e => e)).possiblyDelivered, true);
});

test('a sheet missing any essential header, or A1, takes nothing: no field can vanish for an unrecognised column', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  for (const missing of REQUIRED.leads) {
    const data = books();
    data[LEADS.id][LEADS.tab] = [HEADER.filter(h => h !== missing)];
    const failure = await adapter(google(data).fetchImpl).deliver(record(), { idempotencyKey: 'k' }).catch(e => e);
    assert.equal(failure.message, `sheet "Inbound Leads" lacks: ${missing}`, missing);
    assert.equal(data[LEADS.id][LEADS.tab].length, 1);
  }
  const shifted = books();
  shifted[LEADS.id][LEADS.tab] = [['', ...HEADER]];
  assert.equal((await adapter(google(shifted).fetchImpl).deliver(record(), { idempotencyKey: 'k' }).catch(e => e)).message, 'sheet "Inbound Leads" lacks: a header in cell A1');
  // Headers are matched ignoring case, spacing and punctuation: a renamed-by-style header still counts.
  const styled = books();
  styled[LEADS.id][LEADS.tab] = [HEADER.map(h => h.toUpperCase().replace(' ', '_'))];
  await adapter(google(styled).fetchImpl).deliver(record(), { idempotencyKey: 'k' });
  assert.equal(styled[LEADS.id][LEADS.tab].length, 2);
  // An unknown extra column is left blank, never an error.
  const extra = books();
  extra[LEADS.id][LEADS.tab] = [[...HEADER, 'Deal Value']];
  await adapter(google(extra).fetchImpl).deliver(record(), { idempotencyKey: 'k' });
  assert.equal(extra[LEADS.id][LEADS.tab][1].at(-1), '');
});

test('a route assessment goes to the Consol sheet, never the commodity sheet; without one it is refused', async () => {
  const data = books();
  const { fetchImpl } = google(data);
  const result = await createRouteAssessmentService(adapter(fetchImpl), { now })(route());
  assert.equal(result.status, 'accepted');
  const rows = data[CONSOL.id][CONSOL.tab];
  assert.deepEqual(['Service', 'Origin', 'Destination', 'Cargo', 'Frequency', 'Business Email', 'CTA Source'].map(h => cell(rows, CONSOL_HEADER, h)),
    ['Vietnam–Cambodia Consolidation', 'Bình Dương, Việt Nam', 'Phnom Penh, Campuchia', 'Electronic components', 'Weekly', 'buyer@example.com', 'vi_route_assessment']);
  assert.equal(data[LEADS.id][LEADS.tab].length, 1);

  vi.spyOn(console, 'error').mockImplementation(() => {});
  const refused = await createRouteAssessmentService(adapter(fetchImpl, { leads: LEADS }), { now })(route());
  assert.equal(refused.status, 'failed');
  assert.equal(data[CONSOL.id][CONSOL.tab].length, 2);
});

test('failures are not delivered and say nothing about the lead: an unconfirmed row, a denied write, an unknown sheet', async () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  const run = async (data, options, targets) => createInquiryService({ adapter: adapter(google(data, options).fetchImpl, targets), now })(inquiry());
  assert.equal((await run(books(), { confirm: false })).status, 'failed');
  assert.equal((await run(books(), { appendStatus: 403 })).status, 'failed');
  assert.equal((await run(books(), {}, { leads: { id: 'c'.repeat(44), tab: 'x' } })).status, 'failed');
  const logged = error.mock.calls.flat().join('\n');
  assert.match(logged, /Sheets append responded 403 PERMISSION_DENIED/);
  assert.doesNotMatch(logged, /buyer@example\.com|0912345678|private text/);
});

test('the access token is requested once and reused; a rejected token request fails the delivery without writing', async () => {
  const { fetchImpl, calls } = google(books());
  const submit = createInquiryService({ adapter: adapter(fetchImpl), now });
  await submit(inquiry());
  await submit(inquiry({ idempotencyKey: '11111111-2222-4333-8444-555555555555' }));
  assert.equal(calls.filter(c => c.path === '/token').length, 1);

  vi.spyOn(console, 'error').mockImplementation(() => {});
  const denied = vi.fn(async () => ({ ok: false, status: 400, json: async () => ({ error: 'invalid_grant' }) }));
  assert.equal((await createInquiryService({ adapter: adapter(denied), now })(inquiry())).status, 'failed');
  assert.equal(denied.mock.calls.length, 1);
});

test('column letters follow the sheet: Z, AA, AB, AZ, BA', () => {
  assert.deepEqual([0, 25, 26, 27, 51, 52].map(columnLetter), ['A', 'Z', 'AA', 'AB', 'AZ', 'BA']);
});

test('the setup check reports what the sheet fills, leaves blank and lacks; stored rows and duplicate keys can be read back', async () => {
  const data = books();
  const { fetchImpl } = google(data);
  const auth = { email: EMAIL, privateKey, fetchImpl };
  const report = await inspectHeader({ target: LEADS, kind: 'leads', ...auth });
  assert.deepEqual(report.left_blank, ['Status', 'Owner']);
  assert.deepEqual(report.missing_required, []);
  assert.ok(report.filled.includes('Idempotency Key') && report.not_in_sheet.includes('Cargo'));
  assert.deepEqual((await inspectHeader({ target: CONSOL, kind: 'leads', ...auth })).missing_required, ['Product']);
  const bare = books();
  bare[LEADS.id][LEADS.tab] = [['Name']];
  assert.equal((await inspectHeader({ target: LEADS, kind: 'consol', email: EMAIL, privateKey, fetchImpl: google(bare).fetchImpl })).missing_required.length, REQUIRED.consol.length);

  await adapter(fetchImpl).deliver(record(), { idempotencyKey: 'k1' });
  const [stored] = await readStored({ target: LEADS, key: 'k1', ...auth });
  assert.deepEqual([stored.row, stored.values.reference, stored.values.whatsappphone], [2, 'HMV-2026-ABCDEF', '0912345678']);
  assert.deepEqual(await readStored({ target: LEADS, key: 'nope', ...auth }), []);
  data[LEADS.id][LEADS.tab].push([...data[LEADS.id][LEADS.tab][1]]);
  assert.deepEqual(await findDuplicates({ target: LEADS, ...auth }), [{ key: 'k1', rows: [2, 3] }]);
  const keyless = books();
  keyless[LEADS.id][LEADS.tab] = [['Name']];
  const none = { email: EMAIL, privateKey, fetchImpl: google(keyless).fetchImpl };
  assert.deepEqual([await readStored({ target: LEADS, key: 'k', ...none }), await findDuplicates({ target: LEADS, ...none })], [[], []]);
});

test('the real-sheet verification passes on a sheet that behaves, and names what fails otherwise', async () => {
  const run = (data, targets = { leads: LEADS, consol: CONSOL }) => verifySheets({ targets, email: EMAIL, privateKey, fetchImpl: google(data).fetchImpl });
  const passed = await run(books());
  assert.deepEqual(passed.filter(c => !c.ok), []);
  assert.deepEqual([...new Set(passed.map(c => c.sheet))], ['leads', 'consol']);
  assert.ok(passed.length >= 28);

  const lacking = books();
  lacking[LEADS.id][LEADS.tab] = [HEADER.filter(h => h !== 'UTM Campaign')];
  const failed = (await run(lacking, { leads: LEADS })).filter(c => !c.ok);
  assert.deepEqual(failed.map(c => [c.sheet, c.check, c.detail]), [['leads', 'required headers', 'UTM Campaign'], ['consol', 'configured', 'no test sheet configured for this destination']]);

  // A sheet that mangles the phone (a number without its zero) is reported, not passed.
  const data = books();
  const sheet = google(data);
  const mangling = vi.fn(async (url, init) => {
    const reply = await sheet.fetchImpl(url, init);
    if (init?.method === 'POST' && String(url).includes(':append')) for (const row of data[LEADS.id][LEADS.tab].slice(1)) row[HEADER.indexOf('WhatsApp / Phone')] = 900000000;
    return reply;
  });
  const mangled = await verifySheets({ targets: { leads: LEADS, consol: CONSOL }, email: EMAIL, privateKey, fetchImpl: mangling });
  assert.deepEqual(mangled.filter(c => !c.ok && c.sheet === 'leads').map(c => c.check), ['phone kept as text with its leading zero']);
});

test('failover: the secondary gets the inquiry only when the primary certainly did not store it, and the failure is logged without contact details', async () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  const primary = memoryAdapter();
  const secondary = memoryAdapter();
  const both = failoverAdapter(primary, secondary);
  const given = { contact: { email: 'buyer@example.com' } };
  await both.deliver(given, { idempotencyKey: 'k1' });
  assert.deepEqual([primary.records.length, secondary.records.length], [1, 0]);
  primary.deliver = async () => { throw new Error('sheet down'); };
  await both.deliver(given, { idempotencyKey: 'k2' });
  assert.equal(secondary.records.length, 1);
  assert.equal(both.name, 'memory');
  assert.match(error.mock.calls[0][0], /inquiry k2: memory failed \(sheet down\), trying memory/);
  assert.doesNotMatch(error.mock.calls[0][0], /buyer@example\.com/);
  // An unanswered write may be stored: no second delivery.
  primary.deliver = async () => { throw Object.assign(new Error('timed out'), { possiblyDelivered: true }); };
  await assert.rejects(both.deliver(given, { idempotencyKey: 'k4' }), /timed out/);
  assert.equal(secondary.records.length, 1);
  primary.deliver = async () => { throw new Error('sheet down'); };
  secondary.deliver = async () => { throw new Error('webhook down'); };
  await assert.rejects(both.deliver(given, { idempotencyKey: 'k3' }), /webhook down/);
});

test('INQUIRY_DELIVERY=sheets and sheets+webhook: complete variables or no adapter; sheets then webhook fit the browser\'s 15 s', () => {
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

test('the timeouts: each attempt of sheets+webhook gets 6 s, sheets alone 10 s', async () => {
  const spy = vi.spyOn(AbortSignal, 'timeout');
  const env = {
    GOOGLE_SHEETS_CLIENT_EMAIL: EMAIL,
    GOOGLE_SHEETS_PRIVATE_KEY: privateKey.replaceAll('\n', '\\n'),
    GOOGLE_SHEETS_LEADS_ID: LEADS.id,
    GOOGLE_SHEETS_LEADS_TAB: LEADS.tab,
    INQUIRY_WEBHOOK_URL: 'https://n8n.example/webhook/x',
  };
  const fetchSpy = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'));
  vi.spyOn(console, 'error').mockImplementation(() => {});
  await deliveryAdapterFromEnv({ ...env, INQUIRY_DELIVERY: 'sheets' }).deliver(record(), { idempotencyKey: 'k' }).catch(() => {});
  await deliveryAdapterFromEnv({ ...env, INQUIRY_DELIVERY: 'sheets+webhook' }).deliver(record(), { idempotencyKey: 'k' }).catch(() => {});
  assert.deepEqual(spy.mock.calls.map(c => c[0]), [10_000, 6_000, 6_000]);
  assert.ok(fetchSpy.mock.calls.length >= 3);
});
