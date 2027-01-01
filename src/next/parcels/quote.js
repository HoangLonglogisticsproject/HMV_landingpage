import { postalCode, regionOfPostal } from '@/data/logistics/postal';
import { US_EXCLUDED, US_TO_CHECK, measure, sizeOf } from '@/features/gift-parcels/rules';
import { isRefusedKind } from '@/features/gift-parcels/request';
import { offerOf, requestOf } from '@/features/gift-parcels/season';
import { accented, plain } from '@/lib/nameSearch';
import { own } from '@/lib/own';
import { tariffAt } from './tariff';

// The answer to a parcel: `priced`, packages with their prices; `confirm`, a person at HMV prices it, and why; `stopped`, HMV does not take it, and
// why. Never a price it does not know: one that is missing, below its floor or without its margin is no price, and the parcel is asked about instead.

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

/** What HMV does on the way: `open`, it takes parcels; `check`, a person confirms the lane first; `closed`, nothing. */
function laneOf({ country }, { state }) {
  const asked = requestOf(state, country);
  if (!asked) return 'closed';
  return asked === 'lane' && ['tet', 'regular'].includes(offerOf(own(state.lanes, country), own(state.terms, country))) ? 'open' : 'check';
}

/** Why HMV does not take the parcel, if it does not. The rules of the U.S. service are of parcels to the U.S. alone. */
function stopsOf(parcel, lane) {
  const { way, country, zip, address, items } = parcel;
  const toUS = way === 'out' && country === 'US';
  const isHeld = kind => items.some(item => item.kind === kind);
  return [
    lane === 'closed' && 'laneClosed',
    isHeld('excluded') && 'excluded',
    way === 'out' && items.some(({ kind }) => isRefusedKind(kind, country)) && 'animalUS',
    address === 'box' && 'box',
    toUS && US_EXCLUDED.test(zip) && 'area',
    toUS && sizeOf('US', parcel) === 'refuse' && 'oversize',
  ].filter(Boolean);
}

/** What a person has to look at before the parcel has a price, whatever the prices are. */
function doubtsOf(parcel, lane, tariff) {
  const { way, country, region, zip, address, items } = parcel;
  const toUS = way === 'out' && country === 'US';
  const isSized = ['kg', 'l', 'w', 'h'].every(field => parcel[field]);
  const state = regionOfPostal(country, postalCode(country, zip));
  return [
    // The example's lane is as if confirmed: nothing in a review copy is a booking.
    lane !== 'open' && !tariff?.sample && 'laneCheck',
    !isSized && 'size',
    toUS && isSized && ['check', 'extra'].includes(sizeOf('US', parcel)) && 'sizeCheck',
    address === 'unsure' && 'address',
    toUS && US_TO_CHECK.test(zip) && 'areaCheck',
    state !== '' && state !== region && 'region',
    items.some(isDoubtful) && 'words',
  ].filter(Boolean);
}

/** A price HMV may show: known, not below its floor, and above its cost by the margin asked. */
const isSound = ({ price, cost, floor = 0 }, margin = 0) => [price, cost, floor].every(Number.isFinite) && price > 0 && price >= floor && price - cost >= price * margin;

/** The packages that have a sound price for this parcel and place, with what the page may know of each; `isHeavy`: one goes there, but not with so much. */
function packagesOf({ packages, addOns, margin }, parcel) {
  const carried = ids => addOns.filter(({ id }) => ids.includes(id)).reduce((total, { cost }) => total + cost, 0);
  const found = { packages: [], isHeavy: false };
  for (const { id, days, includes, floor, divisor, rates, suggested = false } of packages) {
    const rows = own(rates, parcel.region) ?? rates['*'] ?? [];
    const weight = chargeable(parcel, divisor, rows);
    const [, price, cost] = rows.find(([upTo]) => upTo === weight.billed) ?? [];
    if (isSound({ price, cost: cost + carried(includes), floor }, margin)) found.packages.push({ id, price, days, includes, suggested, weight });
    else if (rows.length && weight.billed === null) found.isHeavy = true;
  }
  return found;
}
/** The services offered with the parcel; `price` null: HMV prices it where this parcel is collected, or does not know it yet. */
function addOnsOf(lane, { vn }, season) {
  return (lane?.addOns ?? []).filter(addOn => !addOn.season || season)
    .map(({ id, areas, ...line }) => ({ id, price: (!areas || areas.includes(vn)) && isSound(line) ? line.price : null }));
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
  const nothing = { packages: [], surcharges: [], addOns: [] };
  if (stops.length) return { status: 'stopped', reasons: stops, ...nothing };

  const tariff = tariffAt(tariffs, at);
  const lane = tariff && own(tariff.lanes, `${way}-${country}`);
  const wishes = addOnsOf({ addOns: WISHES[way] }, parcel, season);
  const ask = reasons => ({ status: 'confirm', reasons, ...nothing, addOns: wishes });
  const doubts = doubtsOf(parcel, known, lane && tariff);
  // A way without prices says so, and that is all there is to say of its lane.
  if (!lane) return ask(['noPrice', ...doubts.filter(reason => reason !== 'laneCheck')]);
  if (parcel.items.some(({ kind }) => !lane.kinds.includes(kind))) doubts.push('kind');
  if (doubts.length) return ask(doubts);

  const { packages, isHeavy } = packagesOf(lane, parcel);
  if (!packages.length && isHeavy) return ask(['heavy']);
  const surcharges = lane.surcharges.filter(({ zips }) => zips.some(zip => parcel.zip.startsWith(zip)));
  if (!packages.length || !surcharges.every(line => isSound(line))) {
    // The cause without its figures: a log is read by more people than a tariff.
    console.warn(`parcel quote: no sound price on ${way}-${country} (${tariff.version})`);
    return ask(['noPrice']);
  }
  const until = Math.min(at + tariff.holds * 3_600_000, Date.parse(tariff.until));
  return {
    status: 'priced', reasons: [], version: tariff.version, sample: tariff.sample === true, at, until, packages,
    surcharges: surcharges.map(({ id, price }) => ({ id, price })), addOns: addOnsOf(lane, parcel, season),
  };
}
