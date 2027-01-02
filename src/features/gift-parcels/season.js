import { ELSEWHERE, LANES, SEASON } from '@/data/logistics/giftSeason';
import { INBOUND_ELSEWHERE } from '@/data/logistics/parcelLanes';
import { own } from '@/lib/own';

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
  if (!['pending', 'open', 'full'].includes(lane.status)) return { state: 'closed', regular: false, waitlist: false, advice: false };
  const confirmed = isConfirmed(lane, now);
  const regular = lane.yearRound === true && confirmed;
  const waitlist = lane.waitlist === true && confirmed;
  // To answer a question needs no schedule: only a lane the site offers, and operations' word on it when there is one to read.
  const advice = lane.listed !== false && lane.unread !== true;
  if (ends === null) return { state: regular ? 'regular' : 'pending', regular, waitlist, advice };
  return { state: tetAt(lane, confirmed, now, ends), regular, waitlist, advice };
}

/** The states in which the Tết offer is over: anything later is the customer's own choice. */
export const TET_OVER = ['full', 'late'];

/**
 * What HMV takes an inquiry for on a lane in this state: 'tet'; 'regular', the ordinary service; 'waitlist', a name for a departure after
 * Tết, on a list HMV approved; 'advice', a question or a quotation on a lane whose schedule is not confirmed or whose Tết offer is over: a
 * person answers it, and no parcel is taken; or null, nothing.
 */
export function offerOf(state, { regular, waitlist, advice } = {}) {
  if (state === 'season') return 'tet';
  if (state !== 'closed' && regular) return 'regular';
  if (TET_OVER.includes(state) && waitlist) return 'waitlist';
  return state !== 'closed' && advice ? 'advice' : null;
}

/** An offer the customer did not come for, which was Tết: it needs their own word (rules.js). */
export const needsWord = (state, offer) => offer === 'waitlist' || (offer === 'regular' && state !== 'regular');

/**
 * What the site may say at `now` (milliseconds): `event`, the lanes the campaign names while it runs, up to Tết itself, whatever may still
 * arrive before it (null once it is over, or was ended); `season`, whether the site may still speak of a parcel before Tết: a listed lane takes inquiries for it, or may
 * yet be confirmed in time; `invites`, those lanes, each with the moment its own invitation ends by itself; `until`, the last of these (else
 * null); `lanes`, each lane's state: 'pending' (to be confirmed by
 * operations), 'season' (inquiries for Tết), 'full', 'late' (after its cut-off), 'regular' (outside the campaign) or 'closed'; `terms`, for
 * each lane its `cutoff` while it takes inquiries for Tết (else null), whether its ordinary service does (`regular`) and whether HMV takes
 * names for after Tết (`waitlist`) or a question (`advice`), whether the site names it (`listed`) and whether HMV can supply it (`supplied`); `taking`, whether HMV takes anything for any lane; `changesAt`, the next moment this answer changes by
 * itself, or null. `elsewhere`: 'check' while HMV looks into the route to any other country, else 'closed'.
 */
export function seasonAt(now, { season = SEASON, lanes = LANES, others = ELSEWHERE } = {}) {
  const last = instant(season.endsAt);
  // Operations may end the event by hand too, whatever each lane takes (`eventOff`: next/inquiry/laneBoard.js).
  const stopped = Object.values(lanes).some(lane => lane.eventOff === true);
  const ends = season.on === true && !stopped && now < last ? last : null;
  const confirmBy = Math.min(last, instant(season.confirmBy));
  const entries = Object.entries(lanes).map(([id, lane]) => {
    const { state, regular, waitlist, advice } = laneAt(lane, now, ends);
    const inviting = state === 'season' || (state === 'pending' && lane.unread !== true && now < confirmBy);
    const until = state === 'season' ? instant(lane.cutoff) : confirmBy;
    const terms = { cutoff: state === 'season' ? lane.cutoff : null, regular, waitlist, advice, listed: lane.listed !== false, supplied: lane.supplied !== false };
    return { id, state, until: ends !== null && lane.listed !== false && inviting ? until : null, terms };
  });
  const named = entries.filter(({ state, terms }) => state !== 'closed' && terms.advice);
  const cutoffs = list => list.filter(({ terms }) => terms.cutoff).map(({ terms }) => instant(terms.cutoff));
  const invites = Object.fromEntries(entries.filter(({ until }) => until !== null).map(({ id, until }) => [id, until]));
  const moments = Object.values(invites);
  // While operations' word cannot be read, it may be that they stopped one of these: none is taken, like the lanes.
  const elsewhere = others.on === true && !Object.values(lanes).some(lane => lane.othersOff === true || lane.unread === true) ? 'check' : 'closed';
  return {
    event: ends === null ? null : named.map(({ id }) => id),
    season: moments.length > 0,
    until: moments.length ? Math.max(...moments) : null,
    invites,
    taking: elsewhere === 'check' || entries.some(({ state, terms }) => offerOf(state, terms) !== null),
    elsewhere,
    lanes: Object.fromEntries(entries.map(({ id, state }) => [id, state])),
    terms: Object.fromEntries(entries.map(({ id, terms }) => [id, terms])),
    changesAt: ends === null ? null : Math.min(ends, ...moments, ...cutoffs(entries)),
  };
}

/**
 * Both directions at `now`, as `{ out, in }`: one campaign, which operations end for the two in the gift lanes' tab, and for each direction the
 * schedule of its own lanes. That a parcel belongs to the campaign never says that it arrives before Tết: only its lane does, once confirmed.
 */
export function bothWays(now, lanes, inbound) {
  const isEnded = Object.values(lanes).some(lane => lane.eventOff === true);
  return {
    out: seasonAt(now, { lanes }),
    in: seasonAt(now, { season: { ...SEASON, on: SEASON.on && !isEnded }, lanes: inbound, others: INBOUND_ELSEWHERE }),
  };
}

/**
 * What a request about country `id` is, by what `seasonAt` says now of the lanes of one direction, and never by the other's: 'lane', on one HMV can
 * supply, for advice or a quotation; 'check', to look into the route first, where nobody has confirmed that; null, nothing: the lane or everything
 * elsewhere is stopped. Never a booking, and no word on a schedule or a price: each is known, or not, apart (docs/inbound/PARCEL_JOURNEY.md, "Four questions of a lane").
 */
export function requestOf({ lanes, terms, elsewhere }, id) {
  const state = own(lanes, id);
  if (state === 'closed') return null;
  // `=== false`: the answer of a server from before these two words were said (GET /api/gift-lanes) speaks of lanes that were both.
  const lane = own(terms, id);
  if (!lane || lane.listed === false) return elsewhere === 'check' ? 'check' : null;
  if (!offerOf(state, lane)) return null;
  return lane.supplied === false ? 'check' : 'lane';
}

/**
 * Whether the campaign is on: until Tết, for any country HMV still takes a request for, in either direction where the site speaks of both (`inbound`).
 * @param {{ event: string[] | null, elsewhere: string, inbound?: any }} state @returns {boolean}
 */
export const isCampaign = ({ event, elsewhere, inbound }) => (Array.isArray(event) && (event.length > 0 || elsewhere === 'check')) || (inbound !== undefined && isCampaign(inbound));

/** The lanes HMV advises and quotes on, in their order. */
const offered = lanes => Object.keys(lanes).filter(id => lanes[id].listed !== false);

/** The destinations the page's own sentences name: those that still invite for Tết, or for the rest of the year those not closed; else all it offers. */
export function namedOf(state, lanes) {
  const all = offered(lanes);
  const standing = all.filter(id => (state.season ? id in state.invites : state.lanes[id] !== 'closed'));
  return standing.length ? standing : all;
}

/** A configured time as people read it, always on Vietnam's clock; `short`: without its year. */
export function vietnamTime(time, lang, short = false) {
  const vi = lang === 'vi';
  const parts = short ? { day: 'numeric', month: vi ? 'numeric' : 'short', hour: '2-digit', minute: '2-digit' } : { dateStyle: 'medium', timeStyle: 'short' };
  return new Intl.DateTimeFormat(vi ? 'vi-VN' : 'en-GB', { timeZone: 'Asia/Ho_Chi_Minh', ...parts }).format(new Date(time));
}
