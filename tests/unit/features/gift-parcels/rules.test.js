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

test('a lane that is closed or unknown takes nothing; one whose Tết offer is over takes names only with a list HMV approved', () => {
  assert.deepEqual(codes(review({}, { ...at, lanes: { US: 'closed' } })), ['laneClosed']);
  assert.deepEqual(codes(review({}, { ...at, lanes: {} })), ['laneClosed']);
  for (const state of ['full', 'late']) {
    const without = review({}, { ...at, lanes: { US: state } });
    assert.deepEqual([without.takes, without.notes], [false, ['tetOver', 'laterUnconfirmed']], state);
    const listed = review({}, { ...at, lanes: { US: state }, terms: { US: { cutoff: null, waitlist: true } } });
    assert.deepEqual([listed.takes, listed.notes], [true, ['tetOver', 'nextDeparture']], state);
  }
  const pending = review({ ready: '', need: '' }, { ...at, lanes: { US: 'pending' } });
  assert.deepEqual([pending.takes, pending.notes], [false, ['pending', 'dates']]);
});

test('handed over after the last day for Tết: never a request for Tết, while the lane goes on for the others', () => {
  // The brief's case: today 15 January 2027, the last handover for the US at 17:00 on 20 January.
  const cutoff = '2027-01-20T17:00:00+07:00';
  const when = (waitlist = false) => ({ today: '2027-01-15', lanes: { US: 'season' }, terms: { US: { cutoff, waitlist } } });
  const on = (ready, over, list) => {
    const { lane, takes, notes } = review({ ready, need: '', ...over }, when(list));
    return [lane, takes, notes.filter(note => note !== 'dates')];
  };
  assert.deepEqual(on('2027-01-19'), ['season', true, []]);
  assert.deepEqual(on('2027-01-20'), ['season', true, ['cutoffDay']]);
  for (const day of ['2027-01-21', '2027-01-22']) assert.deepEqual(on(day), ['late', false, ['afterCutoff', 'laterUnconfirmed']], day);
  assert.deepEqual(on('2027-01-22', {}, true), ['late', true, ['afterCutoff', 'nextDeparture']]);
  // Wished for before Tết as well: still not a request for Tết.
  assert.deepEqual(on('2027-01-22', { need: '2027-01-30' }), ['late', false, ['afterCutoff', 'laterUnconfirmed']]);
  // No day yet: nothing to compare. The last handover is on the lane itself.
  assert.deepEqual(on(''), ['season', true, []]);
});

test('waiting for after Tết needs the customer’s own word, and no delivery day before it', () => {
  const named = { ...base, origin: 'Đà Nẵng', need: '', parcels: [parcel({ items: [item('clothes', '1 áo dài')] })] };
  const listed = { lane: 'full', takes: true };
  assert.deepEqual(requestErrors(named, listed), { after: 'after' });
  assert.deepEqual(requestErrors({ ...named, after: true }, listed), {});
  assert.deepEqual(requestErrors({ ...named, after: true, need: '2027-02-05' }, listed), { need: 'needAfterTet' });
  assert.deepEqual(requestErrors({ ...named, after: true, need: '2027-02-06' }, listed), {});
  // Where HMV takes nothing the text to keep needs neither.
  assert.deepEqual(requestErrors({ ...named, need: '2027-01-30' }, { lane: 'full', takes: false }), {});
});

test('anything else than a form is a correction to make, never an exception', () => {
  for (const form of [null, {}, { route: 'constructor', role: '__proto__', parcels: 'x' }, { ...base, parcels: [null] }, { ...base, parcels: [{ items: [null] }] }, { ...base, zip: 2108 }]) assert.equal(reviewParcel(form, at).status, 'FIX');
  assert.deepEqual(requestErrors({ origin: '', parcels: [parcel({ items: [item('clothes', ' ')] })] }, { lane: 'season', takes: true }), { 'p0-i0-name': 'name', origin: 'origin' });
});

const T = time => Date.parse(`${time}+07:00`);
const CUTOFF = '2027-01-31T17:00:00+07:00';
const open = { status: 'open', cutoff: CUTOFF, yearRound: true, waitlist: false, updatedBy: 'test', updatedAt: '2026-12-29T08:00:00+07:00' };
const three = lane => ({ US: lane, AU: lane, CA: lane });
const none = { cutoff: null, waitlist: false };
test('the season ends at midnight of 6 February in Vietnam, on any device', () => {
  const lanes = three(open);
  assert.equal(seasonAt(T('2027-01-31T16:59:59'), { lanes }).season, true);
  assert.deepEqual(seasonAt(T('2027-02-05T23:59:59'), { lanes: three({ ...open, status: 'pending' }) }).season, true);
  assert.deepEqual(seasonAt(T('2027-02-06T00:00:00'), { lanes }), { season: false, taking: true, lanes: three('regular'), terms: three(none), changesAt: null });
  assert.equal(vietnamDay(Date.parse('2027-02-05T16:59:59Z')), '2027-02-05');
  assert.equal(vietnamDay(Date.parse('2027-02-05T17:00:00Z')), '2027-02-06');
});

test('each lane has its own state: a cut-off, a full lane, one not confirmed, a closed one', () => {
  const cutoff = '2027-01-20T17:00:00+07:00';
  const lanes = { US: { ...open, cutoff }, AU: { ...open, status: 'full' }, CA: { ...open, status: 'pending' } };
  assert.deepEqual(seasonAt(T('2027-01-20T16:59:59'), { lanes }), { season: true, taking: true, lanes: { US: 'season', AU: 'full', CA: 'pending' }, terms: { US: { cutoff, waitlist: false }, AU: none, CA: none }, changesAt: T('2027-01-20T17:00:00') });
  assert.deepEqual(seasonAt(T('2027-01-20T17:00:00'), { lanes }), { season: true, taking: false, lanes: { US: 'late', AU: 'full', CA: 'pending' }, terms: three(none), changesAt: T('2027-02-06T00:00:00') });
  assert.equal(seasonAt(T('2027-01-20T17:00:00'), { lanes: { ...lanes, CA: { ...open, status: 'closed' } } }).season, false);
  assert.equal(seasonAt(T('2027-01-01T00:00:00'), { lanes, season: { on: false, endsAt: '2027-02-06T00:00:00+07:00' } }).season, false);
  // A list for after Tết, on one lane only.
  assert.equal(seasonAt(T('2027-01-20T17:00:00'), { lanes: { ...lanes, AU: { ...lanes.AU, waitlist: true } } }).taking, true);
});

test('what is not certain never opens a lane: who, when, until when, an unknown word, an unreadable time, a season that ended', () => {
  const state = (lane, time = '2027-01-01T00:00:00') => seasonAt(T(time), { lanes: { US: { ...open, ...lane } } }).lanes.US;
  assert.deepEqual([state({}), state({ status: 'full' }), state({ status: 'pending' })], ['season', 'full', 'pending']);
  for (const status of ['open', 'full']) {
    for (const wrong of [{ updatedBy: '' }, { updatedBy: '   ' }, { updatedBy: undefined }, { updatedAt: '' }, { updatedAt: '2026-12-29' }, { updatedAt: 'hôm qua' }, { updatedAt: '2026-02-30T08:00:00+07:00' }, { updatedAt: '2027-01-01T00:01:00+07:00' }]) {
      assert.equal(state({ status, ...wrong }), 'pending', JSON.stringify(wrong));
    }
  }
  // An offer for Tết has its last handover, which is before Tết.
  for (const cutoff of [null, '', '20/01/2027', '2027-01-20', '2027-01-20T17:00:00Z', '2027-02-30T17:00:00+07:00', '2027-02-06T00:00:00+07:00']) assert.equal(state({ cutoff }), 'pending', String(cutoff));
  assert.deepEqual([state({ status: 'Open' }), state({ status: undefined })], ['closed', 'closed']);
  // Confirmed for Tết only: after it, nobody has said that the lane goes on.
  for (const status of ['open', 'full', 'pending']) assert.equal(state({ status, yearRound: false }, '2027-02-06T00:00:00'), 'pending');
  // An end that cannot be read is no season.
  assert.equal(seasonAt(T('2027-01-01T00:00:00'), { lanes: three(open), season: { on: true, endsAt: '6/2/2027' } }).season, false);
  // As the site stands: no lane is confirmed.
  assert.deepEqual(seasonAt(T('2027-01-01T00:00:00')), { season: true, taking: false, lanes: three('pending'), terms: three(none), changesAt: T('2027-02-06T00:00:00') });
});
