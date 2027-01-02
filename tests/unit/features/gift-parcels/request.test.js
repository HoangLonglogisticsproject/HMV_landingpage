import { beforeEach, expect, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { CHATS, standIns } from '../../../support/google.js';
import { CONSENT_VERSION } from '@/features/inquiries/consentText.js';
import { FEATURED, destinationName } from '@/data/logistics/destinations.js';
import { LANES } from '@/data/logistics/giftSeason.js';
import { requestRecord, validateRequest } from '@/features/gift-parcels/request.js';
import { validateStatus, statusRecord } from '@/features/parcel-status/contract.js';
import { createInquiryService } from '@/next/inquiry/service.js';

// The short request and the question about a parcel, through the real delivery: Google Sheets and Telegram are stand-ins.
const NOW = Date.parse('2027-01-04T09:00:00+07:00');
const AFTER = Date.parse('2027-03-01T09:00:00+07:00');
const OPEN = { listed: true, status: 'open', cutoff: '2027-01-20T17:00:00+07:00', yearRound: false, waitlist: false, updatedBy: 'test', updatedAt: '2026-12-29T08:00:00+07:00' };
const EXTRA = ['UTM Content', 'Traffic Type', 'Destination Code', 'Requester Role', 'Campaign'];
const request = over => ({
  form: 'request', service: 'gift-parcel-review', idempotencyKey: 'gift-request-key-01', locale: 'vi', to: 'US', role: 'sender', kinds: ['clothes'], ask: 'quote', from: 'home_destination',
  contact: { name: 'Nguyen Van Test', phone: '+84 912 345 678' }, consent: { contact: true, version: CONSENT_VERSION },
  context: { page: '/vi/gui-qua-tu-viet-nam', landingPage: '/vi', referrer: '', utm: { source: 'facebook', medium: 'cpc', campaign: 'tet_2027', content: 'me_va_con' } },
  ...over,
});
const service = (adapter, at = NOW, config = {}) => createInquiryService({ adapter, now: () => new Date(at), validate: body => validateRequest(body, at, config), record: requestRecord });
beforeEach(() => { vi.spyOn(console, 'error').mockImplementation(() => {}); });

test('each situation, as HMV sees it in the logistics sheet: a lane’s advice or quotation, a route to look into; during Tết and after it', async () => {
  const { adapter, messages, rowsOf } = standIns(EXTRA);
  const cases = [
    [{ to: 'US', ask: 'quote' }, NOW, {}, 'Gift Parcel Quotation', 'United States', 'US', 'TET_2027 · QUOTATION · SCHEDULE_NOT_CONFIRMED · VN_SENDER · VN → US · REVIEW_REQUIRED'],
    [{ to: 'CA', ask: 'advice', role: 'family' }, NOW, {}, 'Gift Parcel Consultation', 'Canada', 'CA', 'TET_2027 · CONSULTATION · SCHEDULE_NOT_CONFIRMED · OVERSEAS_FAMILY · VN → CA · REVIEW_REQUIRED'],
    [{ to: 'US' }, NOW, { lanes: { ...LANES, US: OPEN } }, 'Gift Parcel Quotation', 'United States', 'US', 'TET_2027 · QUOTATION · OPEN_FOR_TET · VN_SENDER · VN → US · REVIEW_REQUIRED'],
    [{ to: 'TW', ask: 'quote' }, NOW, {}, 'Gift Parcel Route Inquiry', 'Taiwan', 'TW', 'TET_2027 · ROUTE CHECK · ROUTE_NOT_CONFIRMED · VN_SENDER · VN → TW · REVIEW_REQUIRED'],
    [{ to: 'NZ' }, NOW, {}, 'Gift Parcel Route Inquiry', 'New Zealand', 'NZ', 'TET_2027 · ROUTE CHECK · ROUTE_NOT_CONFIRMED · VN_SENDER · VN → NZ · REVIEW_REQUIRED'],
    [{ to: 'OTHER', place: 'Đảo Xa' }, NOW, {}, 'Gift Parcel Route Inquiry', 'Đảo Xa (written by the customer)', 'OTHER', 'TET_2027 · ROUTE CHECK · ROUTE_NOT_CONFIRMED · VN_SENDER · VN → OTHER · REVIEW_REQUIRED'],
    [{ to: 'TW' }, AFTER, {}, 'Gift Parcel Route Inquiry', 'Taiwan', 'TW', 'REGULAR · ROUTE CHECK · ROUTE_NOT_CONFIRMED · VN_SENDER · VN → TW · REVIEW_REQUIRED'],
  ];
  for (const [i, [over, at, config, type, destination, code, notes]] of cases.entries()) {
    assert.equal((await service(adapter, at, config)(request({ ...over, idempotencyKey: `gift-request-key-1${i}` }))).status, 'accepted', JSON.stringify(over));
    const row = rowsOf('consol')[i];
    expect(row).toMatchObject({ 'Lead Group': 'Logistics', 'Brand': 'HMV Global Logistics', 'Service Category': 'International Gift Parcels', 'Inquiry Type': type, 'Destination': destination, 'Company': '', 'Destination Code': code, 'CTA Source': 'home_tet_destination', 'Traffic Type': 'Paid social', 'UTM Content': 'me_va_con' });
    assert.equal(row.Notes, notes);
    assert.equal(row.Campaign, at === AFTER ? 'REGULAR' : 'TET_2027');
  }
  assert.equal(rowsOf('leads').length, 0);
  assert.ok(messages.every(({ chat_id: chat }) => chat === CHATS.consol));
  assert.match(messages[3].text, /Gift Parcel Route Inquiry[\s\S]*UTM Content: me_va_con/);
});

test('a sheet with the columns of both directions: this form always sends from Vietnam, and its record is the one it was, so a request sent before is still the same one', async () => {
  const WAY = ['Shipping Direction', 'Origin Country Code', 'Destination Country Code', 'International Market', 'Requester Role', 'Payer Role'];
  const { adapter, rowsOf } = standIns([...EXTRA, ...WAY.filter(name => !EXTRA.includes(name))]);
  assert.equal((await service(adapter)(request({ to: 'JP' }))).status, 'accepted');
  const [row] = rowsOf('consol');
  // Who pays is not asked here: the cell stays empty.
  assert.deepEqual(WAY.map(name => row[name]), ['OUTBOUND_FROM_VN', 'VN', 'JP', 'JP', 'VN_SENDER', '']);
  assert.equal(row['Destination Code'], 'JP');
  assert.deepEqual(JSON.parse(row['Raw Payload']).facts, { destination: 'JP', role: 'VN_SENDER', campaign: 'TET_2027' });
  // The same key again, as after a lost answer: one row.
  assert.equal((await service(adapter)(request({ to: 'JP' }))).status, 'accepted');
  assert.equal(rowsOf('consol').length, 1);
});

test('the nine featured destinations: advice and a quotation for either side of the family, in season, past the handover and after Tết; stopped, each takes nothing', async () => {
  const { adapter, messages, rowsOf } = standIns(EXTRA);
  let sent = 0;
  for (const to of FEATURED) {
    const late = { lanes: { ...LANES, [to]: { ...OPEN, cutoff: '2027-01-02T17:00:00+07:00' } } };
    for (const [role, who] of [['sender', 'VN_SENDER'], ['family', 'OVERSEAS_FAMILY']]) {
      for (const [ask, type] of [['quote', 'Gift Parcel Quotation'], ['advice', 'Gift Parcel Consultation']]) {
        for (const [at, config, campaign, schedule] of [[NOW, {}, 'TET_2027', 'SCHEDULE_NOT_CONFIRMED'], [NOW, late, 'TET_2027', 'PAST_TET_HANDOVER'], [AFTER, {}, 'REGULAR', 'SCHEDULE_NOT_CONFIRMED']]) {
          assert.equal((await service(adapter, at, config)(request({ to, role, ask, idempotencyKey: `gift-request-nine-${sent}` }))).status, 'accepted', to);
          const row = rowsOf('consol')[sent];
          assert.deepEqual([row['Lead Group'], row.Brand, row['Inquiry Type'], row['Destination Code'], row['Requester Role'], row.Campaign], ['Logistics', 'HMV Global Logistics', type, to, who, campaign]);
          assert.ok(row.Notes.includes(schedule), row.Notes);
          sent += 1;
        }
      }
    }
    // What the browser says of the lane, the brand or the type changes nothing.
    const closed = { lanes: { ...LANES, [to]: { ...LANES[to], status: 'closed' } } };
    assert.deepEqual(validateRequest(request({ to, lane: 'season', brand: 'x', inquiryType: 'Gift Parcel Quotation' }), NOW, closed).errors, ['laneNotOpen']);
    for (const lang of ['en', 'vi']) assert.deepEqual(validateRequest(request({ to: 'OTHER', place: destinationName(to, lang) }), NOW, closed).errors, ['placeListed'], to);
  }
  assert.equal(rowsOf('leads').length, 0);
  assert.equal(messages.length, sent);
});

test('a sheet without the new columns takes the same request: they are optional', async () => {
  const { adapter, rowsOf } = standIns();
  assert.equal((await service(adapter)(request())).status, 'accepted');
  assert.equal('UTM Content' in rowsOf('consol')[0], false);
  assert.equal(rowsOf('consol')[0]['UTM Campaign'], 'tet_2027');
});

test('no rules of the U.S. for another country, and none of another country’s for the U.S.', async () => {
  const errors = over => validateRequest(request(over), NOW).errors;
  assert.deepEqual(errors({ kinds: ['clothes', 'animal'] }), ['outOfScope']);
  for (const to of ['CA', 'JP', 'DE']) assert.equal(errors({ to, kinds: ['animal'] }), undefined, to);
  assert.equal(errors({ to: 'JP', zip: 'any form' }), undefined);
});

test('a lane HMV stopped is stopped by every way in: its own choice, “somewhere else” by name, a request made before', () => {
  const lanes = { ...LANES, US: { ...OPEN, status: 'closed' }, KR: { listed: false, status: 'closed' } };
  const errors = (over, config = { lanes }) => validateRequest(request(over), NOW, config).errors;
  assert.deepEqual(errors({ to: 'US' }), ['laneNotOpen']);
  assert.deepEqual(errors({ to: 'KR' }), ['laneNotOpen']);
  for (const place of ['Mỹ', 'USA', 'California, Hoa Kỳ', 'Hàn Quốc']) assert.deepEqual(errors({ to: 'OTHER', place }), ['placeListed'], place);
  assert.equal(errors({ to: 'NZ' }), undefined);
  // Every country without a lane stopped; the lanes go on.
  const others = { lanes: { ...LANES, US: { ...LANES.US, othersOff: true } } };
  assert.deepEqual([errors({ to: 'NZ' }, others), errors({ to: 'OTHER', place: 'Đảo Xa' }, others), errors({ to: 'US' }, others)], [['laneNotOpen'], ['laneNotOpen'], undefined]);
});

test('what is refused, and nothing is stored: no or an unknown destination, no name for it, no role, no gift, no consent, a wrong type', async () => {
  const { adapter, rowsOf } = standIns();
  const submit = service(adapter);
  for (const [over, code] of [
    [{ to: '' }, 'to'], [{ to: 'constructor' }, 'to'], [{ to: ['US'] }, 'to'], [{ to: 'VN' }, 'to'], [{ to: 'OTHER' }, 'place'], [{ role: 'x' }, 'role'], [{ kinds: [] }, 'kinds'], [{ kinds: 'clothes' }, 'kinds'],
    [{ kinds: ['excluded'] }, 'kinds'], [{ kg: '-1' }, 'kg'], [{ kg: 'abc' }, 'kg'], [{ consent: { contact: false } }, 'consent.contact'], [{ contact: { name: 'Test' } }, 'contact.reach'], [{ service: 'other' }, 'service'],
    [{ contact: { name: 'Test', phone: '+84912345678', preference: 'zalo', messaging: '+84912345678' } }, 'consent.messaging'], [{ idempotencyKey: '' }, 'idempotencyKey'],
  ]) assert.deepEqual((await submit(request(over))).errors, [code], JSON.stringify(over));
  assert.equal(rowsOf('consol').length, 0);
});

test('sent twice is one row with one reference; a lost answer is found again by its key', async () => {
  const { adapter, messages, rowsOf, state } = standIns();
  const submit = service(adapter);
  const [a, b] = await Promise.all([submit(request()), submit(request())]);
  assert.match(a.reference, /^HMV-2027-[A-Z0-9]{6}$/);
  assert.deepEqual([a.reference, rowsOf('consol').length, messages.length], [b.reference, 1, 1]);
  state.failure = 'lost';
  assert.deepEqual(await submit(request({ idempotencyKey: 'gift-request-key-02' })), { status: 'failed', unconfirmed: true });
  state.failure = '';
  assert.equal((await submit(request({ idempotencyKey: 'gift-request-key-02' }))).status, 'accepted');
  assert.equal(rowsOf('consol').length, 2);
});

const status = over => ({
  service: 'parcel-status-request', idempotencyKey: 'parcel-status-key-1', locale: 'vi', code: 'HMV123456VN', detail: '', contact: { name: 'Nguyen Van Test', phone: '+84 912 345 678' },
  consent: { contact: true, version: CONSENT_VERSION }, context: { page: '/vi/tinh-trang-kien-hang', landingPage: '/vi', referrer: '', utm: {} }, ...over,
});
test('where is my parcel: a question for the logistics team, never a sales lead; an inquiry reference is not taken for a tracking number', async () => {
  const { adapter, messages, rowsOf } = standIns(EXTRA);
  const submit = createInquiryService({ adapter, now: () => new Date(NOW), validate: validateStatus, record: statusRecord });
  for (const [i, over] of [{}, { code: 'hmv-2027-abcdef' }, { code: '', detail: 'Giao ngày 2/1 tại Đà Nẵng, đi Mỹ' }, { code: 'hmv-p-2027-ab12cd' }].entries()) assert.equal((await submit(status({ ...over, idempotencyKey: `parcel-status-key-${i}` }))).status, 'accepted');
  for (const row of rowsOf('consol')) expect(row).toMatchObject({ 'Lead Group': 'Logistics', 'Brand': 'HMV Global Logistics', 'Service Category': 'Customer Support', 'Inquiry Type': 'Parcel Status Request', 'Campaign': '' });
  const cargo = rowsOf('consol').map(row => `${row.Requirements} ${row.Notes}`);
  assert.match(cargo[0], /Tracking number or receipt code: HMV123456VN/);
  assert.match(cargo[1], /Inquiry reference \(not a tracking number\): hmv-2027-abcdef/);
  assert.match(cargo[2], /No code given[\s\S]*Giao ngày 2\/1/);
  assert.match(cargo[3], /Parcel registration code \(not a tracking number\): hmv-p-2027-ab12cd/);
  assert.ok(messages.every(m => m.chat_id === CHATS.consol && /NOT A SALES LEAD/.test(m.text)));
  assert.equal(rowsOf('leads').length, 0);
  for (const [over, code] of [[{ code: '' }, 'code'], [{ code: '<b>' }, 'code'], [{ code: 12 }, 'code'], [{ contact: { name: 'Test' } }, 'contact.reach'], [{ consent: {} }, 'consent.contact']]) assert.ok((await submit(status(over))).errors.includes(code), JSON.stringify(over));
});
