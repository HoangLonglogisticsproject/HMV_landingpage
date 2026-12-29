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
  for (const zip of ['00901', '96910', '96799', '09012', '34002', '96201', '00100']) assert.ok(review({ zip }).notes.includes('areaCheck'), zip);
  for (const zip of ['90210', '02108', '10001']) assert.ok(!review({ zip }).notes.includes('areaCheck'), zip);
});

test('numbers: a comma or a point, never negative, zero or another notation; three sides or none', () => {
  for (const kg of ['1e4', '0', '00,000', '-2', 'NaN', '1.2345', '3kg', '1,2.3']) assert.deepEqual(review({ parcels: [parcel({ kg })] }).errors, { 'p0-kg': 'kg' }, kg);
  assert.deepEqual(review({ parcels: [parcel({ w: '' })] }).errors, { 'p0-w': 'dims' });
  assert.deepEqual(review({ parcels: [parcel({ l: '0' })] }).errors, { 'p0-l': 'dims' });
  for (const size of [{ l: '231' }, { l: '90', w: '90', h: '90' }, { kg: '39.5' }]) assert.deepEqual(codes(review({ parcels: [parcel(size)] })), ['oversize']);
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
  const { notes } = review({}, { ...at, lanes: { US: 'full' } });
  assert.ok(notes.includes('nextDeparture') && !notes.includes('beforeTet'));
  assert.deepEqual(review({ ready: '', need: '' }, { ...at, lanes: { US: 'pending' } }).notes, ['pending', 'dates']);
});

test('anything else than a form is a correction to make, never an exception', () => {
  for (const form of [null, {}, { route: 'constructor', role: '__proto__', parcels: 'x' }, { ...base, parcels: [null] }, { ...base, parcels: [{ items: [null] }] }, { ...base, zip: 2108 }]) assert.equal(reviewParcel(form, at).status, 'FIX');
  assert.deepEqual(requestErrors({ origin: '', parcels: [parcel({ items: [item('clothes', ' ')] })] }), { 'p0-i0-name': 'name', origin: 'origin' });
});

const T = time => Date.parse(`${time}+07:00`);
const open = { status: 'open', cutoff: null, yearRound: true, updatedBy: 'test', updatedAt: '2026-12-29' };
const three = lane => ({ US: lane, AU: lane, CA: lane });
test('the season ends at midnight of 6 February in Vietnam, on any device', () => {
  const lanes = three(open);
  assert.equal(seasonAt(T('2027-02-05T23:59:59'), { lanes }).season, true);
  assert.deepEqual(seasonAt(T('2027-02-06T00:00:00'), { lanes }), { season: false, taking: true, lanes: three('regular'), changesAt: null });
  assert.equal(vietnamDay(Date.parse('2027-02-05T16:59:59Z')), '2027-02-05');
  assert.equal(vietnamDay(Date.parse('2027-02-05T17:00:00Z')), '2027-02-06');
});

test('each lane has its own state: a cut-off, a full lane, one not confirmed, a closed one', () => {
  const lanes = { US: { ...open, cutoff: '2027-01-20T17:00:00+07:00' }, AU: { ...open, status: 'full' }, CA: { ...open, status: 'pending' } };
  assert.deepEqual(seasonAt(T('2027-01-20T16:59:59'), { lanes }), { season: true, taking: true, lanes: { US: 'season', AU: 'full', CA: 'pending' }, changesAt: T('2027-01-20T17:00:00') });
  assert.deepEqual(seasonAt(T('2027-01-20T17:00:00'), { lanes }), { season: true, taking: false, lanes: { US: 'late', AU: 'full', CA: 'pending' }, changesAt: T('2027-02-06T00:00:00') });
  assert.equal(seasonAt(T('2027-01-20T17:00:00'), { lanes: { ...lanes, CA: { ...open, status: 'closed' } } }).season, false);
  assert.equal(seasonAt(T('2027-01-01T00:00:00'), { lanes, season: { on: false, endsAt: '2027-02-06T00:00:00+07:00' } }).season, false);
});

test('what is not certain never opens a lane: no name, no date, an unknown word, an unreadable time, a season that ended', () => {
  const state = (lane, time = '2027-01-01T00:00:00') => seasonAt(T(time), { lanes: { US: { ...open, ...lane } } }).lanes.US;
  assert.deepEqual([state({}), state({ updatedBy: '' }), state({ updatedAt: '' }), state({ status: 'pending' })], ['season', 'pending', 'pending', 'pending']);
  assert.deepEqual([state({ status: 'Open' }), state({ status: undefined }), state({ cutoff: '20/01/2027' })], ['closed', 'closed', 'late']);
  // Confirmed for Tết only: after it, nobody has said that the lane goes on.
  for (const status of ['open', 'full', 'pending']) assert.equal(state({ status, yearRound: false }, '2027-02-06T00:00:00'), 'pending');
  // As the site stands: no lane is confirmed.
  assert.deepEqual(seasonAt(T('2027-01-01T00:00:00')), { season: true, taking: false, lanes: three('pending'), changesAt: T('2027-02-06T00:00:00') });
});

// The service sheet of 28 December 2026, at each limit and just above it.
const sized = (route, over) => {
  const answer = review({ route, zip: { US: '02108', AU: '3000', CA: 'V6B 1A1' }[route], parcels: [parcel({ kg: '5', l: '40', w: '30', h: '20', ...over })] });
  return answer.status === 'OUT_OF_SCOPE' ? answer.stops.map(stop => stop.code).join() : ['sizeCheck', 'carrierAU', 'surcharge'].filter(note => answer.notes.includes(note)).join();
};
test('United States, AIR CT-USA: taken, taken with a surcharge, refused', () => {
  for (const [over, expected] of [
    [{ kg: '22' }, ''], [{ kg: '22,1' }, 'surcharge'], [{ kg: '39' }, 'surcharge'], [{ kg: '39,1' }, 'oversize'],
    [{ l: '119' }, ''], [{ l: '119,5' }, 'surcharge'], [{ l: '230', w: '20', h: '20' }, 'surcharge'], [{ l: '230,5', w: '10', h: '10' }, 'oversize'],
    [{ l: '80', w: '70', h: '10' }, ''], [{ l: '80', w: '71', h: '10' }, 'surcharge'],
    [{ l: '100', w: '50', h: '30' }, ''], [{ l: '100', w: '50', h: '31' }, 'surcharge'],
    [{ l: '110', w: '60', h: '40' }, 'surcharge'], [{ l: '110', w: '60', h: '40,5' }, 'oversize'],
    // The sides in any order.
    [{ l: '10', w: '10', h: '231' }, 'oversize'],
  ]) assert.equal(sized('US', over), expected, JSON.stringify(over));
});

test('Australia: over Australia Post’s limits is a question for HMV, never a refusal; its limit divides by 4000, not 6000', () => {
  for (const [over, expected] of [
    [{ kg: '21,5' }, ''], [{ kg: '21,6' }, 'carrierAU'], [{ l: '100' }, ''], [{ l: '100,5' }, 'carrierAU'],
    [{ l: '50', w: '43', h: '40' }, ''], [{ l: '50', w: '43', h: '40,1' }, 'carrierAU'],
  ]) assert.equal(sized('AU', over), expected, JSON.stringify(over));
});

test('Canada: refused above both limits; above one of them, or longer than the sheet speaks of, a person decides', () => {
  for (const [over, expected] of [
    [{ kg: '22' }, ''], [{ kg: '22,5' }, 'surcharge'], [{ kg: '68' }, 'surcharge'], [{ kg: '68,5' }, 'sizeCheck'],
    [{ l: '119' }, ''], [{ l: '120' }, 'surcharge'], [{ l: '270', w: '20', h: '20' }, 'surcharge'], [{ l: '271', w: '20', h: '20' }, 'sizeCheck'],
    [{ l: '110', w: '60', h: '49' }, ''], [{ l: '110', w: '60', h: '50' }, 'surcharge'],
    [{ l: '110', w: '80', h: '70' }, 'surcharge'], [{ l: '110', w: '80', h: '71' }, 'sizeCheck'],
    [{ kg: '69', l: '110', w: '80', h: '71' }, 'oversize'], [{ kg: '69', l: '', w: '', h: '' }, 'sizeCheck'],
  ]) assert.equal(sized('CA', over), expected, JSON.stringify(over));
});

test('a departure after Tết is the customer’s own word, asked only where the Tết offer is over', () => {
  const form = { ...base, origin: 'Đà Nẵng', parcels: [parcel({ items: [item('clothes', '1 áo dài')] })] };
  for (const lane of ['full', 'late']) {
    assert.deepEqual(requestErrors(form, lane), { after: 'after' });
    assert.deepEqual(requestErrors({ ...form, after: 'yes' }, lane), { after: 'after' });
    assert.deepEqual(requestErrors({ ...form, after: true }, lane), {});
  }
  for (const lane of ['season', 'pending', 'regular']) assert.deepEqual(requestErrors(form, lane), {});
});
