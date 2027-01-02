import { postalCode, regionOfPostal } from '@/data/logistics/postal';
import { US_EXCLUDED, US_TO_CHECK, measure, sizeOf } from '@/features/gift-parcels/rules';
import { isRefusedKind } from '@/features/gift-parcels/request';
import { ROUTE } from '@/features/parcels/rules';
import { offerOf, requestOf } from '@/features/gift-parcels/season';
import { accented, plain } from '@/lib/nameSearch';
import { own } from '@/lib/own';
import { tariffAt } from './tariff';

// The answer to a parcel: `priced`, packages with their prices; `confirm`, a person at HMV prices it, and why; `stopped`, HMV does not take it, and
// why. Never a price it does not know: a missing one, or one whose time is over, is no price, and the parcel is asked about instead.

/**
 * Words of goods that an ordinary group of this form may hide: batteries, liquids, medicine, food, valuables. They stop nothing ("pin" is also a
 * brooch): a person looks at the parcel before it has a price. Colours and the like are left out ("áo vàng", "bộ ga gối").
 */
const DOUBTFUL = [
  'pin', 'sạc dự phòng', 'battery', 'batteries', 'lithium', 'power bank', 'điện thoại', 'đồng hồ', 'phone', 'laptop', 'watch',
  'nước hoa', 'tinh dầu', 'rượu', 'bia', 'nước mắm', 'sơn', 'gel', 'keo xịt', 'bình ga', 'bật lửa', 'perfume', 'wine', 'alcohol', 'aerosol', 'gas', 'lighter', 'nail polish',
  'thuốc', 'vitamin', 'collagen', 'thực phẩm chức năng', 'medicine', 'supplement', 'supplements', 'mỹ phẩm', 'son', 'kem dưỡng', 'cosmetic', 'cosmetics', 'lipstick',
  'sữa', 'yến', 'thịt', 'xúc xích', 'khô bò', 'trứng', 'mật ong', 'hạt giống', 'milk', 'cheese', 'meat', 'sausage', 'egg', 'eggs', 'honey', 'seed', 'seeds',
  'vàng miếng', 'trang sức', 'dây chuyền', 'tiền mặt', 'jewelry', 'jewellery', 'cash', 'dao', 'súng', 'knife', 'gun', 'fake', 'replica',
];
/** A word with its accents is only itself ("bìa" is a cover, not beer); one typed without any may be each of those it stands for. */
function isDoubtful({ name }) {
  const [exact, bare] = [accented, plain].map(read => ` ${read(name)} `);
  return DOUBTFUL.some(word => exact.includes(` ${word} `) || (exact === bare && bare.includes(` ${plain(word)} `)));
}

const round = number => Math.round(number * 100) / 100;
/**
 * What a parcel is charged for on one package: the greater of its weight and of its volume by that package's divisor, up to the next weight its
 * rates have; null beyond the last. Carriers differ in both, so the same box may be 2 kg to one and 2.5 kg to another.
 */
export function chargeable({ kg, l, w, h }, divisor, rows) {
  const actual = measure(kg);
  const volume = [l, w, h].map(measure).reduce((product, side) => product * side, 1) / divisor;
  // A hair above a row is the machine's arithmetic, not the parcel's.
  const [billed = null] = rows.find(([upTo]) => Math.max(actual, volume) <= upTo + 1e-9) ?? [];
  return { actual, volume: round(volume), billed, divisor };
}

/**
 * What HMV can say of the way: `open`, it supplies it and its schedule is confirmed; `quote`, it supplies it, without a confirmed schedule; `check`, nobody has
 * confirmed that it can; `closed`, it takes nothing.
 */
function laneOf({ country }, { state }) {
  const asked = requestOf(state, country);
  if (asked !== 'lane') return asked ?? 'closed';
  return ['tet', 'regular'].includes(offerOf(own(state.lanes, country), own(state.terms, country))) ? 'open' : 'quote';
}

/** Why HMV does not take the parcel, if it does not. The rules of the U.S. service are of parcels to the U.S. alone. */
function stopsOf(parcel, lane) {
  const { way, country, zip, address, purpose, items } = parcel;
  const toUS = way === 'out' && country === 'US';
  const isHeld = kind => items.some(item => item.kind === kind);
  return [
    lane === 'closed' && 'laneClosed',
    // Goods for sale are cargo: another declaration, another tax, another desk.
    purpose === 'sale' && 'commercial',
    isHeld('excluded') && 'excluded',
    way === 'out' && items.some(({ kind }) => isRefusedKind(kind, country)) && 'animalUS',
    address === 'box' && 'box',
    toUS && US_EXCLUDED.test(zip) && 'area',
    toUS && sizeOf('US', parcel) === 'refuse' && 'oversize',
  ].filter(Boolean);
}

const isMeasured = parcel => ['kg', 'l', 'w', 'h'].every(field => parcel[field]);
/** What a person has to look at before the parcel has a price, whatever the prices are. */
function doubtsOf(parcel, lane, tariff) {
  const { way, country, region, zip, address, purpose, items } = parcel;
  const toUS = way === 'out' && country === 'US';
  const isSized = isMeasured(parcel);
  const state = regionOfPostal(country, postalCode(country, zip));
  return [
    // First of all: where nobody has confirmed the way, there is no price and no schedule to speak of yet.
    lane === 'check' && ROUTE,
    // The example's lane is as if confirmed: nothing in a review copy is a booking.
    lane === 'quote' && !tariff?.sample && 'laneCheck',
    // Bought goods have an invoice, and no exemption of a gift.
    purpose === 'bought' && 'purpose',
    !isSized && 'size',
    toUS && isSized && ['check', 'extra'].includes(sizeOf('US', parcel)) && 'sizeCheck',
    address === 'unsure' && 'address',
    toUS && US_TO_CHECK.test(zip) && 'areaCheck',
    state !== '' && state !== region && 'region',
    items.some(isDoubtful) && 'words',
  ].filter(Boolean);
}

/** A version is checked before it is published (scripts/publish-parcel-tariff.mjs); nothing is ever shown as free because its price is missing. */
const isPrice = price => Number.isFinite(price) && price > 0;

/** Whether the parcel's postal code starts with one of `zips`. */
const isAt = ({ country, zip }, zips = []) => zips.some(first => (postalCode(country, zip) || zip).startsWith(first));
/** The part of the country the parcel goes to, or leaves from, as the lane's rates divide it: the first zone that names it. */
const zoneOf = (zones, parcel) =>
  zones.find(({ zips, regions = [], areas = [] }) => isAt(parcel, zips) || regions.includes(parcel.region) || areas.includes(parcel.vn))?.id ?? '*';
/** The rates of a package in a zone at `at`, those of a promotion while it runs, and when they end; no rows where it does not go. */
function ratesAt({ rates = {}, until, promo }, zone, at) {
  const isOn = promo !== undefined && Date.parse(promo.from) <= at && at < Date.parse(promo.until);
  const table = isOn ? promo.rates : rates;
  const ends = [until, isOn && promo.until].filter(Boolean).map(time => Date.parse(time));
  return { rows: own(table, zone) ?? table['*'] ?? [], ends: Math.min(...ends) };
}
/** Why a package does not take a parcel: what is in it, its size or its weight; '' when it does. */
function whyNot({ kinds, longest = Number.POSITIVE_INFINITY, sides = Number.POSITIVE_INFINITY }, parcel, weight) {
  const [l, w, h] = ['l', 'w', 'h'].map(side => measure(parcel[side]));
  if (parcel.items.some(({ kind }) => !kinds.includes(kind))) return 'kind';
  if (Math.max(l, w, h) > longest || l + w + h > sides) return 'size';
  return weight?.billed === null ? 'heavy' : '';
}
/**
 * Whether a package saves nobody anything: a better one, which stands after it, has all it includes for no more. Two carriers count a light, large box
 * for different weights, so the saving one may be the dearer.
 */
const isDearer = ({ price, includes }, betters) =>
  price !== null && betters.some(better => better.price !== null && better.price <= price && includes.every(id => better.includes.includes(id)));

/**
 * The packages of a lane, listed from the simplest to the best, for a parcel at `at`. `offered`: those that take it, each with its price, or null where HMV quotes it parcel by parcel; `left`:
 * those that do not, and why; `ends`: when the first of these prices does. One whose rates are over, or that does not go there, is not spoken of.
 */
export function packagesOf({ zones = [], packages }, parcel, at) {
  const zone = zoneOf(zones, parcel);
  const found = { offered: [], left: [], ends: Number.POSITIVE_INFINITY };
  for (const { id, days = null, includes = [], takes, divisor, suggested = false, onRequest = false, ...rates } of packages) {
    const { rows, ends } = ratesAt(rates, zone, at);
    if (at >= ends || (!onRequest && !rows.length)) continue;
    const weight = onRequest ? null : chargeable(parcel, divisor, rows);
    const why = whyNot(takes, parcel, weight);
    if (why) {
      found.left.push({ id, why });
      continue;
    }
    const price = onRequest ? null : rows.find(([upTo]) => upTo === weight.billed)[1];
    if (!onRequest && !isPrice(price)) continue;
    found.ends = Math.min(found.ends, ends);
    found.offered.push({ id, price, days, includes, suggested, limits: onRequest ? null : { kg: rows.at(-1)[0], longest: takes.longest ?? null }, weight });
  }
  const dearer = found.offered.filter((pack, i) => isDearer(pack, found.offered.slice(i + 1)));
  return { ...found, offered: found.offered.filter(pack => !dearer.includes(pack)), left: [...found.left, ...dearer.map(({ id }) => ({ id, why: 'dearer' }))] };
}
/** What HMV has to look at when no package with a price takes the parcel. */
const LOOKS_AT = { kind: 'kind', size: 'sizeCheck', heavy: 'heavy' };

/**
 * The services offered with the parcel, each once: one with several lines costs what its first line for this area of Vietnam says. `price` null: HMV prices it where
 * this parcel is collected, or does not know it yet.
 */
function addOnsOf(lane, { vn }, season) {
  const lines = (lane?.addOns ?? []).filter(addOn => !addOn.season || season);
  const priceOf = id => lines.find(line => line.id === id && (!line.areas || line.areas.includes(vn)))?.price;
  return [...new Set(lines.map(({ id }) => id))].map(id => ({ id, price: isPrice(priceOf(id)) ? priceOf(id) : null }));
}
/** Without a tariff for the way: what the customer may ask HMV to price with the rest. */
const WISHES = { out: [{ id: 'pickup' }, { id: 'packing' }, { id: 'giftWrap', season: true }], in: [{ id: 'pickup' }] };

/**
 * @param {ReturnType<typeof import('@/features/parcels/rules').readParcel>} parcel one without mistakes (rules.js parcelErrors)
 * @param {{ at: number, now?: number, tariffs: object[], state: object, season: boolean }} situation `at`: the moment whose prices are asked for; `state`: what operations
 *   say of this direction's lanes now (gift-parcels/season.js seasonAt); `season`: a parcel may still arrive before Tết
 */
export function quoteOf(parcel, { at, tariffs, state, season }) {
  const { way, country } = parcel;
  const known = laneOf(parcel, { state });
  const stops = stopsOf(parcel, known);
  const nothing = { packages: [], left: [], surcharges: [], addOns: [], fees: [] };
  if (stops.length) return { status: 'stopped', reasons: stops, ...nothing };

  const tariff = tariffAt(tariffs, at);
  const lane = tariff && own(tariff.lanes, `${way}-${country}`);
  const wishes = addOnsOf({ addOns: WISHES[way] }, parcel, season);
  const ask = reasons => ({ status: 'confirm', reasons: [...new Set(reasons)], ...nothing, addOns: wishes });
  const doubts = doubtsOf(parcel, known, lane && tariff);
  // That a way has no price yet is said of one HMV supplies: of any other there may never be one.
  if (!lane) return ask(known === 'check' ? doubts : ['noPrice', ...doubts]);

  const { offered, left, ends } = packagesOf(lane, parcel, at);
  const isOffered = offered.some(({ price }) => price !== null);
  // Every reason at once, so that the customer is asked once; of a parcel nobody has measured, only what is in it says anything.
  const looks = isOffered ? [] : left.map(({ why }) => LOOKS_AT[why]).filter(reason => reason === 'kind' || isMeasured(parcel));
  if (doubts.length || looks.length) return ask([...doubts, ...looks]);
  const surcharges = lane.surcharges.filter(({ zips }) => isAt(parcel, zips));
  if (!isOffered || !surcharges.every(({ price }) => isPrice(price))) {
    // The cause without its figures: a log is read by more people than a tariff.
    console.warn(`parcel quote: no price in force on ${way}-${country} (${tariff.version})`);
    return ask(['noPrice']);
  }
  const line = ({ id, price }) => ({ id, price });
  return {
    status: 'priced', reasons: [], version: tariff.version, sample: tariff.sample === true, at, until: Math.min(at + tariff.holds * 3_600_000, Date.parse(tariff.until), ends),
    packages: offered, left, surcharges: surcharges.map(line), addOns: addOnsOf(lane, parcel, season), fees: lane.fees.map(line),
  };
}
