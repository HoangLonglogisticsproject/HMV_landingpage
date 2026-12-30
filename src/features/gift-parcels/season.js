import { LANES, SEASON } from '@/data/logistics/giftSeason';

/** The calendar day in Vietnam (UTC+7, no summer time) at `now`, as YYYY-MM-DD: never the device's own day. */
export const vietnamDay = now => new Date(now + 7 * 3_600_000).toISOString().slice(0, 10);

const ISO = /^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?\+07:00$/;
/** The instant of a configured time in Vietnam; NaN for one that cannot be read or names a day or an hour that does not exist. */
export function instant(time) {
  const at = ISO.test(time) ? Date.parse(time) : Number.NaN;
  return Number.isFinite(at) && vietnamDay(at) === time.slice(0, 10) ? at : Number.NaN;
}

/** Somebody confirmed the lane, at a moment that can be read and is not ahead of the clock. */
const isConfirmed = ({ updatedBy, updatedAt }, now) => String(updatedBy ?? '').trim() !== '' && instant(updatedAt) <= now;

/** The lane's offer for Tết at `now`; `ends`: when the campaign does. What nobody confirmed, or cannot be read, waits. */
function tetAt({ status, cutoff }, confirmed, now, ends) {
  if (status === 'full') return 'full';
  const last = instant(cutoff);
  // No Tết offer without its last handover, and that is before Tết.
  if (status === 'pending' || !confirmed || Number.isNaN(last) || last >= ends) return 'pending';
  return now >= last ? 'late' : 'season';
}

/** One lane at `now`: its state, and what its ordinary service takes, which the event never changes. `ends`: null outside the campaign. */
function laneAt(lane, now, ends) {
  if (!['pending', 'open', 'full'].includes(lane.status)) return { state: 'closed', regular: false, waitlist: false };
  const confirmed = isConfirmed(lane, now);
  const regular = lane.yearRound === true && confirmed;
  const waitlist = lane.waitlist === true && confirmed;
  if (ends === null) return { state: regular ? 'regular' : 'pending', regular, waitlist };
  return { state: tetAt(lane, confirmed, now, ends), regular, waitlist };
}

/** The states in which the Tết offer is over: anything later is the customer's own choice. */
export const TET_OVER = ['full', 'late'];

/**
 * What HMV takes an inquiry for on a lane in this state: 'tet'; 'regular', the ordinary service; 'waitlist', a name for a departure after
 * Tết, on a list HMV approved; or null, nothing.
 */
export function offerOf(state, { regular, waitlist } = {}) {
  if (state === 'season') return 'tet';
  if (state !== 'closed' && regular) return 'regular';
  return TET_OVER.includes(state) && waitlist ? 'waitlist' : null;
}

/** An offer the customer did not come for, which was Tết: it needs their own word (rules.js). */
export const needsWord = (state, offer) => offer === 'waitlist' || (offer === 'regular' && state !== 'regular');

/**
 * What the site may say at `now` (milliseconds): `season`, whether it may still invite for Tết: a listed lane takes inquiries for it, or may
 * yet be confirmed in time; `until`, when that ends by itself (else null); `lanes`, each lane's state: 'pending' (to be confirmed by
 * operations), 'season' (inquiries for Tết), 'full', 'late' (after its cut-off), 'regular' (outside the campaign) or 'closed'; `terms`, for
 * each lane its `cutoff` while it takes inquiries for Tết (else null), whether its ordinary service does (`regular`) and whether HMV takes
 * names for after Tết (`waitlist`); `taking`, whether HMV takes anything for any lane; `changesAt`, the next moment this answer changes by
 * itself, or null.
 */
export function seasonAt(now, { season = SEASON, lanes = LANES } = {}) {
  const last = instant(season.endsAt);
  const ends = season.on === true && now < last ? last : null;
  const confirmBy = Math.min(last, instant(season.confirmBy));
  const entries = Object.entries(lanes).map(([id, lane]) => {
    const { state, regular, waitlist } = laneAt(lane, now, ends);
    const invites = state === 'season' || (state === 'pending' && lane.unread !== true && now < confirmBy);
    return { id, state, invites: ends !== null && lane.listed !== false && invites, terms: { cutoff: state === 'season' ? lane.cutoff : null, regular, waitlist } };
  });
  const cutoffs = list => list.filter(({ terms }) => terms.cutoff).map(({ terms }) => instant(terms.cutoff));
  const inviting = entries.filter(({ invites }) => invites);
  const until = inviting.length ? Math.max(...(inviting.some(({ state }) => state === 'pending') ? [confirmBy] : []), ...cutoffs(inviting)) : null;
  return {
    season: inviting.length > 0,
    until,
    taking: entries.some(({ state, terms }) => offerOf(state, terms) !== null),
    lanes: Object.fromEntries(entries.map(({ id, state }) => [id, state])),
    terms: Object.fromEntries(entries.map(({ id, terms }) => [id, terms])),
    changesAt: ends === null ? null : Math.min(ends, until ?? ends, ...cutoffs(entries)),
  };
}

/** The lanes the site offers, in their order; `named`: one more that the visitor's own link or form names. */
export const offered = (lanes, ...named) => Object.keys(lanes).filter(id => lanes[id].listed !== false || named.includes(id));

/** A configured time as people read it, always on Vietnam's clock; `short`: without its year. */
export function vietnamTime(time, lang, short = false) {
  const vi = lang === 'vi';
  const parts = short ? { day: 'numeric', month: vi ? 'numeric' : 'short', hour: '2-digit', minute: '2-digit' } : { dateStyle: 'medium', timeStyle: 'short' };
  return new Intl.DateTimeFormat(vi ? 'vi-VN' : 'en-GB', { timeZone: 'Asia/Ho_Chi_Minh', ...parts }).format(new Date(time));
}
