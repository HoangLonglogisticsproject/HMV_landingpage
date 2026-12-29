import { beforeEach, expect, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { CHATS, standIns } from '../../../support/google.js';
import { CONSENT_VERSION } from '@/features/inquiries/consentText.js';
import { APPLICATIONS_OF } from '@/data/agriImports.js';
import { IMPORT_KIND, ROLES, STATUSES, classifyImport, importLead, importRecord, validateImport } from '@/features/agri-imports/contract.js';
import { createInquiryService } from '@/next/inquiry/service.js';

// The PROPOSED row of next/inquiry/classification.js, added for these tests only: `proposed.on` false is the site as it is today.
const proposed = vi.hoisted(() => ({ on: true }));
vi.mock('@/next/inquiry/classification.js', async importOriginal => {
  const real = await importOriginal();
  const isImport = record => proposed.on && record.kind === IMPORT_KIND;
  return {
    classify: record => (isImport(record) ? importLead(record) : real.classify(record)),
    isClassified: record => isImport(record) || real.isClassified(record),
    destinationOf: record => (isImport(record) ? 'leads' : real.destinationOf(record)),
  };
});

const request = over => ({
  kind: IMPORT_KIND, idempotencyKey: 'import-test-key-01', locale: 'vi', market: 'us', use: 'SOY_FOOD', role: 'buyer', status: 'NON', evidence: 'both',
  place: 'Đồng Nai', amount: '25', window: '03/2027', notes: '',
  contact: { company: 'Nhà máy Ví Dụ (Test)', name: '', email: 'test@example.com', phone: '' },
  consent: { contact: true, version: CONSENT_VERSION },
  context: { page: '/vi/ecosystem/agri-trade/imports/us', landingPage: '/vi/ecosystem/agri-trade', referrer: '', utm: { source: 'linkedin', medium: 'social', campaign: 'us_soy_vi' } },
  ...over,
});
const service = adapter => createInquiryService({ adapter, validate: validateImport, record: importRecord });

beforeEach(() => {
  proposed.on = true;
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

test('a Vietnamese plant: the agricultural sheet and channel, a requirement and not a declaration', async () => {
  const { adapter, messages, rowsOf } = standIns();
  const answer = await service(adapter)(request());
  assert.equal(answer.status, 'accepted');
  assert.equal(rowsOf('consol').length, 0);
  const [row] = rowsOf('leads');
  expect(row).toMatchObject({ 'Lead Group': 'Agricultural', 'Brand': 'HMV AgriTrade', 'Service Category': 'United States Imports', 'Inquiry Type': 'Buyer Interest', 'Product': 'Food-grade soybeans', 'Origin': 'United States', 'Destination': 'Đồng Nai, Vietnam', 'Volume': '25 MT' });
  assert.equal(row.Notes, 'BUYER_INTEREST · SOY_FOOD · REQUIREMENT NON_GMO_REQUIRED · PENDING_REVIEW');
  assert.match(row.Requirements, /GMO requirement \(buyer\): NON_GMO_REQUIRED; Documents requested: Test results and IP records/);
  assert.deepEqual(messages.map(m => m.chat_id), [CHATS.leads]);
  assert.match(messages[0].text, /Brand: HMV AgriTrade/);
});

test('a U.S. supplier with an unknown status: a declaration, marked for a person', async () => {
  const { adapter, rowsOf } = standIns();
  await service(adapter)(request({ locale: 'en', role: 'supplier', use: 'CORN_FEED', status: 'UNKNOWN', evidence: '', place: 'Davenport, Iowa', amount: '500' }));
  const [row] = rowsOf('leads');
  expect(row).toMatchObject({ 'Inquiry Type': 'Supplier Introduction', 'Origin': 'Davenport, Iowa, United States', 'Destination': 'Vietnam', 'Volume': '500 MT minimum per lot', 'Application': 'Feed manufacturing' });
  assert.equal(row.Notes, 'SUPPLIER_INTRO · CORN_FEED · DECLARATION UNCONFIRMED · MANUAL_REVIEW');
  assert.match(row.Requirements, /not verified/);
});

test('what the browser says about itself never routes: brand, group, type, page and campaign are ignored', async () => {
  const { adapter, rowsOf } = standIns();
  await service(adapter)(request({ brand: 'HMV Sourcing', leadGroup: 'Logistics', inquiryType: 'Partnership', service: 'gift-parcel-review', review: 'APPROVED', context: { page: '/vi/gui-qua-tu-viet-nam', landingPage: '/', referrer: '', utm: { source: 'x', medium: '', campaign: 'tet_2027_03_us' } } }));
  assert.equal(rowsOf('consol').length, 0);
  expect(rowsOf('leads')[0]).toMatchObject({ 'Brand': 'HMV AgriTrade', 'Inquiry Type': 'Buyer Interest' });
});

test('what is refused, and by which field', () => {
  const errors = over => validateImport(request(over)).errors;
  assert.deepEqual(errors({ status: '', evidence: '' }), ['status']);
  assert.deepEqual(errors({ status: 'GM' }), ['evidence']);
  assert.deepEqual(errors({ use: 'bananas' }), ['use']);
  assert.deepEqual(errors({ role: 'constructor' }), ['role']);
  assert.deepEqual(errors({ kind: 'catalog' }), ['kind']);
  assert.deepEqual(errors({ amount: '-5' }), ['amount']);
  assert.deepEqual(errors({ consent: { version: CONSENT_VERSION } }), ['consent.contact']);
  assert.deepEqual(errors({ contact: {} }), ['contact.company', 'contact.email']);
  assert.equal(validateImport(null).ok, false);
});

test('a lost answer is not an acceptance, its retry finds the same row, a failed message loses nothing', async () => {
  const { adapter, messages, rowsOf, state } = standIns();
  const submit = service(adapter);
  state.failure = 'lost';
  assert.deepEqual(await submit(request()), { status: 'failed', unconfirmed: true });
  state.failure = '';
  const retried = await submit(request());
  assert.equal(retried.reference, rowsOf('leads')[0].Reference);
  assert.equal(rowsOf('leads').length, 1);
  // The same key for the other side of the trade is another inquiry.
  assert.equal((await submit(request({ role: 'supplier' }))).status, 'conflict');
  const before = messages.length;
  state.failure = 'telegram';
  assert.equal((await submit(request({ idempotencyKey: 'import-test-key-02' }))).status, 'accepted');
  assert.deepEqual([rowsOf('leads').length, messages.length], [2, before]);
});

test('today, without the approved row: kept on the agricultural sheet for a person, never as HMV Sourcing', async () => {
  proposed.on = false;
  const { adapter, rowsOf } = standIns();
  await service(adapter)(request());
  expect(rowsOf('leads')[0]).toMatchObject({ 'Brand': 'Unclassified', 'Inquiry Type': 'Manual Review' });
  assert.equal(rowsOf('consol').length, 0);
});

test('a U.S. supplier declaring GMO: waits for its review, and is told apart from the unknown one', async () => {
  const { adapter, rowsOf } = standIns();
  await service(adapter)(request({ locale: 'en', role: 'supplier', use: 'CORN_FEED', status: 'GM', evidence: '', place: 'Davenport, Iowa', amount: '500' }));
  const [row] = rowsOf('leads');
  assert.equal(row['Inquiry Type'], 'Supplier Introduction');
  assert.equal(row.Notes, 'SUPPLIER_INTRO · CORN_FEED · DECLARATION GMO · PENDING_REVIEW');
});

test('the 24 combinations in both languages, through the delivery: one row each on the agricultural sheet, with its own code', async () => {
  const { adapter, messages, rowsOf } = standIns();
  const submit = service(adapter);
  const expected = [];
  for (const locale of ['vi', 'en']) for (const use of Object.values(APPLICATIONS_OF.us).flat()) for (const role of ROLES) for (const status of STATUSES) {
    const { type, product, meaning, status: code, review } = classifyImport({ market: 'us', use, role, status });
    expected.push([`${type} · ${product} · ${meaning} ${code} · ${review}`, role === 'buyer' ? 'Buyer Interest' : 'Supplier Introduction']);
    assert.equal((await submit(request({ locale, use, role, status, evidence: '', idempotencyKey: `import-matrix-${expected.length}`.padEnd(20, '-') }))).status, 'accepted');
  }
  assert.equal(new Set(expected.map(([notes]) => notes)).size, 24);
  assert.deepEqual(rowsOf('leads').map(row => [row.Notes, row['Inquiry Type']]), expected);
  assert.ok(rowsOf('leads').every(row => row.Brand === 'HMV AgriTrade' && row['Lead Group'] === 'Agricultural'));
  assert.deepEqual([rowsOf('consol').length, messages.length, new Set(messages.map(m => m.chat_id)).size], [0, 48, 1]);
});
