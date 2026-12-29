import { test } from 'vitest';
import assert from 'node:assert/strict';
import { postalCode, requestErrors, reviewParcel } from '@/features/gift-parcels/rules.js';
import { seasonAt, vietnamDay } from '@/features/gift-parcels/season.js';

const at = { today: '2026-12-28', lanes: { US: 'season', AU: 'season', CA: 'season' } };
const item = (kind, name = 'x') => ({ kind, name });
const parcel = (over = {}) => ({ kg: '2,50', l: '40', w: '30', h: '20', items: [item('clothes')], ...over });
const base = { route: 'US', role: 'sender', address: 'street', zip: '92683', ready: '2027-01-02', need: '2027-01-29', parcels: [parcel()] };
const review = (over, when = at) => reviewParcel({ ...base, ...over }, when);
const codes = answer => answer.stops?.map(stop => stop.code);

// The reference checks of the campaign's brief (gifts.cjs), against the page's own rules.
test('both roles, three countries, every category; a PO box and a wrong postal code everywhere', () => {
  for (const role of ['sender', 'family']) {
    for (const [route, zip] of Object.entries({ US: '02108', AU: '0800', CA: 'v6b1a1' })) {
      for (const kind of ['clothes', 'paper', 'dry', 'animal', 'other', 'excluded']) {
        const outside = kind === 'excluded' || (kind === 'animal' && route === 'US');
        assert.equal(review({ role, route, zip, parcels: [parcel({ items: [item(kind)] })] }).status, outside ? 'OUT_OF_SCOPE' : 'REVIEW_REQUIRED', `${route} ${kind}`);
      }
      assert.deepEqual(codes(review({ role, route, zip, address: 'box' })), ['box']);
      assert.deepEqual(review({ role, route, zip: '123' }).errors, { zip: 'zip' });
    }
  }
});

test('postal codes stay text: leading zeros kept, Canada written as A1A 1A1, Alaska and Hawaii outside', () => {
  assert.equal(postalCode('US', '02108'), '02108');
  assert.equal(postalCode('AU', ' 0800 '), '0800');
  assert.equal(postalCode('CA', 'v6b1a1'), 'V6B 1A1');
  for (const zip of ['00000', '123456', '1234']) assert.equal(postalCode('US', zip), '');
  assert.equal(postalCode('AU', 800), '');
  for (const zip of ['96701', '96815', '99501', '99801', '99901', '96815-0001']) assert.deepEqual(codes(review({ zip })), ['area'], zip);
  for (const zip of ['00901', '96910', '09012', '34002']) assert.ok(review({ zip }).notes.includes('areaCheck'), zip);
  for (const zip of ['90210', '02108', '10001']) assert.ok(!review({ zip }).notes.includes('areaCheck'), zip);
});

test('numbers: a comma or a point, never negative, zero or another notation; three sides or none', () => {
  for (const kg of ['1e4', '0', '00,000', '-2', 'NaN', '1.2345', '3kg', '1,2.3']) assert.deepEqual(review({ parcels: [parcel({ kg })] }).errors, { 'p0-kg': 'kg' }, kg);
  assert.deepEqual(review({ parcels: [parcel({ w: '' })] }).errors, { 'p0-w': 'dims' });
  assert.deepEqual(review({ parcels: [parcel({ l: '0' })] }).errors, { 'p0-l': 'dims' });
  for (const size of [{ l: '231' }, { l: '90', w: '90', h: '90' }, { kg: '39.5' }]) assert.deepEqual(codes(review({ parcels: [parcel(size)] })), ['oversize']);
  // The US carrier's limits are not Australia's.
  assert.equal(review({ route: 'AU', zip: '3000', parcels: [parcel({ kg: '39.5' })] }).status, 'REVIEW_REQUIRED');
});

test('dates exist, are not past, and delivery is not before the handover', () => {
  for (const ready of ['2026-12-27', '0000-00-00', '2027-02-29']) assert.equal(review({ ready }).errors.ready, 'ready', ready);
  for (const need of ['2027-01-01', '2027-02-29']) assert.deepEqual(review({ need }).errors, { need: 'need' }, need);
  assert.ok(review({ need: '2027-02-05' }).notes.includes('beforeTet'));
  assert.deepEqual(review({ need: '2027-02-06' }).notes, []);
  assert.ok(review({ need: '2027-01-02' }).notes.includes('sameDay'));
  assert.deepEqual(review({ ready: '', need: '', address: 'unsure', parcels: [parcel({ kg: '', l: '', w: '', h: '', items: [item('dry')] })] }).notes, ['label', 'address', 'size', 'dates']);
});

test('a mixed parcel is judged item by item, each parcel on its own', () => {
  const answer = review({ parcels: [parcel({ items: [item('clothes'), item('excluded'), item('animal')] }), parcel({ kg: '50' })] });
  assert.deepEqual(answer.stops, [{ code: 'excluded', at: 'p0-i1' }, { code: 'animalUS', at: 'p0-i2' }, { code: 'oversize', at: 'p1' }]);
  assert.deepEqual(review({ parcels: [parcel({ items: [item('clothes'), item('other'), item('dry')] })] }).notes, ['label', 'other', 'beforeTet']);
});

test('a lane that is closed or unknown takes nothing; one whose Tết offer is over proposes the next departure only', () => {
  assert.deepEqual(codes(review({}, { ...at, lanes: { US: 'closed' } })), ['laneClosed']);
  assert.deepEqual(codes(review({}, { ...at, lanes: {} })), ['laneClosed']);
  const { notes } = review({}, { ...at, lanes: { US: 'next' } });
  assert.ok(notes.includes('nextDeparture') && !notes.includes('beforeTet'));
});

test('anything else than a form is a correction to make, never an exception', () => {
  for (const form of [null, {}, { route: 'constructor', role: '__proto__', parcels: 'x' }, { ...base, parcels: [null] }, { ...base, parcels: [{ items: [null] }] }, { ...base, zip: 2108 }]) assert.equal(reviewParcel(form, at).status, 'FIX');
  assert.deepEqual(requestErrors({ origin: '', parcels: [parcel({ items: [item('clothes', ' ')] })] }), { 'p0-i0-name': 'name', origin: 'origin' });
});

const T = time => Date.parse(`${time}+07:00`);
const open = { status: 'open', cutoff: null };
test('the season ends at midnight of 6 February in Vietnam, on any device', () => {
  assert.equal(seasonAt(T('2027-02-05T23:59:59')).season, true);
  assert.equal(seasonAt(T('2027-02-06T00:00:00')).season, false);
  assert.deepEqual(seasonAt(T('2027-02-06T00:00:00')).lanes, { US: 'regular', AU: 'regular', CA: 'regular' });
  assert.equal(vietnamDay(Date.parse('2027-02-05T16:59:59Z')), '2027-02-05');
  assert.equal(vietnamDay(Date.parse('2027-02-05T17:00:00Z')), '2027-02-06');
});

test('each lane closes by itself: its cut-off, a full lane, a closed one, one without a cut-off', () => {
  const lanes = { US: { ...open, cutoff: '2027-01-20T17:00:00+07:00' }, AU: { status: 'full', cutoff: null }, CA: open };
  const before = seasonAt(T('2027-01-20T16:59:59'), { lanes });
  assert.deepEqual(before, { season: true, lanes: { US: 'season', AU: 'next', CA: 'season' }, changesAt: T('2027-01-20T17:00:00') });
  assert.equal(seasonAt(T('2027-01-20T17:00:00'), { lanes }).lanes.US, 'next');
  assert.equal(seasonAt(T('2027-01-20T17:00:00'), { lanes: { ...lanes, CA: { status: 'closed', cutoff: null } } }).season, false);
  // A time nobody can read closes the offer.
  assert.equal(seasonAt(T('2027-01-01T00:00:00'), { lanes: { US: { ...open, cutoff: '20/01/2027' } } }).lanes.US, 'next');
  assert.equal(seasonAt(T('2027-01-01T00:00:00'), { lanes, season: { on: false, endsAt: '2027-02-06T00:00:00+07:00' } }).season, false);
});
