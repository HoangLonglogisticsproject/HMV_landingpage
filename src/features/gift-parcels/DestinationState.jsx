import { OTHER } from '@/data/logistics/destinations';
import { laneWords } from '@/data/logistics/giftCampaign';
import { own } from '@/lib/own';
import { instant, requestOf, vietnamTime } from './season';

/**
 * What HMV does with a request to destination `id` now, in one or two sentences (`state`: season.js seasonAt): advice and a quotation on a lane
 * it offers, a look into the route anywhere else, nothing while it is stopped; then the schedule, or that it is too late for Tết.
 */
function destinationWords(state, id, lang, now) {
  const c = laneWords(lang);
  const kind = requestOf(state, id);
  if (!kind) return [c.closed];
  const { cutoff } = own(state.terms, id) ?? {};
  const known = id === OTHER ? undefined : own(state.lanes, id);
  // In a page left open the last handover may have passed since it was told.
  const lane = known === 'season' && instant(cutoff) <= now ? 'late' : known;
  const schedule = lane === 'season' && cutoff ? c.season(vietnamTime(cutoff, lang)) : c[lane];
  // A schedule to be confirmed is said of HMV's own lanes only: elsewhere there may be none.
  return [c[kind], typeof schedule === 'string' && !(kind === 'check' && lane === 'pending') && schedule].filter(Boolean);
}

/** The same as a line that is read out when another destination is chosen. */
export const DestinationState = ({ state, id, lang, now = 0, className }) => (
  <p aria-live="polite" data-destination={id} data-request={requestOf(state, id) ?? 'closed'} className={className}>{destinationWords(state, id, lang, now).join(' ')}</p>
);
