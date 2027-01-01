import { readFileSync } from 'node:fs';
import { afterEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { FEATURED } from '@/data/logistics/destinations';
import { INBOUND, INBOUND_ELSEWHERE } from '@/data/logistics/parcelLanes';
import { requestOf, seasonAt } from '@/features/gift-parcels/season';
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
