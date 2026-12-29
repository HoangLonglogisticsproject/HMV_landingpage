import { LANES, SEASON } from '@/data/logistics/giftSeason';

const ISO = /^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?(Z|[+-]\d\d:\d\d)$/;
/** The instant of a configured time; one that cannot be read has passed (fail closed). */
const instant = time => (ISO.test(time) && Number.isFinite(Date.parse(time)) ? Date.parse(time) : Number.NEGATIVE_INFINITY);

/** The calendar day in Vietnam (UTC+7, no summer time) at `now`, as YYYY-MM-DD: never the device's own day. */
export const vietnamDay = now => new Date(now + 7 * 3_600_000).toISOString().slice(0, 10);

/**
 * What the page may say at `now` (milliseconds): `season`, whether any lane may still speak of Tết; `lanes`, each lane's state:
 * 'season' (before Tết), 'next' (its Tết offer is over: the next departure, if the customer wants it), 'regular' (outside the
 * campaign) or 'closed'; `changesAt`, the next moment this answer changes by itself, or null.
 */
export function seasonAt(now, { season = SEASON, lanes = LANES } = {}) {
  const ends = instant(season.endsAt);
  const running = season.on === true && now < ends;
  const times = running ? [ends] : [];
  const states = Object.entries(lanes).map(([id, { status, cutoff }]) => {
    if (status !== 'open' && status !== 'full') return [id, 'closed'];
    if (!running) return [id, 'regular'];
    const last = cutoff === null ? Number.POSITIVE_INFINITY : instant(cutoff);
    if (status === 'full' || now >= last) return [id, 'next'];
    if (last < ends) times.push(last);
    return [id, 'season'];
  });
  return {
    season: states.some(([, state]) => state === 'season'),
    lanes: Object.fromEntries(states),
    changesAt: times.length ? Math.min(...times) : null,
  };
}
