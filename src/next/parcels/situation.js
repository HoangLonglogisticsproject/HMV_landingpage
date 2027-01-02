import { isDestination } from '@/data/logistics/destinations';
import { bothWays } from '@/features/gift-parcels/season';
import { giftLanes, inboundLanes } from '../inquiry/laneBoard';
import { isTrial } from '../pageOpen';

// The two directions as they are now, each by its own lanes (data/logistics/giftSeason.js and parcelLanes.js, with operations' two tabs), in one
// campaign.

const REVIEW = /^\d{4}-\d\d-\d\dT\d\d:\d\d$/;
const isText = value => typeof value === 'string';
const codesIn = value => (isText(value) ? value.toUpperCase().split(',').filter(isDestination) : []);
const shut = (lanes, codes) => ({ ...lanes, ...Object.fromEntries(codes.map(code => [code, { listed: false, ...lanes[code], status: 'closed' }])) });

/** What a review address may say, on a review copy alone: another time (`at`, Vietnam's), lanes stopped from Vietnam (`closed`) and to it (`closedIn`). */
export const REVIEW_NAMES = ['at', 'closed', 'closedIn'];

/**
 * @param {Record<string, unknown>} [query] the address's parameters, the API's or the page's; the public site ignores all three
 * @param {number} [maxAge] how old operations' word may be (laneBoard.js)
 * @returns {Promise<{ now: number, live: boolean, states: { out: object, in: object } }>} `states`: what the site may say of each direction (season.js bothWays)
 */
export async function situationOf(query = {}, maxAge = undefined) {
  const [from, to] = await Promise.all([giftLanes(maxAge), inboundLanes(maxAge)]);
  const said = isTrial() ? query : {};
  const at = REVIEW.test(String(said.at)) ? Date.parse(`${said.at}:00+07:00`) : Number.NaN;
  const live = Number.isNaN(at);
  const now = live ? Date.now() : at;
  return { now, live, states: bothWays(now, shut(from, codesIn(said.closed)), shut(to, codesIn(said.closedIn))) };
}
