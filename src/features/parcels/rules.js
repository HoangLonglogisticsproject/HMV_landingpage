// What a parcel is in the two-way journey (/international-parcels): its direction, the country at the other end, the area at each end, what is in
// it and how it is packed. The shape only, the same for the page and the server. What HMV takes, and at what price, the server says
// (next/parcels/quote.js); the page only adds up what that answer holds.
import { OTHER, destinationsIn, isDestination } from '@/data/logistics/destinations';
import { hasLocalities, isLocality } from '@/data/logistics/localities';
import { hasPostalFormat, postalCode } from '@/data/logistics/postal';
import { measure } from '@/features/gift-parcels/rules';
import { requestOf } from '@/features/gift-parcels/season';

/** `out`: from Vietnam; `in`: to Vietnam. */
export const wayOf = value => (value === 'in' ? 'in' : 'out');
/** What a parcel can hold, each direction its own list. `animal`: meat, egg, dairy or bird's nest; `excluded`: what HMV takes nowhere. */
export const KINDS = {
  out: ['clothes', 'paper', 'personal', 'dry', 'animal', 'documents', 'other', 'excluded'],
  in: ['clothes', 'personal', 'cosmetics', 'supplements', 'dry', 'electronics', 'documents', 'other', 'excluded'],
};
/**
 * Why it is sent, which customs asks before anything else: a gift, nobody pays for it; the sender's or the recipient's own things; goods the recipient has
 * bought; goods for sale, or a company's. HMV never guesses it: no exemption, no tax and no clearance is ever promised from it.
 */
export const PURPOSES = ['gift', 'own', 'bought', 'sale'];
/** The address the parcel is delivered to. A PO box is an American habit: nobody has one in Vietnam. */
export const ADDRESSES = { out: ['home', 'business', 'box', 'unsure'], in: ['home', 'business', 'unsure'] };
export const MAX_ITEMS = 10;
export const LIMITS = { place: 80, city: 80, zip: 12, name: 120, qty: 3, size: 8 };
/** Where the last part of the way is priced by the postal code: it is asked for, and only useful elsewhere. */
const PRICED_BY_CODE = new Set(['US', 'CA', 'AU', 'GB']);

export const EMPTY_ITEM = { kind: '', name: '', qty: '1' };
export const EMPTY_PARCEL = { way: 'out', country: '', place: '', vn: '', region: '', city: '', zip: '', address: 'home', purpose: '', items: [EMPTY_ITEM], kg: '', l: '', w: '', h: '', unsized: false };
const TEXTS = ['country', 'place', 'vn', 'region', 'city', 'zip', 'address', 'purpose', 'kg', 'l', 'w', 'h'];
const SIDES = ['l', 'w', 'h'];

const text = value => (typeof value === 'string' ? value.trim() : '');
/** A parcel from anywhere (a request, this tab's storage): every field a trimmed text, nothing else kept. Whether it is right, `parcelErrors` says. */
export function readParcel(input) {
  const body = input && typeof input === 'object' ? input : {};
  const items = (Array.isArray(body.items) ? body.items : []).slice(0, MAX_ITEMS + 1).map(item => ({ kind: text(item?.kind), name: text(item?.name), qty: text(item?.qty) }));
  return { way: wayOf(body.way), ...Object.fromEntries(TEXTS.map(field => [field, text(body[field])])), unsized: body.unsized === true, items };
}

export const needsPostal = ({ way, country }) => way === 'out' && PRICED_BY_CODE.has(country);
/** A country whose places are written by hand: no list of them here, and not one city, as Singapore is. */
export const writesCity = country => country !== '' && country !== 'SG' && !hasLocalities(country);

const isBetween = (value, least, most) => value.length >= least && value.length <= most;
/** What is wrong with the other end of the way: the country, and the place in it. */
function endErrors({ way, country, place, region, city, zip }) {
  if (country !== OTHER && !isDestination(country)) return { country: 'country' };
  const errors = {};
  if (country === OTHER && !isBetween(place, 2, LIMITS.place)) errors.place = 'place';
  // Written by hand though it is in the list: it is chosen there, so that a lane that is stopped is stopped here too.
  else if (country === OTHER && destinationsIn(place).length) errors.place = 'placeListed';
  if (hasLocalities(country) && !isLocality(country, region)) errors.region = 'region';
  if (writesCity(country) && !isBetween(city, 2, LIMITS.city)) errors.city = 'city';
  if (!zip && needsPostal({ way, country })) errors.zip = 'zipMissing';
  else if (zip && (hasPostalFormat(country) ? !postalCode(country, zip) : zip.length > LIMITS.zip)) errors.zip = 'zip';
  return errors;
}
function itemErrors(items, way) {
  if (!items.length || items.length > MAX_ITEMS) return { items: 'items' };
  return Object.fromEntries(items.flatMap(({ kind, name, qty }, i) => [
    !KINDS[way].includes(kind) && [`i${i}-kind`, 'kind'],
    !isBetween(name, 2, LIMITS.name) && [`i${i}-name`, 'name'],
    !/^[1-9]\d{0,2}$/.test(qty) && [`i${i}-qty`, 'qty'],
  ].filter(Boolean)));
}
/** Nothing unknown passes for zero: a size or a weight is there, or the customer says that they do not know it yet. */
function sizeErrors(parcel) {
  const { kg, unsized } = parcel;
  const errors = {};
  if ((kg || !unsized) && Number.isNaN(measure(kg))) errors.kg = 'kg';
  const wrong = SIDES.find(side => Number.isNaN(measure(parcel[side])));
  if (wrong && (!unsized || SIDES.some(side => parcel[side]))) errors[wrong] = 'dims';
  return errors;
}

/** What has to be corrected, as `{ field: code }`. @param {typeof EMPTY_PARCEL} parcel @returns {Record<string, string>} */
export const parcelErrors = parcel => ({
  ...endErrors(parcel),
  ...(!isLocality('VN', parcel.vn) && { vn: 'vn' }),
  ...(!ADDRESSES[parcel.way].includes(parcel.address) && { address: 'address' }),
  ...itemErrors(parcel.items, parcel.way),
  ...(!PURPOSES.includes(parcel.purpose) && { purpose: 'purpose' }),
  ...sizeErrors(parcel),
});

/** The same parcel the other way round: both ends stay where they are, and a group of goods the other direction does not have is asked again. */
export const turned = (parcel, way) => ({
  ...parcel, way,
  address: ADDRESSES[way].includes(parcel.address) ? parcel.address : 'home',
  items: parcel.items.map(item => (KINDS[way].includes(item.kind) ? item : { ...item, kind: '' })),
});
/** Another country: the place and the code were the last one's. */
export const elsewhere = (parcel, country) => (country === parcel.country ? parcel : { ...parcel, country, place: '', region: '', city: '', zip: '' });

export const EMPTY_CHOICE = { pkg: '', addOns: [], speed: '' };
/** A choice from anywhere, like readParcel. */
export const readChoice = choice => ({ pkg: text(choice?.pkg), addOns: (Array.isArray(choice?.addOns) ? choice.addOns : []).filter(id => typeof id === 'string').slice(0, MAX_ITEMS), speed: text(choice?.speed) });
/** The reason a person looks at a parcel that is not about the parcel: nobody has confirmed that HMV can take anything that way. What is sent then asks about the route, not for a price. */
export const ROUTE = 'route';
export const asksRoute = ({ reasons }) => reasons.includes(ROUTE);
/**
 * What HMV can do on a way, before anything is known of the parcel: `priced`, this page has its prices; `quoted`, HMV supplies it and quotes each parcel; `check`, nobody
 * has confirmed that it can; `closed`, it takes nothing. `state`: what HMV says of the lanes of this direction (gift-parcels/season.js); `priced`: the ways with prices.
 */
export function answerOn({ way, country }, state, priced) {
  const asked = requestOf(state, country);
  if (asked !== 'lane') return asked ?? 'closed';
  return priced.includes(`${way}-${country}`) ? 'priced' : 'quoted';
}
/** What HMV can look for where it has no packages to show yet. */
export const SPEEDS = ['saving', 'fast'];
/** What still stands of the customer's choice under this answer: a package or a service it no longer offers is dropped, never replaced. */
export const standing = (quote, { pkg, addOns, speed }) => ({
  pkg: quote.packages.some(({ id }) => id === pkg) ? pkg : '',
  addOns: quote.addOns.map(({ id }) => id).filter(id => addOns.includes(id)),
  speed: quote.status === 'confirm' && SPEEDS.includes(speed) ? speed : '',
});

const sum = lines => lines.reduce((total, { price }) => total + price, 0);
/**
 * The order as it stands: `total` in đồng, or null until there is a package with a price; `extras`, the services added to it, without those the
 * package already has; `open`, the ones among them HMV has to price first; `asks`, whether HMV has to answer before the customer can go on: a lane, a
 * service or the chosen package itself has no price on the page.
 */
export function orderOf(quote, choice) {
  const { pkg, addOns } = standing(quote, choice);
  const chosen = quote.packages.find(({ id }) => id === pkg) ?? null;
  const extras = quote.addOns.filter(({ id }) => addOns.includes(id) && !chosen?.includes.includes(id));
  const open = extras.filter(({ price }) => price === null).map(({ id }) => id);
  const isQuoted = chosen?.price === null;
  const total = chosen && !isQuoted ? chosen.price + sum(quote.surcharges) + sum(extras.filter(({ price }) => price !== null)) : null;
  return { chosen, extras, open, total, asks: quote.status === 'confirm' || isQuoted || open.length > 0 };
}
