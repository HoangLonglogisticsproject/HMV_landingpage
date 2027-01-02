import { afterEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { publish } from '../../support/publish.js';
import { GET } from '../../../app/api/gift-lanes/route.ts';
import { bothWays, seasonAt } from '@/features/gift-parcels/season';
import { LANES } from '@/data/logistics/giftSeason';
import { INBOUND } from '@/data/logistics/parcelLanes';

// What an open page asks every minute. The public site answers as it always has until the page of parcels both ways is published.
afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

test('the lanes to Vietnam are said where the page of both ways is open, and nowhere else', async () => {
  vi.useFakeTimers({ now: Date.parse('2027-01-10T09:00:00+07:00'), toFake: ['Date'] });
  const said = async () => (await GET()).json();
  const { out, in: inbound } = JSON.parse(JSON.stringify(bothWays(Date.now(), LANES, INBOUND)));
  assert.deepEqual(await said(), { now: Date.now(), lanesTab: 'off', ...out, inbound, inboundTab: 'off' });
  vi.stubEnv('VERCEL_ENV', 'production');
  assert.deepEqual(await said(), { now: Date.now(), lanesTab: 'off', ...JSON.parse(JSON.stringify(seasonAt(Date.now(), { lanes: LANES }))) });
  publish('/send-gifts-from-vietnam', '/international-parcels');
  assert.deepEqual((await said()).inbound, inbound);
  publish();
  assert.equal((await GET()).status, 404);
});
