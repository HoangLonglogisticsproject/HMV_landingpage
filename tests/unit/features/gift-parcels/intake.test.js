import { beforeEach, expect, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { CHATS, standIns } from '../../../support/google.js';
import { CONSENT_VERSION } from '@/features/inquiries/consentText.js';
import { GIFT_SERVICE, giftRecord, validateGift } from '@/features/gift-parcels/contract.js';
import { createInquiryService } from '@/next/inquiry/service.js';

const NOW = Date.parse('2027-01-04T09:00:00+07:00');
// Operations have confirmed the three lanes for Tết, for these tests only; `ORDINARY`: the ordinary service too.
const OPEN = { listed: true, status: 'open', cutoff: '2027-01-31T17:00:00+07:00', yearRound: false, waitlist: false, updatedBy: 'test', updatedAt: '2026-12-29T08:00:00+07:00' };
const ORDINARY = { ...OPEN, yearRound: true };
const lanes = { US: OPEN, AU: OPEN, CA: OPEN };
const gift = over => ({
  lane: 'season', offer: 'tet',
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
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

test('Vietnam → Boston: the logistics sheet and channel only, the leading zero kept, no company made up', async () => {
  const { adapter, messages, rowsOf } = standIns();
  const answer = await service(adapter)(gift());
  assert.equal(answer.status, 'accepted');
  assert.equal(rowsOf('leads').length, 0);
  const [row] = rowsOf('consol');
  expect(row).toMatchObject({ 'Reference': answer.reference, 'Lead Group': 'Logistics', 'Brand': 'HMV Global Logistics', 'Service Category': 'International Gift Parcels', 'Inquiry Type': 'Gift Parcel Review', 'Destination': 'United States, 02108', 'Origin': 'Đà Nẵng, Vietnam', 'Company': '', 'UTM Campaign': 'tet_2027_03_us', 'Messaging Contact Consent': 'Not provided' });
  assert.deepEqual([row.Service, row.Notes, row['CTA Source']], ['International Gift Parcels · TET_2027', 'TET_2027 · CONSULTATION · VN_SENDER · VN → US · REVIEW_REQUIRED', 'gift_page']);
  assert.deepEqual(messages.map(m => m.chat_id), [CHATS.consol]);
  assert.match(messages[0].text, /Lead Group: LOGISTICS\nBrand: HMV Global/);
});

test('someone in Canada asks their family: V6B 1A1, still from Vietnam, a phone number is enough', async () => {
  const { adapter, rowsOf } = standIns();
  await service(adapter)(gift({ route: 'CA', role: 'family', zip: 'v6b1a1', locale: 'en', contact: { name: 'Test Family', email: '', phone: '+1 604 555 0100', preference: 'zalo', messaging: '+1 604 555 0100' }, consent: { contact: true, messaging: true, version: CONSENT_VERSION } }));
  const [row] = rowsOf('consol');
  expect(row).toMatchObject({ 'Destination': 'Canada, V6B 1A1', 'Origin': 'Đà Nẵng, Vietnam', 'Notes': 'TET_2027 · CONSULTATION · OVERSEAS_FAMILY · VN → CA · REVIEW_REQUIRED', 'Messaging Preference': 'Zalo', 'Messaging Contact Consent': 'Yes' });
});

test('the page, the campaign, the language or a made-up field never changes where a gift goes', async () => {
  const { adapter, rowsOf } = standIns();
  const submit = service(adapter);
  await submit(gift({ locale: 'en', brand: 'HMV Global AgriTrade', leadGroup: 'Agricultural', product: 'bananas', kind: 'catalog', context: { page: '/ecosystem/agri-trade', landingPage: '/products/bananas', referrer: '', utm: { source: 'agri', medium: '', campaign: 'us_corn' } } }));
  assert.equal(rowsOf('leads').length, 0);
  assert.equal(rowsOf('consol')[0].Brand, 'HMV Global Logistics');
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
  // Its message was never sent, and this instance knows it: sent once now, and not again by another retry.
  const announced = () => messages.filter(({ text }) => text.includes(retried.reference)).length;
  assert.equal(announced(), 1);
  await service(adapter)(gift({ idempotencyKey: 'gift-test-key-0003' }));
  assert.equal(announced(), 1);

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
  assert.deepEqual(await errors({}, NOW, {}), ['laneChanged']);
  // Full or closed since the check; Canada, still open, is not touched.
  const now = { US: { ...OPEN, status: 'full' }, AU: { ...OPEN, status: 'closed' }, CA: OPEN };
  assert.deepEqual(await errors({}, NOW, { lanes: now }), ['laneChanged']);
  assert.deepEqual(await errors({ route: 'AU', zip: '3000' }, NOW, { lanes: now }), ['laneNotOpen']);
  assert.equal((await service(adapter, NOW, { lanes: now })(gift({ route: 'CA', zip: 'V6B 1A1' }))).status, 'accepted');
  // Checked before the cut-off, sent after it: nothing else is confirmed.
  const last = Date.parse(OPEN.cutoff);
  const day = { ready: '2027-01-31', need: '' };
  assert.equal((await service(adapter, last - 1)(gift({ ...day, idempotencyKey: 'gift-test-key-0011' }))).status, 'accepted');
  assert.deepEqual(await errors(day, last), ['laneChanged']);
  assert.equal(rowsOf('consol').length, 2);
});

test('the event ends, the ordinary service goes on: a confirmed lane still takes requests, one that is closed takes none', async () => {
  const midnight = Date.parse('2027-02-06T00:00:00+07:00');
  const season = { on: true, endsAt: '2027-02-06T00:00:00+07:00', confirmBy: '2027-01-23T00:00:00+07:00' };
  const ordinary = { lanes: { US: ORDINARY, CA: OPEN } };
  const later = { ready: '2027-02-08', need: '' };
  const asked = { ...later, lane: 'regular', offer: 'regular' };
  const { adapter, messages, rowsOf } = standIns();
  // At midnight by the server's clock; and on an afternoon in January, once HMV has ended the event early.
  for (const [i, [at, config]] of [[midnight, { ...ordinary, season }], [NOW, { ...ordinary, season: { ...season, on: false } }]].entries()) {
    const send = over => service(adapter, at, config)(gift({ idempotencyKey: `gift-ordinary-key-${i}`, ...over }));
    // A form filled in for Tết never becomes another request by itself: it is asked about again.
    assert.deepEqual((await send(later)).errors, ['laneChanged']);
    assert.equal((await send(asked)).status, 'accepted');
    // Canada was confirmed for Tết only: no ordinary request, whatever the page claims.
    assert.deepEqual((await send({ ...asked, route: 'CA', zip: 'V6B 1A1' })).errors, ['laneChanged']);
    const closed = { ...config, lanes: { ...ordinary.lanes, US: { ...ORDINARY, status: 'closed' } } };
    assert.deepEqual((await service(adapter, at, closed)(gift({ ...asked, idempotencyKey: `gift-closed-key-${i}` }))).errors, ['laneNotOpen']);
  }
  assert.deepEqual(rowsOf('consol').map(row => [row.Service, row.Notes]), Array(2).fill(['International Gift Parcels · REGULAR', 'REGULAR · CONSULTATION · VN_SENDER · VN → US · REVIEW_REQUIRED']));
  assert.equal(messages.length, 2);
  for (const { text } of messages) assert.doesNotMatch(text, /Tết|TET/);
});

test('during the event, the ordinary service for a parcel that misses Tết: with the customer’s own word, which the record keeps', async () => {
  const { adapter, rowsOf } = standIns();
  const config = { lanes: { US: { ...ORDINARY, status: 'full' }, CA: OPEN, AU: { ...ORDINARY, status: 'pending', cutoff: null } } };
  const send = over => service(adapter, NOW, config)(gift({ need: '', ...over }));
  // The page still showed the Tết offer, or nobody ticked that it suits them.
  assert.deepEqual((await send({ after: true })).errors, ['laneChanged']);
  assert.deepEqual((await send({ lane: 'full', offer: 'regular' })).errors, ['after']);
  assert.deepEqual((await send({ lane: 'full', offer: 'waitlist', after: true })).errors, ['laneChanged']);
  assert.equal((await send({ lane: 'full', offer: 'regular', after: true })).status, 'accepted');
  assert.equal((await send({ lane: 'pending', offer: 'regular', after: true, route: 'AU', zip: '3000', idempotencyKey: 'gift-test-key-0021' })).status, 'accepted');
  for (const row of rowsOf('consol')) {
    assert.match(row.Notes, /^REGULAR · /);
    assert.match(row.Requirements, /Timing: Ordinary service: agrees that the parcel may arrive after Tết/);
  }
});

test('where the request began on this site is kept beside the campaign it came from, and an unknown word is only the page', async () => {
  const { adapter, messages, rowsOf } = standIns();
  const from = ['home', 'logistics', 'supply_chain', 'contact', '', 'constructor', 'facebook', undefined];
  for (const [i, word] of from.entries()) await service(adapter)(gift({ from: word, idempotencyKey: `gift-entry-key-${i}` }));
  assert.deepEqual(rowsOf('consol').map(row => row['CTA Source']), ['home_tet_event', 'logistics_gifts', 'supply_chain_gifts', 'contact_gifts', ...Array(4).fill('gift_page')]);
  for (const row of rowsOf('consol')) assert.deepEqual([row['UTM Source'], row['UTM Medium'], row['UTM Campaign']], ['facebook', 'social', 'tet_2027_03_us']);
  assert.match(messages[0].text, /\nCTA Source: home_tet_event\n/);
});

test('handed over after the cut-off: refused by the server too, whatever lane the browser claims', async () => {
  const { adapter, rowsOf } = standIns();
  const config = { lanes: { ...lanes, US: { ...OPEN, cutoff: '2027-01-20T17:00:00+07:00' } } };
  const now = Date.parse('2027-01-15T09:00:00+07:00');
  for (const [lane, offer] of [['season', 'tet'], ['late', 'regular'], ['regular', 'regular'], ['late', '']]) assert.deepEqual((await service(adapter, now, config)(gift({ ready: '2027-01-22', need: '', lane, offer, after: true }))).errors, ['laneChanged'], lane);
  assert.equal(rowsOf('consol').length, 0);
  assert.equal((await service(adapter, now, config)(gift({ ready: '2027-01-20', need: '' }))).status, 'accepted');
  assert.match(rowsOf('consol')[0].Requirements, /Review: REVIEW_REQUIRED, cutoffDay, dates/);
});

test('a full lane: names for after Tết only where HMV has approved the list, with the customer’s own word, and told apart in the record', async () => {
  const { adapter, messages, rowsOf } = standIns();
  const config = { lanes: { ...lanes, US: { ...OPEN, status: 'full', waitlist: true } } };
  const later = { lane: 'full', offer: 'waitlist', need: '' };
  const errors = async over => (await service(adapter, NOW, config)(gift({ ...later, ...over }))).errors;
  assert.deepEqual(await errors({}), ['after']);
  assert.deepEqual(await errors({ after: true, need: '2027-02-05' }), ['need']);
  // The page was checked while the lane still took parcels for Tết.
  assert.deepEqual(await errors({ after: true, lane: 'season', offer: 'tet' }), ['laneChanged']);
  assert.equal(rowsOf('consol').length, 0);
  await service(adapter, NOW, config)(gift({ ...later, after: true }));
  const [row] = rowsOf('consol');
  assert.match(row.Requirements, /Timing: Waiting list: agrees to a departure after Tết, schedule not confirmed/);
  assert.equal(row.Notes, 'WAITLIST_AFTER_TET · CONSULTATION · VN_SENDER · VN → US · REVIEW_REQUIRED');
  assert.match(messages[0].text, /WAITLIST_AFTER_TET/);
});

test('no schedule yet: a question or a request for a quotation is taken as that, for the event or the year round, and never as a parcel', async () => {
  const { adapter, messages, rowsOf } = standIns();
  const after = Date.parse('2027-03-01T09:00:00+07:00');
  const waiting = { US: { ...OPEN, status: 'pending' }, CA: { ...OPEN, status: 'full' }, AU: { ...OPEN, status: 'closed' } };
  const send = (at, over) => service(adapter, at, { lanes: waiting })(gift({ lane: 'pending', offer: 'advice', ready: '', need: '', ...over }));
  assert.equal((await send(NOW, { idempotencyKey: 'gift-advice-key-1' })).status, 'accepted');
  assert.equal((await send(NOW, { idempotencyKey: 'gift-advice-key-2', ask: 'quote', lane: 'full', route: 'CA', zip: 'V6B 1A1', role: 'family' })).status, 'accepted');
  assert.equal((await send(after, { idempotencyKey: 'gift-advice-key-3', ask: 'quote' })).status, 'accepted');
  assert.deepEqual(rowsOf('consol').map(row => [row['Lead Group'], row.Brand, row['Inquiry Type'], row.Service, row.Notes]), [
    ['Logistics', 'HMV Global Logistics', 'Gift Parcel Consultation', 'International Gift Parcels · TET_2027', 'TET_2027 · CONSULTATION · SCHEDULE_NOT_CONFIRMED · VN_SENDER · VN → US · REVIEW_REQUIRED'],
    ['Logistics', 'HMV Global Logistics', 'Gift Parcel Quotation', 'International Gift Parcels · TET_2027', 'TET_2027 · QUOTATION · FULL_BEFORE_TET · OVERSEAS_FAMILY · VN → CA · REVIEW_REQUIRED'],
    ['Logistics', 'HMV Global Logistics', 'Gift Parcel Quotation', 'International Gift Parcels · REGULAR', 'REGULAR · QUOTATION · SCHEDULE_NOT_CONFIRMED · VN_SENDER · VN → US · REVIEW_REQUIRED'],
  ]);
  assert.deepEqual(messages.map(m => m.chat_id), Array(3).fill(CHATS.consol));
  assert.match(messages[1].text, /Gift Parcel Quotation/);
  // Claimed as a parcel for Tết, or on a closed lane: refused.
  assert.deepEqual((await send(NOW, { idempotencyKey: 'gift-advice-key-4', lane: 'season', offer: 'tet' })).errors, ['laneChanged']);
  assert.deepEqual((await send(NOW, { idempotencyKey: 'gift-advice-key-5', route: 'AU', zip: '3000' })).errors, ['laneNotOpen']);
});
