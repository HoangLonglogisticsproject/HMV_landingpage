import { LANES, SEASON } from '@/data/logistics/giftSeason';

/** The calendar day in Vietnam (UTC+7, no summer time) at `now`, as YYYY-MM-DD: never the device's own day. */
export const vietnamDay = now => new Date(now + 7 * 3_600_000).toISOString().slice(0, 10);

const ISO = /^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?\+07:00$/;
/** The instant of a configured time in Vietnam; NaN for one that cannot be read or names a day that does not exist. */
function instant(time) {
  const at = ISO.test(time) ? Date.parse(time) : Number.NaN;
  return Number.isFinite(at) && vietnamDay(at) === time.slice(0, 10) ? at : Number.NaN;
}

/** Somebody confirmed the lane, at a moment that can be read and is not ahead of the clock. */
const isConfirmed = ({ updatedBy, updatedAt }, now) => String(updatedBy ?? '').trim() !== '' && instant(updatedAt) <= now;

/** One lane at `now`; `ends`: when the campaign does, or null outside it. What nobody confirmed, or cannot be read, waits. */
function laneAt(lane, now, ends) {
  const { status, cutoff, yearRound } = lane;
  if (status === 'pending') return 'pending';
  if (status !== 'open' && status !== 'full') return 'closed';
  if (!isConfirmed(lane, now)) return 'pending';
  if (ends === null) return yearRound === true ? 'regular' : 'pending';
  if (status === 'full') return 'full';
  const last = instant(cutoff);
  // No Tết offer without its last handover, and that is before Tết.
  if (Number.isNaN(last) || last >= ends) return 'pending';
  return now >= last ? 'late' : 'season';
}

/** The states in which HMV takes inquiries, and those in which the Tết offer is over: a later departure is the customer's own choice. */
const TAKING = new Set(['season', 'regular']);
export const TET_OVER = ['full', 'late'];
/** Whether a lane in this state takes a request: for a departure after Tết, only with a list HMV has approved. */
export const takes = (state, waitlist) => TAKING.has(state) || (TET_OVER.includes(state) && waitlist);

/**
 * What the page may say at `now` (milliseconds): `season`, whether it may still speak of Tết; `lanes`, each lane's state:
 * 'pending' (to be confirmed by operations), 'season' (inquiries for Tết), 'full', 'late' (after its cut-off), 'regular' (outside
 * the campaign) or 'closed'; `terms`, for each lane its `cutoff` while it takes inquiries for Tết (else null) and whether HMV takes
 * names for after Tết (`waitlist`); `taking`, whether HMV takes anything for any lane; `changesAt`, the next moment this answer
 * changes by itself, or null.
 */
export function seasonAt(now, { season = SEASON, lanes = LANES } = {}) {
  const last = instant(season.endsAt);
  const ends = season.on === true && now < last ? last : null;
  const entries = Object.entries(lanes).map(([id, lane]) => {
    const state = laneAt(lane, now, ends);
    return { id, state, cutoff: state === 'season' ? lane.cutoff : null, waitlist: lane.waitlist === true };
  });
  const cutoffs = entries.filter(({ cutoff }) => cutoff).map(({ cutoff }) => instant(cutoff));
  return {
    season: ends !== null && entries.some(({ state }) => state === 'season' || state === 'pending'),
    taking: entries.some(({ state, waitlist }) => takes(state, waitlist)),
    lanes: Object.fromEntries(entries.map(({ id, state }) => [id, state])),
    terms: Object.fromEntries(entries.map(({ id, cutoff, waitlist }) => [id, { cutoff, waitlist }])),
    changesAt: ends === null ? null : Math.min(ends, ...cutoffs),
  };
}

/** A configured time as people read it, always on Vietnam's clock. */
export const vietnamTime = (time, lang) => new Intl.DateTimeFormat(lang === 'vi' ? 'vi-VN' : 'en-GB', { timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'medium', timeStyle: 'short' }).format(new Date(time));
