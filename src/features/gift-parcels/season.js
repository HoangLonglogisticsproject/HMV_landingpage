import { LANES, SEASON } from '@/data/logistics/giftSeason';

const ISO = /^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?(Z|[+-]\d\d:\d\d)$/;
/** The instant of a configured time; one that cannot be read has passed (fail closed). */
const instant = time => (ISO.test(time) && Number.isFinite(Date.parse(time)) ? Date.parse(time) : Number.NEGATIVE_INFINITY);

/** The calendar day in Vietnam (UTC+7, no summer time) at `now`, as YYYY-MM-DD: never the device's own day. */
export const vietnamDay = now => new Date(now + 7 * 3_600_000).toISOString().slice(0, 10);

/** One lane at `now`; `running`: the campaign is on. An offer nobody confirmed, or for another season, is never open. */
function laneAt({ status, cutoff, yearRound, updatedBy, updatedAt }, now, running) {
  if (status === 'pending') return 'pending';
  if (status !== 'open' && status !== 'full') return 'closed';
  if (!updatedBy || !updatedAt) return 'pending';
  if (!running) return yearRound === true ? 'regular' : 'pending';
  if (status === 'full') return 'full';
  return cutoff !== null && now >= instant(cutoff) ? 'late' : 'season';
}

/** The lanes HMV takes inquiries for as they are; for the two others the Tết offer is over, and the next departure is the customer's own choice. */
export const TAKING = ['season', 'regular'];
export const TET_OVER = ['full', 'late'];

/**
 * What the page may say at `now` (milliseconds): `season`, whether it may still speak of Tết; `lanes`, each lane's state:
 * 'pending' (to be confirmed by operations), 'season' (inquiries for Tết), 'full', 'late' (after its cut-off), 'regular' (outside
 * the campaign) or 'closed'; `taking`, whether HMV takes inquiries for any lane; `changesAt`, the next moment this answer
 * changes by itself, or null.
 */
export function seasonAt(now, { season = SEASON, lanes = LANES } = {}) {
  const ends = instant(season.endsAt);
  const running = season.on === true && now < ends;
  const states = Object.entries(lanes).map(([id, lane]) => [id, laneAt(lane, now, running)]);
  const cutoffs = states.filter(([id, state]) => state === 'season' && lanes[id].cutoff !== null).map(([id]) => instant(lanes[id].cutoff));
  return {
    season: running && states.some(([, state]) => state === 'season' || state === 'pending'),
    taking: states.some(([, state]) => TAKING.includes(state)),
    lanes: Object.fromEntries(states),
    changesAt: running ? Math.min(ends, ...cutoffs) : null,
  };
}
