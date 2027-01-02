// Parcels to Vietnam from the nine countries HMV puts first: what operations say of each lane. The parcels from Vietnam have their own
// (giftSeason.js LANES): the two directions open and close apart, and neither is ever read from the other. The words of a lane are explained there.
// `supplied: false`: HMV takes the request and looks into the route first, because nobody has confirmed a partner that collects there and clears the
// parcel into Vietnam. The day a country has one, its own line says `supplied: true`, and the site quotes on it at once.
// To stop a lane without a deployment: a tab of its own in the logistics sheet, with the same four columns as the gift lanes' (INBOUND_LANES_TAB;
// next/inquiry/laneBoard.js). Never a row such as "US → VN" in the present tab: its reader takes a country it finds there as the outbound lane's.
import { FEATURED } from './destinations';

export const INBOUND = Object.fromEntries(FEATURED.map(id => [id, { listed: true, supplied: false, status: 'pending', cutoff: null, yearRound: false, waitlist: false, updatedBy: '', updatedAt: '' }]));
/** Any other country: HMV looks into the route first. `on: false` ends that alone. */
export const INBOUND_ELSEWHERE = { on: true };
