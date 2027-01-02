import { readFileSync } from 'node:fs';
import { afterEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { FEATURED } from '@/data/logistics/destinations';
import { LANES } from '@/data/logistics/giftSeason';
import { INBOUND, INBOUND_ELSEWHERE } from '@/data/logistics/parcelLanes';
import { bothWays, requestOf, seasonAt } from '@/features/gift-parcels/season';
import { laneSource } from '@/next/inquiry/laneBoard';
import { situationOf } from '@/next/parcels/situation';

const NOW = Date.parse('2027-01-10T10:00:00+07:00');
afterEach(() => vi.unstubAllEnvs());

test('a review address stops a lane in the one direction it names, on a review copy alone', async () => {
  const taken = async () => {
    const { live, states } = await situationOf({ at: '2027-03-01T09:00', closed: 'KR', closedIn: 'US' });
    return { live, out: ['KR', 'US'].filter(id => requestOf(states.out, id)), in: ['KR', 'US'].filter(id => requestOf(states.in, id)) };
  };
  assert.deepEqual(await taken(), { live: false, out: ['US'], in: ['KR'] });
  vi.stubEnv('VERCEL_ENV', 'production');
  assert.deepEqual(await taken(), { live: true, out: ['KR', 'US'], in: ['KR', 'US'] });
});

test('one campaign for both directions, each with its own schedule: nothing says that a parcel to Vietnam arrives before Tết, and after Tết neither is in it', async () => {
  const at = async time => (await situationOf({ at: time })).states;
  const season = await at('2027-01-10T09:00');
  assert.deepEqual([season.out.event.length, season.in.event.length], [FEATURED.length, FEATURED.length]);
  // Nobody has confirmed a lane to Vietnam: no last handover, no lane of the season.
  for (const id of FEATURED) assert.deepEqual([season.in.lanes[id], season.in.terms[id].cutoff], ['pending', null], id);
  const after = await at('2027-02-06T00:00');
  for (const way of ['out', 'in']) {
    assert.deepEqual([after[way].event, after[way].season], [null, false], way);
    for (const id of FEATURED) assert.ok(requestOf(after[way], id), `${way} ${id}: the service goes on all year`);
  }
});

test('operations end the campaign for both directions at once, and stop a lane in its own alone', () => {
  const ended = bothWays(NOW, { ...LANES, US: { ...LANES.US, eventOff: true } }, INBOUND);
  assert.deepEqual([ended.out.event, ended.in.event], [null, null]);
  assert.deepEqual([requestOf(ended.out, 'US'), requestOf(ended.in, 'US')], ['lane', 'check']);
  const stopped = bothWays(NOW, { ...LANES, JP: { ...LANES.JP, status: 'closed' } }, INBOUND);
  assert.deepEqual([requestOf(stopped.out, 'JP'), requestOf(stopped.in, 'JP')], [null, 'check']);
  // The site's own words say of each what it is: no lane to Vietnam takes the last handover of one from it.
  const confirmed = { listed: true, status: 'open', cutoff: '2027-01-20T17:00:00+07:00', yearRound: false, waitlist: false, updatedBy: 'test', updatedAt: '2027-01-05T09:00:00+07:00' };
  const both = bothWays(NOW, { ...LANES, US: confirmed }, INBOUND);
  assert.deepEqual([both.out.lanes.US, both.in.lanes.US], ['season', 'pending']);
});

test('what HMV can supply is said of each direction apart, and never read from the other: one lane confirmed, doubted or left out changes its own alone', () => {
  const asked = (out, back, id = 'JP') => {
    const now = bothWays(NOW, out, back);
    return [requestOf(now.out, id), requestOf(now.in, id)];
  };
  assert.deepEqual(asked(LANES, INBOUND), ['lane', 'check']);
  assert.deepEqual(asked(LANES, { ...INBOUND, JP: { ...INBOUND.JP, supplied: true } }), ['lane', 'lane']);
  assert.deepEqual(asked({ ...LANES, JP: { ...LANES.JP, supplied: false } }, { ...INBOUND, JP: { ...INBOUND.JP, supplied: true } }), ['check', 'lane']);
  // Not among the lanes of its direction: a country like any other there, though the other direction has it first.
  const { JP: _ours, ...rest } = INBOUND;
  assert.deepEqual(asked(LANES, rest), ['lane', 'check']);
  assert.deepEqual(asked(LANES, { ...rest, US: { ...INBOUND.US, othersOff: true } }), ['lane', null]);
  // One that is, and waits for a partner, is no "other country": that row does not stop it.
  assert.deepEqual(asked(LANES, { ...INBOUND, US: { ...INBOUND.US, othersOff: true } }), ['lane', 'check']);
});

test('the tab proposed for the lanes to Vietnam, as the document hands it over: HMV answers for every country first, and a row stops its own alone', async () => {
  const [head, ...rows] = readFileSync('docs/inbound/PARCEL_JOURNEY.md', 'utf8').replaceAll('\r', '').split('```csv\n')[1].split('\n```')[0].split('\n').map(line => line.split(','));
  const places = [...FEATURED, 'MY', 'TW'];
  const taken = async body => {
    const now = await laneSource({ GIFT_LANES_TAB: 'Inbound Lanes' }, { lanes: INBOUND, read: async () => [head, ...body], now: () => NOW })();
    const state = seasonAt(NOW, { season: { on: false, endsAt: '' }, lanes: now, others: INBOUND_ELSEWHERE });
    return places.filter(id => requestOf(state, id));
  };
  assert.deepEqual(await taken(rows), places);
  for (const [name] of rows) {
    const stopped = name === 'Others' ? ['MY', 'TW'] : [name];
    assert.deepEqual(await taken(rows.map(([lane, word, ...rest]) => [lane, lane === name ? 'closed' : word, ...rest])), places.filter(id => !stopped.includes(id)), name);
  }
});
