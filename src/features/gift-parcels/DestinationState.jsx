import { OTHER } from '@/data/logistics/destinations';
import { laneWords } from '@/data/logistics/giftCampaign';
import { own } from '@/lib/own';
import { instant, requestOf, vietnamTime } from './season';

/** The schedule of the lane of country `id` for Tết, or that it is too late for it, in one sentence; '' where there is nothing to say (`state`: season.js seasonAt). */
function scheduleOf(state, id, lang, now = 0) {
  const c = laneWords(lang);
  const { cutoff } = own(state.terms, id) ?? {};
  const known = id === OTHER ? undefined : own(state.lanes, id);
  // In a page left open the last handover may have passed since it was told.
  const lane = known === 'season' && instant(cutoff) <= now ? 'late' : known;
  const schedule = lane === 'season' && cutoff ? c.season(vietnamTime(cutoff, lang)) : c[lane];
  // A schedule to be confirmed is said of HMV's own lanes only: elsewhere there may be none.
  return typeof schedule === 'string' && !(requestOf(state, id) === 'check' && lane === 'pending') ? schedule : '';
}

/** The same where the rest is said already. It has words while the campaign is on alone: outside it the site names no schedule. */
export const LaneSchedule = ({ state, id, lang }) => (state.event ? scheduleOf(state, id, lang) : '');

/**
 * What HMV does with a request for country `id` now, as a line that is read out when another is chosen: advice and a quotation on a lane it offers, a
 * look into the route anywhere else, nothing while it is stopped; then the schedule. `way`: the direction `state` is of.
 */
export function DestinationState({ state, id, lang, way = 'out', now = 0, className }) {
  const c = laneWords(lang);
  const kind = requestOf(state, id);
  const closed = way === 'in' ? c.closedIn : c.closed;
  return <p aria-live="polite" data-destination={id} data-request={kind ?? 'closed'} className={className}>{kind ? [c[kind], scheduleOf(state, id, lang, now)].filter(Boolean).join(' ') : closed}</p>;
}
