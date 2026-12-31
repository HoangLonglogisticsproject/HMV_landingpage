import { afterEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { createVerify, generateKeyPairSync } from 'node:crypto';
import { assessment } from '../../../fixtures/route-assessment/assessment.js';
import { SELLER, cargoRequest, sellerAdditions } from '../../../fixtures/route-assessment/cargo.js';
import { CONSENT_VERSION } from '@/features/inquiries/consentText.js';
import { validateInquiry } from '@/features/trade-desk/validation.js';
import { createInquiryService, toRecord } from '@/next/inquiry/service.js';
import { createCommerceCargoService, createGeneralLogisticsService, createRouteAssessmentService, logisticsAdapterFromEnv } from '@/next/inquiry/route-assessment.js';
import { emptyBrief, toInquiry } from '@/features/trade-desk/brief.js';
import { deliveryAdapterFromEnv, failoverAdapter, memoryAdapter } from '@/next/inquiry/adapters.js';
import { leadMessage, seenChannels, sendTestMessage, telegramFromEnv, telegramNotifier } from '@/next/inquiry/telegram.js';
import { MANAGEMENT, REQUIRED, columnLetter, findDuplicates, inspectHeader, privateKeyFrom, readStored, sheetsAdapter } from '@/next/inquiry/sheets.js';
import { verifySheets } from '@/next/inquiry/sheets-verify.js';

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
  consent: { contact: true, version: CONSENT_VERSION },
  context: { page: '/vi/san-pham/san-lat-kho', landingPage: '/vi', referrer: 'https://www.google.com', utm: { source: 'li', medium: '', campaign: '' } },
  ...overrides,
});
const route = () => ({ ...assessment, frequency: 'Weekly', cargo: 'Electronic components' });

/**
 * Google, in memory: the token endpoint and the Sheets values API of the sheets in `books` ({ id: { tab: rows } }).
 * `appendStatus`: the append's HTTP status; `confirm`: whether it says it updated a row; `store`: whether it keeps the row;
 * Nothing is ever deleted or cleared: a request for it fails the test.
 */
function google(books, { appendStatus = 200, confirm = true, store = true } = {}) {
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
    assert.ok(!kind.endsWith(':clear') && !kind.includes('batchUpdate') && (init.method ?? 'GET') !== 'DELETE', `unexpected destructive call ${kind}`);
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
  assert.match(error.mock.calls[0][0], /the first row of "Inbound Leads" holding the key has no valid Reference: repair it/);
  const net = memoryAdapter();
  await assert.rejects(failoverAdapter(sheet, net).deliver(record(), { idempotencyKey: inquiry().idempotencyKey }), /repair it/);
  assert.equal(net.records.length, 0);
});

test('two instances delivering one key at once: both rows are kept, nothing is deleted, both buyers get the first row\'s reference', async () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  const data = books();
  const { fetchImpl, calls } = google(data);
  const [a, b] = await Promise.all([1, 2].map(() => createInquiryService({ adapter: adapter(fetchImpl), now })(inquiry())));
  assert.deepEqual([a.status, b.status], ['accepted', 'accepted']);
  assert.equal(a.reference, b.reference);
  const rows = data[LEADS.id][LEADS.tab].slice(1);
  assert.equal(rows.length, 2);
  assert.ok(rows.every(r => r[HEADER.indexOf('Idempotency Key')] === inquiry().idempotencyKey && r[HEADER.indexOf('Company')] === 'Example Co'));
  assert.equal(rows[0][HEADER.indexOf('Reference')], a.reference);
  assert.match(error.mock.calls.flat().join(' '), /inquiry 0f3b6d2e\S* the key is in 2 rows of "Inbound Leads": reconcile by Idempotency Key \(nothing was deleted\)/);
  assert.ok(calls.every(c => !c.path.endsWith(':clear') && c.method !== 'DELETE'));
  // The reconciliation lists the key (rows move when sales sorts: the key is what identifies them).
  assert.deepEqual(await findDuplicates({ target: LEADS, email: EMAIL, privateKey, fetchImpl }), [{ key: inquiry().idempotencyKey, rows: [2, 3] }]);
});

test('two instances with one key and different inquiries: the later detection is a conflict, both rows are kept', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const data = books();
  const { fetchImpl } = google(data);
  const [a, b] = await Promise.all([inquiry(), inquiry({ destination: 'Tokyo' })].map(value => createInquiryService({ adapter: adapter(fetchImpl), now })(value)));
  assert.deepEqual([a.status, b.status], ['accepted', 'conflict']);
  assert.equal(data[LEADS.id][LEADS.tab].length, 3);
});

test('once the key is seen, a failure reading the stored row or its payload never reaches the safety net', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const data = books();
  const sheet = google(data);
  await adapter(sheet.fetchImpl).deliver(record(), { idempotencyKey: inquiry().idempotencyKey });
  const net = memoryAdapter();
  // The payload cell cannot be read.
  const unreadable = vi.fn(async (url, init) => { if (String(url).includes('UNFORMATTED_VALUE')) throw new TypeError('socket closed'); return sheet.fetchImpl(url, init); });
  const failure = await failoverAdapter(adapter(unreadable), net).deliver(record(), { idempotencyKey: inquiry().idempotencyKey }).catch(e => e);
  assert.deepEqual([failure.message, failure.possiblyDelivered, net.records.length], ['socket closed', true, 0]);
  // The read-back after a confirmed append cannot be made: the row is stored, so the buyer is not told it failed (a resend,
  // edited, would be a second lead); the safety net takes nothing and the missed check is logged by key.
  let reads = 0;
  const lateFailure = vi.fn(async (url, init) => { if (String(url).includes('batchGet') && String(url).includes(LEADS.id) && ++reads === 2) throw new TypeError('socket closed'); return sheet.fetchImpl(url, init); });
  const stored = await failoverAdapter(adapter(lateFailure), net).deliver(record(), { idempotencyKey: 'another-key' });
  assert.deepEqual([stored, net.records.length, data[LEADS.id][LEADS.tab].length], [undefined, 0, 3]);
  assert.match(String(console.error.mock.calls.at(-1)?.[0]), /another-key: stored in "Inbound Leads", read-back not made/);
  // A payload that is not JSON cannot be compared: the key counts as the same inquiry and the stored reference is returned.
  data[LEADS.id][LEADS.tab][1][HEADER.indexOf('Raw Payload')] = '{not json';
  assert.deepEqual(await adapter(sheet.fetchImpl).deliver(record(), { idempotencyKey: inquiry().idempotencyKey }), { reference: 'HMV-2026-ABCDEF' });
});

test('a write the sheet does not hold afterwards is not delivered and is flagged as possibly stored', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const data = books();
  const failure = await adapter(google(data, { store: false }).fetchImpl).deliver(record(), { idempotencyKey: 'k' }).catch(e => e);
  assert.match(failure.message, /the row Sheets confirmed is not in "Inbound Leads"/);
  assert.equal(failure.possiblyDelivered, true);
});

test('a write that may have been stored is flagged; one that was certainly refused is not', async () => {
  const outcome = async options => adapter(google(books(), options).fetchImpl).deliver(record(), { idempotencyKey: 'k' }).catch(e => e);
  assert.equal((await outcome({ confirm: false, store: false })).possiblyDelivered, true);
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

test('a row from before the consent versions and the classification: its retry is the same inquiry, not a conflict', async () => {
  const data = books();
  const { fetchImpl } = google(data);
  const { reference } = await createInquiryService({ adapter: adapter(fetchImpl), now })(inquiry());
  const row = data[LEADS.id][LEADS.tab][1];
  const { classification, consent, ...old } = JSON.parse(row[HEADER.indexOf('Raw Payload')]);
  assert.deepEqual(classification, { leadGroup: 'Agricultural', brand: 'HMV Global AgriTrade', serviceCategory: 'Raw Materials', inquiryType: 'RFQ' });
  row[HEADER.indexOf('Raw Payload')] = JSON.stringify({ ...old, consent: { contactAcceptedAt: consent.processingReceivedAt } });
  assert.deepEqual(await createInquiryService({ adapter: adapter(fetchImpl), now })(inquiry()), { status: 'accepted', reference });
  assert.equal(data[LEADS.id][LEADS.tab].length, 2);
});

test('nothing the customer gave is in any log, at any level, whatever goes wrong: what Vercel can keep of an inquiry', async () => {
  const logs = ['log', 'info', 'warn', 'error', 'debug'].map(level => vi.spyOn(console, level).mockImplementation(() => {}));
  const body = inquiry({ notes: 'secret-note', contact: { ...inquiry().contact, preference: 'wechat', messaging: 'linh_88' }, consent: { contact: true, messaging: true, version: CONSENT_VERSION } });
  const run = async (options, bot, chats = CHATS) => {
    const { fetchImpl } = google(books(), options);
    const notify = telegramNotifier({ token: BOT, chats, fetchImpl: bot.fetchImpl });
    return (await createInquiryService({ adapter: sheetsAdapter({ email: EMAIL, privateKey, targets: { leads: LEADS, consol: CONSOL }, fetchImpl, notify }), now })(body)).status;
  };
  assert.deepEqual([
    await run({}, telegram()),
    await run({}, telegram({ status: 403 })),
    await run({}, telegram({ fail: new TypeError('fetch failed for linh_88') })),
    await run({}, telegram(), {}),
    await run({ appendStatus: 403 }, telegram()),
    await run({ appendStatus: 500 }, telegram()),
    await run({ store: false }, telegram()),
  ], ['accepted', 'accepted', 'accepted', 'accepted', 'failed', 'failed', 'failed']);
  const written = JSON.stringify(logs.flatMap(spy => spy.mock.calls));
  assert.match(written, /not sent \(403\)/);
  assert.match(written, /not delivered/);
  assert.doesNotMatch(written, /Example Co|buyer@example|Linh|linh_88|0912345678|secret-note|Singapore/);
});

test('failures are not delivered and say nothing about the lead: an unconfirmed row, a denied write, an unknown sheet', async () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  const run = async (data, options, targets) => createInquiryService({ adapter: adapter(google(data, options).fetchImpl, targets), now })(inquiry());
  assert.equal((await run(books(), { confirm: false, store: false })).status, 'failed');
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

test('the live sheets\' own headers (read on 2026-11-30, Raw Payload then added) with the eight new ones: every form fills them, Sales\' columns stay blank', async () => {
  const live = {
    [LEADS.id]: ['Received At', 'Reference', 'Language', 'Product', 'Destination', 'Volume', 'Company', 'Contact Name', 'Business Email', 'WhatsApp / Phone', 'Source Page', 'Referrer', 'UTM Source', 'UTM Medium', 'UTM Campaign', 'Notes', 'Route', 'Status', 'Owner', 'Idempotency Key', 'Raw Payload'],
    [CONSOL.id]: ['Received At', 'Reference', 'Language', 'Service', 'Origin', 'Destination', 'Cargo', 'Volume', 'Frequency', 'Company', 'Contact Name', 'Business Email', 'WhatsApp / Phone', 'Source Page', 'CTA Source', 'Referrer', 'UTM Source', 'UTM Medium', 'UTM Campaign', 'Notes', 'Status', 'Owner', 'Idempotency Key', 'Raw Payload'],
  };
  const added = ['Lead Group', 'Brand', 'Service Category', 'Inquiry Type', 'Messaging Preference', 'Messaging Contact', 'Inquiry Processing Consent', 'Messaging Contact Consent'];
  const app = { preference: 'zalo', messaging: '0987654321' };
  for (const [make, body, target, type] of [
    [createInquiryService, inquiry(), LEADS, 'RFQ'],
    [createInquiryService, sourcing(), CONSOL, 'Sourcing Request'],
    [createRouteAssessmentService, route(), CONSOL, 'Route Assessment'],
    [createGeneralLogisticsService, generalLogistics(), CONSOL, 'Shipment / Customs Inquiry'],
    [createCommerceCargoService, cargoRequest, CONSOL, 'Partnership'],
  ]) {
    const header = [...live[target.id], ...added];
    const data = { [LEADS.id]: { [LEADS.tab]: [[...live[LEADS.id], ...added]] }, [CONSOL.id]: { [CONSOL.tab]: [[...live[CONSOL.id], ...added]] } };
    const sheet = adapter(google(data).fetchImpl);
    const send = make === createInquiryService ? make({ adapter: sheet, now }) : make(sheet, { now });
    const result = await send({ ...body, contact: { ...body.contact, ...app }, consent: { contact: true, messaging: true, version: CONSENT_VERSION } });
    assert.equal(result.status, 'accepted');
    const rows = data[target.id][target.tab];
    assert.equal(rows[1].length, header.length);
    for (const name of added) assert.ok(cell(rows, header, name), `${type}: ${name}`);
    assert.deepEqual(['Inquiry Type', 'Messaging Preference', 'Messaging Contact', 'Messaging Contact Consent', 'Status', 'Owner'].map(name => cell(rows, header, name)), [type, 'Zalo', '0987654321', 'Yes', '', '']);
  }
});

test('a sheet without the columns leads are managed by still takes the lead, and the log names them; a complete one logs nothing', async () => {
  const warned = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const data = books();
  await adapter(google(data).fetchImpl).deliver(record(), { idempotencyKey: 'k1' });
  assert.equal(data[LEADS.id][LEADS.tab].length, 2);
  assert.equal(warned.mock.calls.length, 1);
  assert.match(warned.mock.calls[0][0], /^sheet "Inbound Leads" has no column for: Lead Group, Brand, Service Category, Inquiry Type, Record Type, Messaging/);
  data[LEADS.id][LEADS.tab] = [[...HEADER, ...MANAGEMENT.filter(h => !HEADER.includes(h))]];
  await adapter(google(data).fetchImpl).deliver(record(), { idempotencyKey: 'k2' });
  assert.equal(warned.mock.calls.length, 1);
});

test('the setup check reports what the sheet fills, leaves blank and lacks; stored rows and duplicate keys can be read back', async () => {
  const data = books();
  const { fetchImpl } = google(data);
  const auth = { email: EMAIL, privateKey, fetchImpl };
  const report = await inspectHeader({ target: LEADS, kind: 'leads', ...auth });
  assert.deepEqual(report.left_blank, ['Status', 'Owner']);
  assert.deepEqual(report.missing_required, []);
  assert.deepEqual(report.missing_for_management, MANAGEMENT.filter(h => !HEADER.includes(h)));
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
  assert.equal(passed.length, 32);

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

test('the general logistics endpoint is decided by the configured mode: sheets only; sheets+webhook (a failover also named sheets), webhook and cms have none', () => {
  const sheets = {
    INQUIRY_DELIVERY: 'sheets',
    GOOGLE_SHEETS_CLIENT_EMAIL: EMAIL,
    GOOGLE_SHEETS_PRIVATE_KEY: privateKey.replaceAll('\n', '\\n'),
    GOOGLE_SHEETS_LEADS_ID: LEADS.id,
    GOOGLE_SHEETS_LEADS_TAB: LEADS.tab,
    GOOGLE_SHEETS_CONSOL_ID: CONSOL.id,
    GOOGLE_SHEETS_CONSOL_TAB: CONSOL.tab,
    INQUIRY_WEBHOOK_URL: 'https://n8n.example/webhook/x',
    CMS_INQUIRY_URL: 'https://cms.example/api/v1/integrations/trade-inquiries',
    CMS_INQUIRY_SECRET: 'x'.repeat(32),
  };
  assert.equal(logisticsAdapterFromEnv(sheets).name, 'sheets');
  // The failover adapter reports the name of its primary: the mode, not the name, decides.
  assert.equal(deliveryAdapterFromEnv({ ...sheets, INQUIRY_DELIVERY: 'sheets+webhook' }).name, 'sheets');
  for (const INQUIRY_DELIVERY of ['sheets+webhook', 'webhook', 'cms', '', undefined, 'Sheets', ' sheets', 'unknown']) {
    assert.equal(logisticsAdapterFromEnv({ ...sheets, INQUIRY_DELIVERY }), null, String(INQUIRY_DELIVERY));
  }
  // Sheets mode with incomplete variables is still no adapter; the other endpoints keep every mode.
  assert.equal(logisticsAdapterFromEnv({ ...sheets, GOOGLE_SHEETS_LEADS_TAB: '' }), null);
  for (const INQUIRY_DELIVERY of ['sheets+webhook', 'webhook', 'cms']) assert.ok(deliveryAdapterFromEnv({ ...sheets, INQUIRY_DELIVERY }), INQUIRY_DELIVERY);
  // The local log mode is allowed outside production only.
  assert.equal(logisticsAdapterFromEnv({ INQUIRY_DELIVERY: 'log', NODE_ENV: 'test' }).name, 'log');
  assert.equal(logisticsAdapterFromEnv({ INQUIRY_DELIVERY: 'log', NODE_ENV: 'production' }), null);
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

// --- Telegram notifications after a stored lead ---

const BOT = `123456789:${'A'.repeat(35)}`;
const CHATS = { leads: '-1001234567890', consol: '-1009876543210' };
/** Telegram, in memory: every sendMessage, its chat and text. */
function telegram({ status = 200, fail } = {}) {
  const sent = [];
  const fetchImpl = vi.fn(async (url, init) => {
    if (fail) throw fail;
    sent.push({ url: String(url), body: JSON.parse(init.body), timeoutSignal: init.signal });
    return { ok: status < 400, status, json: async () => ({ ok: status < 400 }) };
  });
  return { sent, fetchImpl };
}
/** `lose`: Google stores the first row and its `answer` never comes; with ` and read-back`, neither does that of the look for it. */
const notifying = (data, bot = telegram(), chats = CHATS, { lose = '' } = {}) => {
  const sheet = google(data).fetchImpl;
  let losing = lose;
  const fetchImpl = vi.fn(async (url, init) => {
    const answer = await sheet(url, init);
    const [cut, rest] = String(url).includes(':append') ? [losing.startsWith('answer'), 'read-back'] : [losing === 'read-back', ''];
    if (!cut) return answer;
    losing = losing.includes(rest) ? rest : '';
    throw new TypeError('socket closed');
  });
  return { adapter: sheetsAdapter({ email: EMAIL, privateKey, targets: { leads: LEADS, consol: CONSOL }, fetchImpl, notify: telegramNotifier({ token: BOT, chats, fetchImpl: bot.fetchImpl }) }), bot };
};
const quickRfq = () => toInquiry(emptyBrief({ product: 'dried-cassava-chips', destination: 'Busan', volume: { amount: '200', unit: 'mt_month' } }), {
  contact: { company: 'Quick Co', email: 'quick@example.com', name: '', phone: '' },
  consent: true,
  locale: 'ko',
  context: { page: '/ko/tapioca-chips', landingPage: '/ko', referrer: '', utm: {} },
  idempotencyKey: '22222222-3333-4444-8555-666666666666',
});

test('a stored Trade Desk lead is announced once in the agricultural channel: classification, contact details, requirement, source, reference, Google Sheets link', async () => {
  const data = books();
  const bot = telegram();
  const stored = [];
  bot.fetchImpl.mockImplementationOnce(async () => {
    // The row is in the sheet before the message is sent.
    stored.push(data[LEADS.id][LEADS.tab].length);
    return { ok: true, status: 200, json: async () => ({ ok: true }) };
  });
  const result = await createInquiryService({ adapter: notifying(data, bot).adapter, now })(inquiry());
  assert.deepEqual(stored, [2]);
  assert.equal(bot.fetchImpl.mock.calls.length, 1);
  const [url, init] = bot.fetchImpl.mock.calls[0];
  assert.equal(url, `https://api.telegram.org/bot${BOT}/sendMessage`);
  const body = JSON.parse(init.body);
  assert.equal(body.chat_id, CHATS.leads);
  assert.equal(body.parse_mode, undefined);
  assert.equal(body.text, [
    'NEW HMV INQUIRY',
    '',
    'Lead Group: AGRICULTURAL',
    'Brand: HMV Global AgriTrade',
    'Service Category: Raw Materials',
    'Inquiry Type: RFQ',
    '',
    'Company: Example Co',
    'Contact Name: Linh',
    'Business Email: buyer@example.com',
    'Phone: 0912345678',
    'Inquiry Processing Consent: Yes',
    'Messaging Contact Consent: Not provided',
    '',
    'Product: Dried cassava chips',
    'Destination: Singapore',
    'Volume: 500 MT / month',
    'Notes: =HYPERLINK("http://evil.example")',
    '',
    'Source Page: /vi/san-pham/san-lat-kho',
    'Landing Page: /vi',
    'Referrer: https://www.google.com',
    'UTM Source: li',
    '',
    `Reference: ${result.reference}`,
    'Received At: 2026-11-29T08:00:00.000Z',
    'Language: vi',
    `Google Sheets: https://docs.google.com/spreadsheets/d/${LEADS.id}/edit`,
  ].join('\n'));
  assert.ok(!body.text.includes(BOT));
});

const generalLogistics = () => ({ ...route(), service: 'general-logistics-inquiry', source: 'contact_logistics', destination: 'Rotterdam, Netherlands', idempotencyKey: '5a5a5a5a-1111-4222-8333-444444444444' });

test('a general logistics inquiry: the logistics sheet with its own Service, the logistics channel, nothing in the agricultural sheet', async () => {
  const data = books();
  const { adapter: sheet, bot } = notifying(data);
  const result = await createGeneralLogisticsService(sheet, { now })(generalLogistics());
  assert.equal(result.status, 'accepted');
  assert.equal(data[LEADS.id][LEADS.tab].length, 1);
  const rows = data[CONSOL.id][CONSOL.tab];
  assert.equal(rows.length, 2);
  const columns = { Service: 'General Logistics Inquiry', Reference: result.reference, Destination: 'Rotterdam, Netherlands', Cargo: 'Electronic components', Company: 'Factory Co', 'CTA Source': 'contact_logistics' };
  for (const [name, value] of Object.entries(columns)) assert.equal(cell(rows, CONSOL_HEADER, name), value, name);
  assert.equal(JSON.parse(cell(rows, CONSOL_HEADER, 'Raw Payload')).service.id, 'general-logistics-inquiry');
  assert.equal(bot.sent.length, 1);
  assert.equal(bot.sent[0].body.chat_id, CHATS.consol);
  for (const line of ['Brand: HMV Global Logistics', 'Service Category: Customs & Cross-border Operations', 'Cargo: Electronic components', 'Destination: Rotterdam, Netherlands', `Reference: ${result.reference}`]) assert.ok(bot.sent[0].body.text.split('\n').includes(line), line);
  // A retry of the same inquiry adds no row and no second notification; a route assessment keeps its own service name.
  assert.deepEqual(await createGeneralLogisticsService(sheet, { now })(generalLogistics()), result);
  assert.equal(data[CONSOL.id][CONSOL.tab].length, 2);
  assert.equal(bot.sent.length, 1);
  assert.equal((await createRouteAssessmentService(sheet, { now })(route())).status, 'accepted');
  assert.equal(cell(data[CONSOL.id][CONSOL.tab], CONSOL_HEADER, 'Service', 2), 'Vietnam–Cambodia Consolidation');
});

// The cargo program for fulfillment companies: what reaches the sheet and the channel is partner-level only.
test('a cargo program request: a logistics sheet row written from the aggregates, the partner contact the only text, the logistics channel', async () => {
  const data = books();
  const { adapter: sheet, bot } = notifying(data);
  const result = await createCommerceCargoService(sheet, { now })(cargoRequest);
  assert.equal(result.status, 'accepted');
  assert.equal(data[LEADS.id][LEADS.tab].length, 1);
  const rows = data[CONSOL.id][CONSOL.tab];
  const columns = {
    Service: 'Commerce Cargo Assessment', Origin: 'Vietnam', Destination: 'North America', Volume: '800 kg/month, 4.5 CBM/month',
    Cargo: 'Fulfillment parcels, 120 SKUs (partner aggregate)', Frequency: 'Weekly', Company: 'Fulfillment Co', 'CTA Source': 'commerce_cargo',
  };
  for (const [name, value] of Object.entries(columns)) assert.equal(cell(rows, CONSOL_HEADER, name), value, name);
  // The Raw Payload: the shipment record's keys, and no text but the partner's own contact.
  const payload = JSON.parse(cell(rows, CONSOL_HEADER, 'Raw Payload'));
  const memory = memoryAdapter();
  assert.equal((await createGeneralLogisticsService(memory, { now })(generalLogistics())).status, 'accepted');
  assert.deepEqual(Object.keys(payload).sort(), [...Object.keys(memory.records[0]), 'classification'].sort());
  assert.deepEqual([payload.service.id, payload.notes, payload.requirements.map(r => r.key)], ['commerce-cargo-assessment', '', ['cargo', 'frequency']]);
  assert.deepEqual(payload.contact, { company: 'Fulfillment Co', email: 'ops@fulfillment.example', name: 'Lan', phone: '+84 28 1234 5678' });
  assert.equal(bot.sent[0].body.chat_id, CHATS.consol);
  for (const line of ['Brand: HMV Global Commerce Network', 'Inquiry Type: Partnership', 'Volume: 800 kg/month, 4.5 CBM/month', 'Destination: North America', `Reference: ${result.reference}`]) assert.ok(bot.sent[0].body.text.split('\n').includes(line), line);
});

test('a cargo program request with seller data is refused before any delivery, sent straight to the service: no Google call, no row, no message', async () => {
  const data = books();
  const { fetchImpl } = google(data);
  const bot = telegram();
  const sheet = sheetsAdapter({ email: EMAIL, privateKey, targets: { leads: LEADS, consol: CONSOL }, fetchImpl, notify: telegramNotifier({ token: BOT, chats: CHATS, fetchImpl: bot.fetchImpl }) });
  for (const addition of sellerAdditions) {
    const result = await createCommerceCargoService(sheet, { now })({ ...cargoRequest, ...addition, idempotencyKey: `seller-${Object.keys(addition)[0]}-1` });
    assert.equal(result.status, 'invalid', JSON.stringify(addition));
    assert.ok(result.errors.includes('unexpected'));
  }
  assert.equal(fetchImpl.mock.calls.length, 0);
  assert.equal(data[CONSOL.id][CONSOL.tab].length, 1);
  assert.equal(bot.sent.length, 0);
  // What the contract does not read (inside the consent and the visit context) never reaches the record.
  const extras = { consent: { contact: true, seller: SELLER }, context: { ...cargoRequest.context, seller: SELLER, utm: { source: 'google', seller: SELLER } } };
  assert.equal((await createCommerceCargoService(sheet, { now })({ ...cargoRequest, ...extras })).status, 'accepted');
  assert.equal(data[CONSOL.id][CONSOL.tab].length, 2);
  assert.ok(fetchImpl.mock.calls.some(([url]) => new URL(url).pathname.endsWith(':append')));
  assert.ok(!JSON.stringify(fetchImpl.mock.calls).includes(SELLER));
  assert.ok(!JSON.stringify(data[CONSOL.id][CONSOL.tab]).includes(SELLER));
  assert.ok(!JSON.stringify(bot.sent).includes(SELLER));
});

test('a general logistics inquiry whose Telegram notification fails is still stored and accepted', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const data = books();
  const { adapter: sheet } = notifying(data, telegram({ status: 500 }));
  assert.equal((await createGeneralLogisticsService(sheet, { now })(generalLogistics())).status, 'accepted');
  assert.equal(data[CONSOL.id][CONSOL.tab].length, 2);
});

test('a Quick RFQ lead goes to the agricultural sheet and channel; a route assessment to the Consol sheet and channel', async () => {
  const data = books();
  const { adapter: sheet, bot } = notifying(data);
  const quick = await createInquiryService({ adapter: sheet, now })(quickRfq());
  assert.equal(quick.status, 'accepted');
  const consol = await createRouteAssessmentService(sheet, { now })(route());
  assert.equal(consol.status, 'accepted');
  assert.equal(data[LEADS.id][LEADS.tab].length, 2);
  assert.equal(data[CONSOL.id][CONSOL.tab].length, 2);
  assert.equal(cell(data[LEADS.id][LEADS.tab], HEADER, 'Company'), 'Quick Co');
  const [first, second] = bot.sent;
  assert.deepEqual([first.body.chat_id, second.body.chat_id], [CHATS.leads, CHATS.consol]);
  assert.match(first.body.text, /^NEW HMV INQUIRY\n\nLead Group: AGRICULTURAL\nBrand: HMV Global AgriTrade\n/);
  assert.match(second.body.text, /^NEW HMV INQUIRY\n\nLead Group: LOGISTICS\nBrand: HMV Global Logistics\nService Category: Vietnam–Cambodia Consolidation\nInquiry Type: Route Assessment\n\nCompany: Factory Co\n/);
  for (const line of ['Destination: Phnom Penh, Campuchia', 'Volume: 2.5 CBM, 900 kg', 'Language: vi', 'Phone: +84 28 1234 5678', `Reference: ${consol.reference}`]) assert.ok(second.body.text.split('\n').includes(line), line);
  assert.ok(second.body.text.endsWith(`Google Sheets: https://docs.google.com/spreadsheets/d/${CONSOL.id}/edit`));
});

test('a retry, a conflict and a failed delivery send no notification; a simultaneous double submit sends one, for the row the buyers were shown', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const data = books();
  const { adapter: sheet, bot } = notifying(data);
  const submit = () => createInquiryService({ adapter: sheet, now })(inquiry());
  await submit();
  await submit();
  assert.equal((await createInquiryService({ adapter: sheet, now })(inquiry({ destination: 'Tokyo' }))).status, 'conflict');
  assert.equal(bot.sent.length, 1);

  const refused = notifying(books(), telegram());
  const broken = google(books(), { appendStatus: 403 });
  const none = sheetsAdapter({ email: EMAIL, privateKey, targets: { leads: LEADS }, fetchImpl: broken.fetchImpl, notify: telegramNotifier({ token: BOT, chats: CHATS, fetchImpl: refused.bot.fetchImpl }) });
  assert.equal((await createInquiryService({ adapter: none, now })(inquiry())).status, 'failed');
  assert.equal(refused.bot.sent.length, 0);

  // Both deliveries of a simultaneous double submit wrote a row: the one that wrote the first row announces it, the other says so in the log.
  const warned = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const raced = notifying(books());
  const [a, b] = await Promise.all([1, 2].map(() => createInquiryService({ adapter: raced.adapter, now })(inquiry())));
  assert.equal(a.reference, b.reference);
  assert.equal(raced.bot.sent.length, 1);
  assert.ok(raced.bot.sent[0].body.text.includes(`\nReference: ${a.reference}\n`));
  assert.match(String(warned.mock.calls.at(-1)), new RegExp(`${a.reference} is announced by the delivery that wrote it`));
});

test('a stored row whose answer is lost is found at once: accepted and announced, nothing to send again', async () => {
  const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
  const data = books();
  const { adapter: sheet, bot } = notifying(data, telegram(), CHATS, { lose: 'answer' });
  const { status, reference } = await createInquiryService({ adapter: sheet, now })(inquiry());
  assert.equal(status, 'accepted');
  assert.equal(cell(data[LEADS.id][LEADS.tab], HEADER, 'Reference'), reference);
  assert.deepEqual([data[LEADS.id][LEADS.tab].length, bot.sent.length, logged.mock.calls.length], [2, 1, 0]);
});

test('a stored row that cannot be read back either: unconfirmed; the retry announces it once from the same instance, and only says so in the log from another', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const warned = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const shared = telegram();
  for (const [same, messages] of [[true, 1], [false, 1]]) {
    const data = books();
    const first = notifying(data, shared, CHATS, { lose: 'answer and read-back' });
    // A new service each time: what the retry knows is the adapter's alone.
    assert.deepEqual(await createInquiryService({ adapter: first.adapter, now })(inquiry()), { status: 'failed', unconfirmed: true });
    const next = same ? first : notifying(data, shared);
    const [a, b] = await Promise.all([1, 2].map(() => createInquiryService({ adapter: next.adapter, now })(inquiry())));
    const stored = cell(data[LEADS.id][LEADS.tab], HEADER, 'Reference');
    assert.deepEqual([a.reference, b.reference, data[LEADS.id][LEADS.tab].length, shared.sent.length], [stored, stored, 2, messages]);
    assert.match(String(warned.mock.calls.at(-1)), new RegExp(`already stored as ${stored}, no second notification`));
  }
});

test('Sales sorting the tab between the lookup and the row read: the reference and payload of the key\'s own row are used, or the delivery fails; no fallback', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const data = books();
  const sheet = google(data);
  const [k1, k2] = ['11111111-2222-4333-8444-555555555555', '66666666-7777-4888-8999-000000000000'];
  await adapter(sheet.fetchImpl).deliver({ ...record(), reference: 'HMV-2026-AAAAAA' }, { idempotencyKey: k1 });
  await adapter(sheet.fetchImpl).deliver({ ...record(), reference: 'HMV-2026-BBBBBB' }, { idempotencyKey: k2 });
  const rows = data[LEADS.id][LEADS.tab];
  const sort = () => rows.splice(1, 2, rows[2], rows[1]);
  // The tab is sorted once, right before the row is read: k1 is no longer where the lookup saw it.
  let sorted = false;
  const sortsOnce = vi.fn(async (url, init) => { if (String(url).includes('UNFORMATTED_VALUE') && !sorted) { sorted = true; sort(); } return sheet.fetchImpl(url, init); });
  assert.deepEqual(await adapter(sortsOnce).deliver(record(), { idempotencyKey: k1 }), { reference: 'HMV-2026-AAAAAA' });
  // The tab keeps moving: a failure that is stored, never the webhook.
  const sortsAlways = vi.fn(async (url, init) => { if (String(url).includes('UNFORMATTED_VALUE')) sort(); return sheet.fetchImpl(url, init); });
  const net = memoryAdapter();
  const failure = await failoverAdapter(adapter(sortsAlways), net).deliver(record(), { idempotencyKey: k1 }).catch(e => e);
  assert.match(failure.message, /keeps moving/);
  assert.deepEqual([failure.possiblyDelivered, net.records.length], [true, 0]);
});

test('Telegram failing after the lead is stored changes nothing: accepted, one row, one attempt, no token in the log', async () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  for (const bot of [telegram({ status: 403 }), telegram({ fail: Object.assign(new Error(`fetch failed ${BOT}`), { name: 'TimeoutError' }) })]) {
    const data = books();
    const { adapter: sheet } = notifying(data, bot);
    const result = await createInquiryService({ adapter: sheet, now })(inquiry());
    assert.equal(result.status, 'accepted');
    assert.equal(data[LEADS.id][LEADS.tab].length, 2);
    // No automatic retry: an ambiguous answer could send the message twice.
    assert.equal(bot.fetchImpl.mock.calls.length, 1);
    // The retry that follows finds the stored row: no second row, no second message.
    assert.equal((await createInquiryService({ adapter: sheet, now })(inquiry())).reference, result.reference);
    assert.equal(data[LEADS.id][LEADS.tab].length, 2);
    assert.equal(bot.fetchImpl.mock.calls.length, 1);
  }
  const logged = error.mock.calls.flat().join(' ');
  assert.match(logged, /Telegram notification for HMV-\d{4}-\w{6} not sent \(403\)/);
  assert.match(logged, /not confirmed \(TimeoutError\)/);
  assert.ok(!logged.includes(BOT) && !logged.includes('AAAAAAAAAA') && !logged.includes('buyer@example.com'));
});

test('a notification that throws is contained: the stored lead is delivered', async () => {
  const data = books();
  const sheet = sheetsAdapter({ email: EMAIL, privateKey, targets: { leads: LEADS }, fetchImpl: google(data).fetchImpl, notify: () => { throw new Error('boom'); } });
  assert.equal((await createInquiryService({ adapter: sheet, now })(inquiry())).status, 'accepted');
});

test('the notification waits at most 3 s and has no Consol channel to use: the lead is stored, nothing is sent', async () => {
  const timeout = vi.spyOn(AbortSignal, 'timeout');
  const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
  const data = books();
  const { adapter: sheet, bot } = notifying(data, telegram(), { leads: CHATS.leads });
  const { reference } = await createRouteAssessmentService(sheet, { now })(route());
  assert.deepEqual(logged.mock.calls, [[`Telegram notification for ${reference} not sent (no channel configured for this lead group)`]]);
  assert.equal(data[CONSOL.id][CONSOL.tab].length, 2);
  assert.equal(bot.sent.length, 0);
  await createInquiryService({ adapter: sheet, now })(inquiry());
  assert.equal(bot.sent.length, 1);
  assert.ok(timeout.mock.calls.some(([ms]) => ms === 3000));
});

test('TELEGRAM_*: sent only when enabled with a valid token and leads chat; otherwise none, and the warning holds no value', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const env = { TELEGRAM_NOTIFICATIONS_ENABLED: 'true', TELEGRAM_BOT_TOKEN: BOT, TELEGRAM_LEADS_CHAT_ID: CHATS.leads, TELEGRAM_CONSOL_CHAT_ID: CHATS.consol };
  assert.equal(typeof telegramFromEnv(env), 'function');
  assert.equal(warn.mock.calls.length, 0);
  assert.equal(telegramFromEnv({}), null);
  assert.equal(telegramFromEnv({ ...env, TELEGRAM_NOTIFICATIONS_ENABLED: 'false' }), null);
  assert.equal(telegramFromEnv({ ...env, TELEGRAM_NOTIFICATIONS_ENABLED: 'TRUE' }), null);
  assert.equal(warn.mock.calls.length, 0);
  for (const broken of [{ TELEGRAM_BOT_TOKEN: undefined }, { TELEGRAM_BOT_TOKEN: 'not-a-token' }, { TELEGRAM_LEADS_CHAT_ID: undefined }, { TELEGRAM_LEADS_CHAT_ID: '@channel' }]) {
    assert.equal(telegramFromEnv({ ...env, ...broken }), null);
  }
  assert.equal(warn.mock.calls.length, 4);
  assert.equal(typeof telegramFromEnv({ ...env, TELEGRAM_CONSOL_CHAT_ID: undefined }), 'function');
  assert.equal(warn.mock.calls.length, 5);
  assert.ok(!warn.mock.calls.flat().join(' ').includes(BOT) && !warn.mock.calls.flat().join(' ').includes(CHATS.leads));
});

test('the sheets adapter of the environment carries the notification only when Telegram is configured; a missing or disabled configuration never breaks delivery', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  const base = {
    INQUIRY_DELIVERY: 'sheets',
    GOOGLE_SHEETS_CLIENT_EMAIL: EMAIL,
    GOOGLE_SHEETS_PRIVATE_KEY: privateKey.replaceAll('\n', '\\n'),
    GOOGLE_SHEETS_LEADS_ID: LEADS.id,
    GOOGLE_SHEETS_LEADS_TAB: LEADS.tab,
  };
  for (const env of [base, { ...base, TELEGRAM_NOTIFICATIONS_ENABLED: 'false' }, { ...base, TELEGRAM_NOTIFICATIONS_ENABLED: 'true' }]) assert.equal(deliveryAdapterFromEnv(env).name, 'sheets');
  const google_ = google(books());
  const bot = telegram();
  const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation((url, init) => (String(url).startsWith('https://api.telegram.org') ? bot.fetchImpl(url, init) : google_.fetchImpl(url, init)));
  const configured = deliveryAdapterFromEnv({ ...base, TELEGRAM_NOTIFICATIONS_ENABLED: 'true', TELEGRAM_BOT_TOKEN: BOT, TELEGRAM_LEADS_CHAT_ID: CHATS.leads });
  await createInquiryService({ adapter: configured, now })(inquiry());
  assert.equal(bot.sent.length, 1);
  await createInquiryService({ adapter: deliveryAdapterFromEnv(base), now })(inquiry({ idempotencyKey: '33333333-4444-4555-8666-777777777777' }));
  assert.equal(bot.sent.length, 1);
  assert.ok(fetchSpy.mock.calls.length > 0);
});

test('the owner\'s Telegram setup tools: the channels the bot has seen, a labelled test message', async () => {
  const updates = [
    { channel_post: { chat: { id: -1001234567890, title: 'HMV Agricultural Leads', type: 'channel' } } },
    { my_chat_member: { chat: { id: -1009876543210, title: 'HMV Logistics Leads', type: 'channel' } } },
    { channel_post: { chat: { id: -1001234567890, title: 'HMV Agricultural Leads', type: 'channel' } } },
    { message: { chat: { id: 5, type: 'private' } } },
  ];
  const fetchImpl = vi.fn(async url => ({ ok: true, status: 200, json: async () => ({ ok: true, result: String(url).endsWith('getUpdates') ? updates : {} }) }));
  assert.deepEqual(await seenChannels(BOT, fetchImpl), [{ id: -1001234567890, title: 'HMV Agricultural Leads' }, { id: -1009876543210, title: 'HMV Logistics Leads' }]);
  await sendTestMessage(BOT, CHATS.leads, 'TEST', fetchImpl);
  assert.deepEqual(JSON.parse(fetchImpl.mock.calls.at(-1)[1].body), { chat_id: CHATS.leads, text: 'TEST' });
  const refused = vi.fn(async () => ({ ok: false, status: 401, json: async () => ({ ok: false, description: 'Unauthorized' }) }));
  await assert.rejects(sendTestMessage(BOT, CHATS.leads, 'TEST', refused), /Telegram responded 401/);
  await assert.rejects(seenChannels(BOT, vi.fn(async () => ({ ok: true, status: 200, json: async () => { throw new Error('no json'); } }))), /Telegram responded 200/);
});

test('the verification runs its requests one after the other, never more than the two simultaneous deliveries at once, and in the same order of checks', async () => {
  const sheet = google(books());
  let active = 0;
  let peak = 0;
  const watched = vi.fn(async (url, init) => {
    active += 1;
    peak = Math.max(peak, active);
    try {
      return await sheet.fetchImpl(url, init);
    } finally {
      active -= 1;
    }
  });
  const checks = await verifySheets({ targets: { leads: LEADS, consol: CONSOL }, email: EMAIL, privateKey, fetchImpl: watched });
  assert.ok(peak <= 2, `${peak} requests at once`);
  const names = suite => checks.filter(c => c.sheet === suite).map(c => c.check);
  assert.equal(names('leads').length, 16);
  assert.deepEqual(names('leads'), names('consol'));
  assert.deepEqual(names('leads').slice(0, 3), ['required headers', 'delivery', 'the row was stored, once']);
  assert.equal(names('leads').at(-1), 'the other destination received nothing');
  // The agricultural suite finishes before the logistics suite starts.
  assert.deepEqual([...new Set(checks.map(c => c.sheet))], ['leads', 'consol']);
  assert.ok(checks.findLastIndex(c => c.sheet === 'leads') < checks.findIndex(c => c.sheet === 'consol'));
});

test('the private key: real line breaks and the escaped "\n" Vercel stores both become the same PEM', () => {
  assert.equal(privateKeyFrom(privateKey), privateKey);
  assert.equal(privateKeyFrom(privateKey.replaceAll('\n', String.raw`\n`)), privateKey);
});

// Sourcing requests for a product outside the catalogue, and the Record Type (contract v2).
const sourcing = overrides => {
  const { product: _product, ...rest } = inquiry();
  return { ...rest, kind: 'non-catalog', sourcing: { description: '=1+1 recycled PET flakes', category: 'industrial-materials' }, ...overrides };
};
const KINDS = ['Inquiry Kind', 'Sourcing Category', 'Record Type'];
const KIND_HEADER = [...HEADER, ...KINDS];
const CONSOL_KIND_HEADER = [...CONSOL_HEADER, ...KINDS];

test('a sourcing request is one row of the logistics sheet: its description as text, its kind, product group and Record Type', async () => {
  const data = { [LEADS.id]: { [LEADS.tab]: [KIND_HEADER] }, [CONSOL.id]: { [CONSOL.tab]: [CONSOL_KIND_HEADER] } };
  const { fetchImpl } = google(data);
  const submit = createInquiryService({ adapter: adapter(fetchImpl), now });
  const result = await submit(sourcing(), { recordType: 'TEST' });
  assert.equal(result.status, 'accepted');
  const sourced = data[CONSOL.id][CONSOL.tab];
  assert.deepEqual(['Service', 'Cargo', 'Inquiry Kind', 'Sourcing Category', 'Record Type', 'Destination'].map(h => cell(sourced, CONSOL_KIND_HEADER, h)),
    ['Supplier Discovery', '=1+1 recycled PET flakes', 'Non-catalog', 'Industrial raw materials', 'TEST', 'Singapore']);
  assert.equal(data[LEADS.id][LEADS.tab].length, 1);
  const payload = JSON.parse(cell(sourced, CONSOL_KIND_HEADER, 'Raw Payload'));
  assert.deepEqual([payload.kind, payload.product, payload.sourcing.category.id, payload.recordType], ['non-catalog', null, 'industrial-materials', 'TEST']);
  // A catalogue inquiry stays in the agricultural sheet: kind Catalog, no group, PRODUCTION.
  await submit(inquiry({ idempotencyKey: 'catalog-key-123' }));
  const rows = data[LEADS.id][LEADS.tab];
  assert.deepEqual(['Product', 'Inquiry Kind', 'Sourcing Category', 'Record Type'].map(h => cell(rows, KIND_HEADER, h)),
    ['Dried cassava chips', 'Catalog', '', 'PRODUCTION']);
  // A sheet without the new (optional) headers still takes a sourcing request.
  const plain = books();
  assert.equal((await createInquiryService({ adapter: adapter(google(plain).fetchImpl), now })(sourcing())).status, 'accepted');
  assert.deepEqual(['Service', 'Cargo'].map(h => cell(plain[CONSOL.id][CONSOL.tab], CONSOL_HEADER, h)), ['Supplier Discovery', '=1+1 recycled PET flakes']);
});

test('a sourcing request sent again from another server instance: the stored reference; with another description, a conflict', async () => {
  const data = books();
  const { fetchImpl } = google(data);
  const first = await createInquiryService({ adapter: adapter(fetchImpl), now })(sourcing());
  const again = await createInquiryService({ adapter: adapter(fetchImpl), now })(sourcing());
  assert.deepEqual(again, first);
  const changed = await createInquiryService({ adapter: adapter(fetchImpl), now })(sourcing({ sourcing: { description: 'Recycled PET flakes, green', category: 'industrial-materials' } }));
  assert.deepEqual(changed, { status: 'conflict' });
  assert.equal(data[CONSOL.id][CONSOL.tab].length, 2);
});

test('a sourcing request stored on the agricultural sheet before the move: its retry gets that reference, with no second row and no message', async () => {
  const reference = 'HMV-2026-QRST23';
  const body = sourcing({ context: { ...inquiry().context, utm: { source: 'li', medium: '', campaign: 'tháng-12' } } });
  // The row as the site wrote it until then: this record, no version or classification, and a campaign tag outside ASCII dropped.
  const old = {
    reference, createdAt: '2026-11-28T08:00:00.000Z', recordType: 'PRODUCTION', locale: 'vi', kind: 'non-catalog', product: null,
    sourcing: { description: '=1+1 recycled PET flakes', category: { id: 'industrial-materials', name: 'Industrial raw materials' } },
    origin: '', destination: 'Singapore', volume: '500 MT / month', application: '', transport: '', requirements: [], notes: inquiry().notes, contact: inquiry().contact,
    source: { page: '/vi/san-pham/san-lat-kho', landingPage: '/vi', referrer: 'https://www.google.com', utm: { source: 'li', medium: '', campaign: '' } },
    consent: { contactAcceptedAt: '2026-11-28T08:00:00.000Z' },
  };
  const values = { Reference: reference, 'Idempotency Key': body.idempotencyKey, 'Raw Payload': JSON.stringify(old) };
  const data = books();
  const rows = data[LEADS.id][LEADS.tab];
  rows.push(HEADER.map(h => values[h] ?? ''));
  const { adapter: sheet, bot } = notifying(data);
  const submit = sent => createInquiryService({ adapter: sheet, now })(sent);
  assert.deepEqual(await submit(body), { status: 'accepted', reference });
  // The same key for another request is a conflict there too.
  vi.spyOn(console, 'error').mockImplementation(() => {});
  assert.deepEqual(await submit({ ...body, destination: 'Tokyo' }), { status: 'conflict' });
  assert.deepEqual([rows.length, data[CONSOL.id][CONSOL.tab].length, bot.sent.length], [2, 1, 0]);
  // A new request goes to the logistics sheet only, and is announced once.
  assert.equal((await submit({ ...body, idempotencyKey: 'a-new-sourcing-key' })).status, 'accepted');
  assert.deepEqual([rows.length, data[CONSOL.id][CONSOL.tab].length, bot.sent.length], [2, 2, 1]);
});

test('a sourcing request is not stored while the former sheet cannot be read: no possible second row; the retry then stores it once', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const data = books();
  const { fetchImpl } = google(data);
  let down = true;
  const flaky = async (url, init) => (down && String(url).includes(LEADS.id) ? { ok: false, status: 503, json: async () => ({}) } : fetchImpl(url, init));
  const submit = () => createInquiryService({ adapter: adapter(flaky), now })(sourcing());
  assert.equal((await submit()).status, 'failed');
  assert.equal(data[CONSOL.id][CONSOL.tab].length, 1);
  down = false;
  assert.equal((await submit()).status, 'accepted');
  assert.deepEqual([data[LEADS.id][LEADS.tab].length, data[CONSOL.id][CONSOL.tab].length], [1, 2]);
});

test('one key, the same inquiry with other campaign tags: the stored reference, from the same server instance and from a new one; any real change is a conflict', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const other = body => ({ ...body, context: { ...body.context, utm: { source: 'newsletter', medium: 'email', campaign: 'tháng-12' } } });
  const contact = change => body => ({ ...body, contact: { ...body.contact, ...change } });
  const changes = [contact({ company: 'Other Co' }), contact({ email: 'other@example.com' }), contact({ phone: '0999999999' }), contact({ name: 'Other' }),
    body => ({ ...body, destination: 'Tokyo' }), body => ({ ...body, notes: 'Something else' })];
  for (const [make, body, target, more] of [
    [createInquiryService, inquiry(), LEADS, [b => ({ ...b, product: 'tapioca-starch' }), b => ({ ...b, volume: { amount: '900', unit: 'mt_month' } })]],
    [createInquiryService, sourcing(), CONSOL, [b => ({ ...b, sourcing: { ...b.sourcing, description: 'Other goods' } })]],
    [({ adapter: a }) => createRouteAssessmentService(a, { now }), route(), CONSOL, [b => ({ ...b, cargo: 'Other goods' }), b => ({ ...b, volume: '9 CBM' })]],
  ]) {
    const data = books();
    const { adapter: sheet, bot } = notifying(data);
    const same = make({ adapter: sheet, now });
    const first = await same(body);
    assert.equal(first.status, 'accepted');
    for (const instance of [same, make({ adapter: sheet, now })]) {
      assert.deepEqual(await instance(other(body)), first);
      for (const change of [...changes, ...more]) assert.deepEqual(await instance(change(other(body))), { status: 'conflict' }, String(change));
    }
    assert.deepEqual([data[target.id][target.tab].length, bot.sent.length], [2, 1]);
  }
});

test('a key used on one sheet is a conflict for another inquiry of the other sheet, on a new server instance: no row, no message, no webhook', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const { idempotencyKey } = inquiry();
  const shipment = { ...route(), idempotencyKey };
  const desk = sheet => createInquiryService({ adapter: sheet, now });
  const freight = sheet => createRouteAssessmentService(sheet, { now });
  for (const [first, firstBody, second, secondBody] of [
    [desk, sourcing(), desk, inquiry()], [freight, shipment, desk, inquiry()], [desk, inquiry(), freight, shipment], [desk, inquiry(), desk, sourcing()],
  ]) {
    const data = books();
    const { adapter: sheet, bot } = notifying(data);
    assert.equal((await first(sheet)(firstBody)).status, 'accepted');
    const net = memoryAdapter();
    assert.deepEqual(await second(failoverAdapter(sheet, net))(secondBody), { status: 'conflict' });
    assert.deepEqual([data[LEADS.id][LEADS.tab].length + data[CONSOL.id][CONSOL.tab].length, bot.sent.length, net.records.length], [3, 1, 0]);
  }
  // A payload that cannot be read on the sheet of the other kind is not this inquiry: a reference would hide a lead that was not stored.
  const data = books();
  const { adapter: sheet } = notifying(data);
  await desk(sheet)(sourcing());
  data[CONSOL.id][CONSOL.tab][1][CONSOL_HEADER.indexOf('Raw Payload')] = 'edited';
  assert.deepEqual(await desk(sheet)(inquiry()), { status: 'conflict' });
});

test('an ordinary inquiry never waits for the other sheet: down, without the column or silent, the lead is stored once and announced, in time', async () => {
  const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
  const hang = init => new Promise((_, reject) => { init.signal.addEventListener('abort', () => reject(init.signal.reason)); });
  for (const [answer, says] of [[() => ({ ok: false, status: 503, json: async () => ({}) }), /503/], [hang, /timeout/i], [() => ({ ok: true, status: 200, json: async () => ({ values: [['Company']] }) }), null]]) {
    for (const [make, body, target, other] of [
      [createInquiryService, inquiry(), LEADS, CONSOL],
      [({ adapter: a }) => createRouteAssessmentService(a, { now }), route(), CONSOL, LEADS],
    ]) {
      logged.mockClear();
      const data = books();
      const { fetchImpl } = google(data);
      const bot = telegram();
      const sheet = sheetsAdapter({
        email: EMAIL, privateKey, targets: { leads: LEADS, consol: CONSOL }, timeoutMs: 600, notify: telegramNotifier({ token: BOT, chats: CHATS, fetchImpl: bot.fetchImpl }),
        fetchImpl: async (url, init) => (String(url).includes(other.id) ? answer(init) : fetchImpl(url, init)),
      });
      assert.equal((await make({ adapter: sheet, now })(body)).status, 'accepted');
      assert.deepEqual([data[target.id][target.tab].length, bot.sent.length], [2, 1]);
      if (says) assert.match(String(logged.mock.calls[0][0]), says);
      assert.equal(logged.mock.calls.length, says ? 1 : 0);
      assert.doesNotMatch(JSON.stringify(logged.mock.calls), /buyer@example|Example Co|Factory/);
    }
  }
});

test('Telegram: a sourcing request names the product, its group and the contact; a TEST record says so first', () => {
  const at = { reference: 'HMV-2026-ABCDEF', createdAt: '2026-12-23T08:00:00.000Z' };
  const text = leadMessage(toRecord(validateInquiry(sourcing()).value, { ...at, recordType: 'TEST' }), LEADS.id);
  assert.match(text, /^TEST — not a lead — NEW HMV INQUIRY\n\nLead Group: LOGISTICS\nBrand: HMV Global Sourcing\nService Category: Supplier Discovery\nInquiry Type: Sourcing Request\n/);
  assert.ok(text.includes('\nProduct: Not in catalogue: =1+1 recycled PET flakes\nProduct Group: Industrial raw materials\n') && text.includes('\nBusiness Email: buyer@example.com\nPhone: 0912345678\n'));
  const live = leadMessage(toRecord(validateInquiry(inquiry()).value, { ...at, recordType: 'PRODUCTION' }), LEADS.id);
  assert.match(live, /^NEW HMV INQUIRY\n/);
});

test('Telegram down: every form\'s inquiry is accepted and whole in its sheet, in its columns and in the Raw Payload', async () => {
  const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
  const added = ['Lead Group', 'Brand', 'Service Category', 'Inquiry Type', 'Messaging Preference', 'Messaging Contact', 'Inquiry Processing Consent', 'Messaging Contact Consent'];
  const person = { company: 'Example Co', email: 'buyer@example.com', name: 'Linh', phone: '0912345678', preference: 'zalo', messaging: '0987654321' };
  for (const [make, body, brand, kind] of [
    [adapter_ => createInquiryService({ adapter: adapter_, now }), inquiry(), 'HMV Global AgriTrade', LEADS],
    [adapter_ => createInquiryService({ adapter: adapter_, now }), sourcing(), 'HMV Global Sourcing', CONSOL],
    [adapter_ => createRouteAssessmentService(adapter_, { now }), route(), 'HMV Global Logistics', CONSOL],
    [adapter_ => createGeneralLogisticsService(adapter_, { now }), generalLogistics(), 'HMV Global Logistics', CONSOL],
    [adapter_ => createCommerceCargoService(adapter_, { now }), cargoRequest, 'HMV Global Commerce Network', CONSOL],
  ]) {
    const data = { [LEADS.id]: { [LEADS.tab]: [[...HEADER, ...added]] }, [CONSOL.id]: { [CONSOL.tab]: [[...CONSOL_HEADER, ...added]] } };
    const { adapter: sheet, bot } = notifying(data, telegram({ status: 500 }));
    const result = await make(sheet)({ ...body, contact: person, consent: { contact: true, messaging: true, version: CONSENT_VERSION } });
    assert.equal(result.status, 'accepted');
    assert.equal(bot.fetchImpl.mock.calls.length, 1);
    const rows = data[kind.id][kind.tab];
    const other = kind === LEADS ? CONSOL : LEADS;
    assert.deepEqual([rows.length, data[other.id][other.tab].length], [2, 1]);
    const wanted = { Reference: result.reference, Brand: brand, Company: 'Example Co', 'Business Email': 'buyer@example.com', 'WhatsApp / Phone': '0912345678', 'Messaging Preference': 'Zalo', 'Messaging Contact': '0987654321', 'Inquiry Processing Consent': 'Yes', 'Messaging Contact Consent': 'Yes' };
    for (const [name, value] of Object.entries(wanted)) assert.equal(cell(rows, rows[0], name), value, `${brand} ${name}`);
    const raw = JSON.parse(cell(rows, rows[0], 'Raw Payload'));
    assert.deepEqual([raw.contact, raw.consent.messagingContact, raw.reference], [person, 'Yes', result.reference]);
  }
  assert.ok(!/0912345678|0987654321|buyer@example|Linh/.test(JSON.stringify(logged.mock.calls)));
});
