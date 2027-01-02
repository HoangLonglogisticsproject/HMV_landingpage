import { test } from 'vitest';
import assert from 'node:assert/strict';
import { postalCode, requestErrors, reviewParcel } from '@/features/gift-parcels/rules.js';
import { namedOf, requestOf, seasonAt, vietnamDay } from '@/features/gift-parcels/season.js';
import { FEATURED } from '@/data/logistics/destinations.js';
import { LANES } from '@/data/logistics/giftSeason.js';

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

test('a lane that is closed or unknown takes nothing; one whose Tết offer is over takes what HMV has confirmed besides, and says what is left', () => {
  assert.deepEqual(codes(review({}, { ...at, lanes: { US: 'closed' } })), ['laneClosed']);
  assert.deepEqual(codes(review({}, { ...at, lanes: {} })), ['laneClosed']);
  const on = (state, also) => {
    const { lane, offer, options } = review({ ready: '', need: '' }, { ...at, lanes: { US: state }, terms: { US: { cutoff: null, regular: false, waitlist: false, ...also } } });
    return [lane, offer, options];
  };
  for (const state of ['full', 'late']) {
    assert.deepEqual(on(state), [state, null, ['later']]);
    assert.deepEqual(on(state, { waitlist: true }), [state, 'waitlist', ['waitlist']]);
    // The ordinary service has departures, the list has none yet.
    assert.deepEqual(on(state, { regular: true, waitlist: true }), [state, 'regular', ['regular']]);
  }
  assert.deepEqual(on('pending'), ['pending', null, ['pending']]);
  assert.deepEqual(on('pending', { waitlist: true }), ['pending', null, ['pending']]);
  assert.deepEqual(on('pending', { regular: true }), ['pending', 'regular', ['regular']]);
  // A question is taken wherever nothing better is: never an acceptance, and never on a closed lane.
  for (const state of ['pending', 'full', 'late']) assert.deepEqual(on(state, { advice: true }), [state, 'advice', ['advice']]);
  assert.deepEqual(on('full', { advice: true, waitlist: true }), ['full', 'waitlist', ['waitlist']]);
  assert.deepEqual(on('season', { advice: true }), ['season', 'tet', []]);
  assert.deepEqual(codes(review({}, { ...at, lanes: { US: 'closed' }, terms: { US: { advice: true } } })), ['laneClosed']);
  // Taken as the customer meant it: nothing else to choose.
  assert.deepEqual(on('season', { regular: true }), ['season', 'tet', []]);
  assert.deepEqual(on('regular', { regular: true }), ['regular', 'regular', []]);
});

test('handed over after the last day for Tết: never a request for Tết, while the lane goes on for the others', () => {
  // The brief's case: today 15 January 2027, the last handover for the US at 17:00 on 20 January.
  const cutoff = '2027-01-20T17:00:00+07:00';
  const on = (ready, over, also) => {
    const { lane, offer, options, notes } = review({ ready, need: '', ...over }, { today: '2027-01-15', lanes: { US: 'season' }, terms: { US: { cutoff, regular: false, waitlist: false, ...also } } });
    return [lane, offer, options, notes.filter(note => note !== 'dates')];
  };
  assert.deepEqual(on('2027-01-19'), ['season', 'tet', [], []]);
  assert.deepEqual(on('2027-01-20'), ['season', 'tet', [], ['cutoffDay']]);
  // An earlier day is still possible: said first.
  for (const day of ['2027-01-21', '2027-01-22']) assert.deepEqual(on(day), ['late', null, ['earlier', 'later'], []], day);
  assert.deepEqual(on('2027-01-22', {}, { waitlist: true }), ['late', 'waitlist', ['earlier', 'waitlist'], []]);
  assert.deepEqual(on('2027-01-22', {}, { regular: true }), ['late', 'regular', ['earlier', 'regular'], []]);
  assert.deepEqual(on('2027-01-22', {}, { advice: true }), ['late', 'advice', ['earlier', 'advice'], []]);
  // Wished for before Tết as well: still not a request for Tết.
  assert.deepEqual(on('2027-01-22', { need: '2027-01-30' }), ['late', null, ['earlier', 'later'], []]);
  // No day yet: nothing to compare. The last handover is on the lane itself.
  assert.deepEqual(on(''), ['season', 'tet', [], []]);
});

test('anything else than the Tết they came for needs the customer’s own word; a list for after Tết also takes no delivery day before it', () => {
  const named = { ...base, origin: 'Đà Nẵng', need: '', parcels: [parcel({ items: [item('clothes', '1 áo dài')] })] };
  const listed = { lane: 'full', offer: 'waitlist' };
  assert.deepEqual(requestErrors(named, listed), { after: 'waitlist' });
  assert.deepEqual(requestErrors({ ...named, after: true }, listed), {});
  assert.deepEqual(requestErrors({ ...named, after: true, need: '2027-02-05' }, listed), { need: 'needAfterTet' });
  assert.deepEqual(requestErrors({ ...named, after: true, need: '2027-02-06' }, listed), {});
  // The ordinary service during the event: a wish for an earlier day stays a wish.
  for (const lane of ['pending', 'full', 'late']) {
    assert.deepEqual(requestErrors(named, { lane, offer: 'regular' }), { after: 'regular' }, lane);
    assert.deepEqual(requestErrors({ ...named, after: true, need: '2027-01-30' }, { lane, offer: 'regular' }), {}, lane);
  }
  // What they came for, and a text to keep where HMV takes nothing: no word needed.
  for (const answer of [{ lane: 'season', offer: 'tet' }, { lane: 'regular', offer: 'regular' }, { lane: 'full', offer: null }, { lane: 'pending', offer: 'advice' }, { lane: 'full', offer: 'advice' }]) assert.deepEqual(requestErrors({ ...named, need: '2027-01-30' }, answer), {}, answer.lane);
});

test('anything else than a form is a correction to make, never an exception', () => {
  for (const form of [null, {}, { route: 'constructor', role: '__proto__', parcels: 'x' }, { ...base, parcels: [null] }, { ...base, parcels: [{ items: [null] }] }, { ...base, zip: 2108 }]) assert.equal(reviewParcel(form, at).status, 'FIX');
  assert.deepEqual(requestErrors({ origin: '', parcels: [parcel({ items: [item('clothes', ' ')] })] }, { lane: 'season', offer: 'tet' }), { 'p0-i0-name': 'name', origin: 'origin' });
});

const T = time => Date.parse(`${time}+07:00`);
const TET = '2027-02-06T00:00:00+07:00';
const SEASON = { on: true, endsAt: TET, confirmBy: '2027-01-23T00:00:00+07:00' };
const CUTOFF = '2027-01-31T17:00:00+07:00';
/** Confirmed by operations for Tết; its ordinary service is not. */
const open = { listed: true, status: 'open', cutoff: CUTOFF, yearRound: false, waitlist: false, updatedBy: 'test', updatedAt: '2026-12-29T08:00:00+07:00' };
const ordinary = { ...open, yearRound: true };
const three = lane => ({ US: lane, AU: lane, CA: lane });
const none = { cutoff: null, regular: false, waitlist: false, advice: true, listed: true, supplied: true };
const seen = (time, lanes, season = SEASON) => seasonAt(T(time), { lanes, season });

test('the season ends at midnight of 6 February in Vietnam, on any device; what is confirmed besides goes on', () => {
  const late = { ...open, cutoff: '2027-02-05T23:59:59+07:00' };
  assert.equal(seen('2027-02-05T23:59:58', three(late)).season, true);
  assert.deepEqual(seen('2027-02-06T00:00:00', three(late)), { event: null, season: false, until: null, invites: {}, taking: true, elsewhere: 'check', lanes: three('pending'), terms: three(none), changesAt: null });
  assert.deepEqual(seen('2027-02-06T00:00:00', three(ordinary)), { event: null, season: false, until: null, invites: {}, taking: true, elsewhere: 'check', lanes: three('regular'), terms: three({ ...none, regular: true }), changesAt: null });
  assert.equal(vietnamDay(Date.parse('2027-02-05T16:59:59Z')), '2027-02-05');
  assert.equal(vietnamDay(Date.parse('2027-02-05T17:00:00Z')), '2027-02-06');
});

test('each lane has its own state: a cut-off, a full lane, one not confirmed, a closed one; the invitation ends with the last of them', () => {
  const cutoff = '2027-01-20T17:00:00+07:00';
  const lanes = { US: { ...open, cutoff }, AU: { ...open, status: 'full' }, CA: { ...open, status: 'pending' } };
  assert.deepEqual(seen('2027-01-20T16:59:59', lanes), { event: ['US', 'AU', 'CA'], season: true, until: T('2027-01-23T00:00:00'), invites: { US: T('2027-01-20T17:00:00'), CA: T('2027-01-23T00:00:00') }, taking: true, elsewhere: 'check', lanes: { US: 'season', AU: 'full', CA: 'pending' }, terms: { US: { ...none, cutoff }, AU: none, CA: none }, changesAt: T('2027-01-20T17:00:00') });
  assert.deepEqual(seen('2027-01-20T17:00:00', lanes), { event: ['US', 'AU', 'CA'], season: true, until: T('2027-01-23T00:00:00'), invites: { CA: T('2027-01-23T00:00:00') }, taking: true, elsewhere: 'check', lanes: { US: 'late', AU: 'full', CA: 'pending' }, terms: three(none), changesAt: T('2027-01-23T00:00:00') });
  // Nothing left before Tết: the clock to Tết invites nobody any more.
  const over = { ...lanes, CA: { ...open, status: 'closed' } };
  assert.deepEqual([seen('2027-01-20T16:59:59', over).until, seen('2027-01-20T17:00:00', over).season], [T(cutoff.slice(0, 19)), false]);
  assert.equal(seen('2027-01-01T00:00:00', lanes, { ...SEASON, on: false }).season, false);
});

test('the event itself runs until Tết for every lane that is offered and not closed, whatever may still arrive before it', () => {
  const lanes = { US: { ...open, cutoff: '2027-01-20T17:00:00+07:00' }, AU: { ...open, listed: false }, CA: { ...open, status: 'pending' } };
  const at = (time, over = {}, season = SEASON) => { const { event, season: before } = seen(time, { ...lanes, ...over }, season); return [event, before]; };
  assert.deepEqual(at('2027-01-20T09:00:00'), [['US', 'CA'], true]);
  // Past the last handover and the day to confirm by: the event stays, and speaks of no parcel before Tết.
  for (const time of ['2027-01-23T00:00:00', '2027-02-05T23:59:59']) assert.deepEqual(at(time), [['US', 'CA'], false], time);
  assert.deepEqual(at('2027-02-06T00:00:00'), [null, false]);
  assert.deepEqual(at('2027-02-01T00:00:00', { US: { ...open, status: 'closed' } })[0], ['CA']);
  assert.deepEqual(at('2027-02-01T00:00:00', { US: { ...open, unread: true }, CA: { ...open, unread: true } })[0], []);
  assert.equal(at('2027-02-01T00:00:00', {}, { ...SEASON, on: false })[0], null);
  assert.equal(at('2027-02-01T00:00:00', { US: { ...open, eventOff: true } })[0], null);
});

test('two cut-offs: each lane leaves the invitation at its own, and the next change is always the nearest one, a day to confirm by too', () => {
  const lanes = { US: { ...open, cutoff: '2027-01-18T17:00:00+07:00' }, CA: { ...open, cutoff: '2027-01-20T17:00:00+07:00' } };
  const at = (time, over = {}) => { const { invites, changesAt } = seen(time, { ...lanes, ...over }); return [Object.keys(invites), changesAt]; };
  assert.deepEqual(at('2027-01-18T16:59:59'), [['US', 'CA'], T('2027-01-18T17:00:00')]);
  assert.deepEqual(at('2027-01-18T17:00:00'), [['CA'], T('2027-01-20T17:00:00')]);
  assert.deepEqual(at('2027-01-18T17:00:00', { CA: { ...open, status: 'full' } })[0], []);
  // The lane that waits stops inviting before the other's last handover.
  assert.deepEqual(at('2027-01-19T00:00:00', { US: open, CA: { ...open, status: 'pending' } }), [['US', 'CA'], T('2027-01-23T00:00:00')]);
});

test('the event ended by hand changes no lane: closed stays closed, an ordinary service goes on, nothing says Tết', () => {
  const lanes = { US: { ...ordinary, eventOff: true }, CA: { ...ordinary, status: 'closed', eventOff: true }, AU: { ...open, eventOff: true } };
  const now = seen('2027-01-10T09:00:00', lanes);
  assert.deepEqual([now.season, now.invites, now.changesAt, now.lanes], [false, {}, null, { US: 'regular', CA: 'closed', AU: 'pending' }]);
  assert.deepEqual(namedOf(now, lanes), ['US', 'AU']);
});

test('a lane that waits for its schedule invites until the day HMV still means to confirm it, never up to Tết; an unlisted or unread one never', () => {
  const waiting = { ...open, status: 'pending' };
  assert.deepEqual([seen('2027-01-22T23:59:59', three(waiting)).season, seen('2027-01-23T00:00:00', three(waiting)).season], [true, false]);
  // Confirmed in time: until its own last handover.
  assert.deepEqual([seen('2027-01-23T00:00:00', { US: open, CA: waiting }).season, seen('2027-01-31T17:00:00', { US: open, CA: waiting }).season], [true, false]);
  for (const lane of [{ ...waiting, listed: false }, { ...open, listed: false }, { ...waiting, unread: true }]) assert.equal(seen('2027-01-10T00:00:00', { US: lane }).season, false, JSON.stringify(lane));
  // An end or a day to confirm that cannot be read invites nobody.
  for (const wrong of [{ endsAt: '6/2/2027' }, { confirmBy: '23/1/2027' }]) assert.equal(seen('2027-01-01T00:00:00', three(waiting), { ...SEASON, ...wrong }).season, false, JSON.stringify(wrong));
});

test('the ordinary service, once confirmed, takes requests before, during and after the event, however that ends; closed is closed', () => {
  const states = { pending: { status: 'pending', cutoff: null }, open: {}, full: { status: 'full' }, late: { cutoff: '2026-12-31T17:00:00+07:00' } };
  const times = [['during', '2027-01-15T09:00:00', SEASON], ['ended early', '2027-01-15T09:00:00', { ...SEASON, on: false }], ['after', '2027-02-06T00:00:00', SEASON], ['in autumn', '2027-10-01T09:00:00', SEASON]];
  const takes = (lane, time, season) => {
    const now = seen(time, { US: lane }, season);
    return review({ ready: '', need: '' }, { today: time.slice(0, 10), ...now }).offer;
  };
  for (const [when, time, season] of times) {
    for (const [name, over] of Object.entries(states)) {
      const tet = name === 'open' && when === 'during';
      assert.equal(takes({ ...ordinary, ...over }, time, season), tet ? 'tet' : 'regular', `${name}, ${when}`);
      assert.equal(takes({ ...open, ...over }, time, season), tet ? 'tet' : 'advice', `${name}, ${when}, ordinary service not confirmed`);
    }
    for (const status of ['closed', 'stop', '', undefined]) assert.deepEqual(codes(review({ ready: '', need: '' }, { today: time.slice(0, 10), ...seen(time, { US: { ...ordinary, status } }, season) })), ['laneClosed'], `${status}, ${when}`);
    // Nobody confirmed it: a question only. Not offered, or operations' word cannot be read: nothing.
    assert.equal(takes({ ...ordinary, ...states.full, updatedBy: '' }, time, season), 'advice', when);
    for (const over of [{ listed: false }, { unread: true }]) assert.equal(takes({ ...open, ...states.full, ...over }, time, season), null, when);
  }
});

test('what is not certain never opens a lane: who, when, until when, an unknown word, an unreadable time; to stop needs no signature', () => {
  const state = (lane, time = '2027-01-01T00:00:00') => seen(time, { US: { ...open, ...lane } }).lanes.US;
  assert.deepEqual([state({}), state({ status: 'full' }), state({ status: 'pending' })], ['season', 'full', 'pending']);
  for (const wrong of [{ updatedBy: '' }, { updatedBy: '   ' }, { updatedBy: undefined }, { updatedAt: '' }, { updatedAt: '2026-12-29' }, { updatedAt: 'hôm qua' }, { updatedAt: '2026-02-30T08:00:00+07:00' }, { updatedAt: '2026-12-29T07:75:00+07:00' }, { updatedAt: '2027-01-01T00:01:00+07:00' }]) {
    assert.equal(state(wrong), 'pending', JSON.stringify(wrong));
    assert.equal(state({ status: 'full', ...wrong }), 'full', JSON.stringify(wrong));
    assert.equal(state({ status: 'closed', ...wrong }), 'closed', JSON.stringify(wrong));
    // The ordinary service as well.
    assert.equal(seen('2027-03-01T00:00:00', { US: { ...ordinary, ...wrong, ...(wrong.updatedAt === '2027-01-01T00:01:00+07:00' ? { updatedAt: '2027-03-01T00:01:00+07:00' } : {}) } }).lanes.US, 'pending', JSON.stringify(wrong));
  }
  // An offer for Tết has its last handover, which is before Tết.
  for (const cutoff of [null, '', '20/01/2027', '2027-01-20', '2027-01-20T17:00:00Z', '2027-01-20T17:75:00+07:00', '2027-02-30T17:00:00+07:00', TET]) assert.equal(state({ cutoff }), 'pending', String(cutoff));
  assert.deepEqual([state({ status: 'Open' }), state({ status: undefined })], ['closed', 'closed']);
  // Confirmed for Tết only: after it, nobody has said that the lane goes on.
  for (const status of ['open', 'full', 'pending']) assert.equal(state({ status }, '2027-02-06T00:00:00'), 'pending');
});

test('as the site stands: HMV answers questions for the nine featured destinations, and no schedule is confirmed', () => {
  const now = seasonAt(T('2027-01-01T00:00:00'));
  assert.deepEqual(Object.keys(LANES), FEATURED);
  assert.deepEqual([now.season, now.taking, now.event], [true, true, FEATURED]);
  for (const id of FEATURED) assert.deepEqual([now.lanes[id], now.terms[id], requestOf(now, id)], ['pending', none, 'lane'], id);
  assert.deepEqual([requestOf(now, 'TW'), requestOf(now, 'OTHER')], ['check', 'check']);
  assert.deepEqual(seasonAt(T('2027-02-06T00:00:00')).season, false);
});
