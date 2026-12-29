import { beforeEach, expect, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { CHATS, standIns } from '../../../support/google.js';
import { CONSENT_VERSION } from '@/features/inquiries/consentText.js';
import { GIFT_LEAD, GIFT_SERVICE, giftRecord, validateGift } from '@/features/gift-parcels/contract.js';
import { createInquiryService } from '@/next/inquiry/service.js';

// The PROPOSED row of next/inquiry/classification.js, added for these tests only: `proposed.on` false is the site as it is today.
const proposed = vi.hoisted(() => ({ on: true }));
vi.mock('@/next/inquiry/classification.js', async importOriginal => {
  const real = await importOriginal();
  const isGift = record => proposed.on && record.service?.id === GIFT_SERVICE.id;
  return {
    classify: record => (isGift(record) ? GIFT_LEAD : real.classify(record)),
    isClassified: record => isGift(record) || real.isClassified(record),
    destinationOf: record => (isGift(record) ? 'consol' : real.destinationOf(record)),
  };
});

const NOW = Date.parse('2027-01-04T09:00:00+07:00');
// Operations have confirmed the three lanes, for these tests only.
const OPEN = { status: 'open', cutoff: null, yearRound: true, updatedBy: 'test', updatedAt: '2026-12-29' };
const lanes = { US: OPEN, AU: OPEN, CA: OPEN };
const gift = over => ({
  lane: 'season',
  service: GIFT_SERVICE.id, idempotencyKey: 'gift-test-key-0001', locale: 'vi',
  route: 'US', role: 'sender', zip: '02108', address: 'street', ready: '2027-01-08', need: '2027-01-29', origin: 'Đà Nẵng',
  parcels: [{ kg: '2,5', l: '40', w: '30', h: '20', items: [{ kind: 'clothes', name: '1 áo dài đỏ' }] }],
  contact: { name: 'Nguyen Van Test', email: 'test@example.com', phone: '' },
  consent: { contact: true, version: CONSENT_VERSION },
  context: { page: '/vi/gui-qua-tu-viet-nam', landingPage: '/vi/gui-qua-tu-viet-nam', referrer: '', utm: { source: 'facebook', medium: 'social', campaign: 'tet_2027_03_us' } },
  ...over,
});
const service = (adapter, at = NOW, config = { lanes }) => createInquiryService({ adapter, now: () => new Date(at), validate: body => validateGift(body, at, config), record: giftRecord });

beforeEach(() => {
  proposed.on = true;
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

test('Vietnam → Boston: the logistics sheet and channel only, the leading zero kept, no company made up', async () => {
  const { adapter, messages, rowsOf } = standIns();
  const answer = await service(adapter)(gift());
  assert.equal(answer.status, 'accepted');
  assert.equal(rowsOf('leads').length, 0);
  const [row] = rowsOf('consol');
  expect(row).toMatchObject({ 'Reference': answer.reference, 'Lead Group': 'Logistics', 'Brand': 'HMV Global', 'Service Category': 'International Gift Parcels', 'Inquiry Type': 'Gift Parcel Review', 'Destination': 'United States, 02108', 'Origin': 'Đà Nẵng, Vietnam', 'Company': '', 'UTM Campaign': 'tet_2027_03_us', 'Messaging Contact Consent': 'Not provided' });
  assert.equal(row.Notes, 'VN_SENDER · VN → US · REVIEW_REQUIRED');
  assert.deepEqual(messages.map(m => m.chat_id), [CHATS.consol]);
  assert.match(messages[0].text, /Lead Group: LOGISTICS\nBrand: HMV Global/);
});

test('someone in Canada asks their family: V6B 1A1, still from Vietnam, a phone number is enough', async () => {
  const { adapter, rowsOf } = standIns();
  await service(adapter)(gift({ route: 'CA', role: 'family', zip: 'v6b1a1', locale: 'en', contact: { name: 'Test Family', email: '', phone: '+1 604 555 0100', preference: 'zalo', messaging: '+1 604 555 0100' }, consent: { contact: true, messaging: true, version: CONSENT_VERSION } }));
  const [row] = rowsOf('consol');
  expect(row).toMatchObject({ 'Destination': 'Canada, V6B 1A1', 'Origin': 'Đà Nẵng, Vietnam', 'Notes': 'OVERSEAS_FAMILY · VN → CA · REVIEW_REQUIRED', 'Messaging Preference': 'Zalo', 'Messaging Contact Consent': 'Yes' });
});

test('the page, the campaign, the language or a made-up field never changes where a gift goes', async () => {
  const { adapter, rowsOf } = standIns();
  const submit = service(adapter);
  await submit(gift({ locale: 'en', brand: 'HMV AgriTrade', leadGroup: 'Agricultural', product: 'bananas', kind: 'catalog', context: { page: '/ecosystem/agri-trade', landingPage: '/products/bananas', referrer: '', utm: { source: 'agri', medium: '', campaign: 'us_corn' } } }));
  assert.equal(rowsOf('leads').length, 0);
  assert.equal(rowsOf('consol')[0].Brand, 'HMV Global');
});

test('what is refused: outside the service, no consent, one consent taken for the other, no way to answer, a closed season date', async () => {
  const { adapter, rowsOf } = standIns();
  const submit = service(adapter);
  const errors = async over => (await submit(gift(over))).errors;
  assert.deepEqual(await errors({ parcels: [{ items: [{ kind: 'clothes', name: 'áo dài' }, { kind: 'excluded', name: 'pháo' }] }] }), ['outOfScope']);
  assert.deepEqual(await errors({ address: 'box' }), ['outOfScope']);
  assert.deepEqual(await errors({ consent: { version: CONSENT_VERSION } }), ['consent.contact']);
  assert.deepEqual(await errors({ contact: { name: 'Test', phone: '+84912345678', preference: 'zalo', messaging: '+84912345678' } }), ['consent.messaging']);
  assert.deepEqual(await errors({ contact: { name: 'Test' } }), ['contact.reach']);
  assert.deepEqual(await errors({ service: 'commerce-cargo-assessment' }), ['service']);
  assert.deepEqual([rowsOf('leads').length, rowsOf('consol').length], [0, 0]);
});

test('a double click is one row; a refused write is not received; a lost answer says so and its retry finds the row', async () => {
  const { adapter, messages, rowsOf, state } = standIns();
  const submit = service(adapter);
  const [a, b] = await Promise.all([submit(gift()), submit(gift())]);
  assert.equal(a.reference, b.reference);
  assert.equal(rowsOf('consol').length, 1);

  state.failure = 'append';
  assert.deepEqual(await submit(gift({ idempotencyKey: 'gift-test-key-0002' })), { status: 'failed' });
  assert.equal(rowsOf('consol').length, 1);

  state.failure = 'lost';
  const lost = await submit(gift({ idempotencyKey: 'gift-test-key-0003' }));
  assert.deepEqual(lost, { status: 'failed', unconfirmed: true });
  state.failure = '';
  const retried = await submit(gift({ idempotencyKey: 'gift-test-key-0003' }));
  assert.equal(retried.status, 'accepted');
  assert.equal(rowsOf('consol').length, 2);
  assert.equal(rowsOf('consol')[1].Reference, retried.reference);

  const before = messages.length;
  state.failure = 'telegram';
  assert.equal((await submit(gift({ idempotencyKey: 'gift-test-key-0004' }))).status, 'accepted');
  assert.equal(rowsOf('consol').length, 3);
  assert.equal(messages.length, before);
});

test('the server decides whether a lane takes inquiries, whatever the page showed or the device’s clock says', async () => {
  const { adapter, rowsOf } = standIns();
  const errors = async (over, at, config) => (await service(adapter, at, config)(gift(over))).errors;
  // As the site stands: operations have confirmed nothing.
  assert.deepEqual(await errors({}, NOW, {}), ['laneNotOpen']);
  // Full or closed since the check; Canada, still open, is not touched.
  const now = { US: { ...OPEN, status: 'full' }, AU: { ...OPEN, status: 'closed' }, CA: OPEN };
  assert.deepEqual(await errors({}, NOW, { lanes: now }), ['after', 'laneChanged']);
  assert.deepEqual(await errors({ route: 'AU', zip: '3000' }, NOW, { lanes: now }), ['outOfScope']);
  assert.equal((await service(adapter, NOW, { lanes: now })(gift({ route: 'CA', zip: 'V6B 1A1' }))).status, 'accepted');
  // Prepared before midnight, sent after it: never turned into a request for a later departure.
  const midnight = Date.parse('2027-02-06T00:00:00+07:00');
  const late = { ready: '2027-02-08', need: '' };
  assert.equal((await service(adapter, midnight - 1)(gift({ ...late, idempotencyKey: 'gift-test-key-0011' }))).status, 'accepted');
  assert.deepEqual(await errors(late, midnight), ['laneChanged']);
  assert.equal((await service(adapter, midnight)(gift({ ...late, lane: 'regular', idempotencyKey: 'gift-test-key-0012' }))).status, 'accepted');
  assert.equal(rowsOf('consol').length, 3);
});

test('a full lane: a later departure only with the customer’s own word, which the record keeps', async () => {
  const { adapter, rowsOf } = standIns();
  const config = { lanes: { ...lanes, US: { ...OPEN, status: 'full' } } };
  assert.deepEqual((await service(adapter, NOW, config)(gift({ lane: 'full' }))).errors, ['after']);
  await service(adapter, NOW, config)(gift({ lane: 'full', after: true }));
  assert.match(rowsOf('consol')[0].Requirements, /Timing: Agrees to a departure after Tết/);
});

test('today, without the approved row: kept apart and marked for a person, never a brand of its own', async () => {
  proposed.on = false;
  const { adapter, messages, rowsOf } = standIns();
  await service(adapter)(gift());
  expect(rowsOf('consol')[0]).toMatchObject({ 'Brand': 'Unclassified', 'Inquiry Type': 'Manual Review' });
  assert.match(messages[0].text, /CHECK BY HAND/);
});
