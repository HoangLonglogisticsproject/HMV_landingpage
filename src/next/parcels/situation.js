/* global process -- the server environment: the inbound lanes' tab */
import { isDestination } from '@/data/logistics/destinations';
import { SEASON } from '@/data/logistics/giftSeason';
import { INBOUND, INBOUND_ELSEWHERE } from '@/data/logistics/parcelLanes';
import { seasonAt } from '@/features/gift-parcels/season';
import { giftLanes, laneSource } from '../inquiry/laneBoard';
import { isTrial } from '../pageOpen';

// The two directions as they are now, each by its own word: from Vietnam, the gift lanes (data/logistics/giftSeason.js and operations' tab); to
// Vietnam, lanes of their own (data/logistics/parcelLanes.js), which operations stop in a tab of their own, INBOUND_LANES_TAB, once HMV makes it.
// Without the variable nothing is read, and the file decides alone.
const inboundLanes = laneSource({ ...process.env, GIFT_LANES_TAB: process.env.INBOUND_LANES_TAB }, { lanes: INBOUND });
/** No parcel to Vietnam is a parcel for Tết: the event is of the gifts that leave. */
const NO_EVENT = { ...SEASON, on: false };

const REVIEW = /^\d{4}-\d\d-\d\dT\d\d:\d\d$/;
const isText = value => typeof value === 'string';
const codesIn = value => (isText(value) ? value.toUpperCase().split(',').filter(isDestination) : []);
const shut = (lanes, codes) => ({ ...lanes, ...Object.fromEntries(codes.map(code => [code, { listed: false, ...lanes[code], status: 'closed' }])) });

/** What a review address may say, on a review copy alone: another time (`at`, Vietnam's), lanes stopped from Vietnam (`closed`) and to it (`closedIn`). */
export const REVIEW_NAMES = ['at', 'closed', 'closedIn'];

/**
 * @param {Record<string, unknown>} [query] the address's parameters, the API's or the page's; the public site ignores all three
 * @param {number} [maxAge] how old operations' word may be (laneBoard.js)
 * @returns {Promise<{ now: number, live: boolean, states: { out: object, in: object } }>} `states`: what the site may say of each direction (season.js seasonAt)
 */
export async function situationOf(query = {}, maxAge = undefined) {
  const [from, to] = await Promise.all([giftLanes(maxAge), inboundLanes(maxAge)]);
  const said = isTrial() ? query : {};
  const at = REVIEW.test(String(said.at)) ? Date.parse(`${said.at}:00+07:00`) : Number.NaN;
  const live = Number.isNaN(at);
  const now = live ? Date.now() : at;
  return {
    now, live,
    states: {
      out: seasonAt(now, { lanes: shut(from, codesIn(said.closed)) }),
      in: seasonAt(now, { season: NO_EVENT, lanes: shut(to, codesIn(said.closedIn)), others: INBOUND_ELSEWHERE }),
    },
  };
}
