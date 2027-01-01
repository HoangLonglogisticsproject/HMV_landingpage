import { STATES } from '@/features/parcels/contract';
import { measure, sizeOf } from '@/features/gift-parcels/rules';
import { own } from '@/lib/own';
import { packagesOf } from './quote';
import { tariffAt } from './tariff';

// What follows HMV's own scale: the price by what the scale says, at the prices of the day the customer agreed to, and the customer's word where it
// has gone up. Operations will weigh real parcels in a system of their own, by this rule; here it answers the trial panel of a review copy alone
// (service.js amendResponse).

const SIZES = ['kg', 'l', 'w', 'h'];
const isText = value => typeof value === 'string';
/** What the scale and the tape said, from anywhere, with the later fees that came up; null when a figure of it is none. */
export function readWeighing(body) {
  const size = Object.fromEntries(SIZES.map(field => [field, isText(body?.[field]) ? body[field].trim() : '']));
  if (SIZES.some(field => Number.isNaN(measure(size[field])))) return null;
  return { ...size, fees: (Array.isArray(body.fees) ? body.fees : []).filter(isText) };
}

/** A box a person looks at before it has a price (quote.js), the scale's word for the customer's: a carrier charges for an oversized one long after it has left. */
const isOversize = ({ way, country }, size) => way === 'out' && country === 'US' && sizeOf('US', size) !== undefined;

/**
 * The registration once its parcel has been weighed, as what changes in it, or null where there is nothing to weigh it for. Less to pay is the customer's; up to `bears` more is HMV's;
 * anything above waits for a yes. A fee counts only if the customer was told of it before they agreed.
 */
export function weighed(record, { fees, ...size }, tariffs) {
  const { state, parcel, choice, price, total } = record;
  const tariff = state === STATES.registered ? tariffAt(tariffs, price.at) : null;
  const lane = tariff?.version === price.version && own(tariff.lanes, `${parcel.way}-${parcel.country}`);
  if (!lane) return null;
  const added = price.fees.filter(({ id }) => fees.includes(id));
  const now = packagesOf(lane, { ...parcel, ...size }, price.at).offered.find(({ id }) => id === choice.pkg);
  const said = { ...size, was: total, fees: added };
  // More than the package takes, or dearer there than a better one: a person at HMV offers another way.
  if (!now || isOversize(parcel, size)) return { state: STATES.awaiting, total: null, weighed: said };
  const asked = total - price.package + now.price + added.reduce((sum, fee) => sum + fee.price, 0);
  const isBorne = asked <= total + tariff.bears;
  return { state: isBorne ? STATES.confirmed : STATES.approval, total: isBorne ? Math.min(asked, total) : asked, weight: now.weight, weighed: said };
}

/** The customer's word on a price that has gone up, or null where none is asked for. */
export function answered({ state }, answer) {
  if (state !== STATES.approval || !['accept', 'decline'].includes(answer)) return null;
  return { state: answer === 'accept' ? STATES.confirmed : STATES.declined };
}
