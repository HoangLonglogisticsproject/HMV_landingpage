// The first check of a gift parcel: what must be corrected, what this service does not take, and what HMV has to look at.
// Never "accepted", never a price, a customs decision or a delivery date. Shared by the page and by the proposed server contract
// (contract.js), so both give the same answer. The limits and excluded areas come from the campaign's brief and are NOT yet
// confirmed by HMV's operations.
import { hasOwn } from '@/lib/own';

export const ROUTES = ['US', 'AU', 'CA'];
export const ROLES = ['sender', 'family'];
export const ADDRESSES = ['street', 'box', 'unsure'];
/** `animal`: contains meat, egg, dairy or bird's nest. */
export const KINDS = ['clothes', 'paper', 'dry', 'animal', 'other', 'excluded'];
export const MAX_PARCELS = 5;
export const MAX_ITEMS = 10;
export const LIMITS = { origin: 80, item: 120 };
/** The last day a gift can arrive before Tết (Lunar New Year is 6 February 2027). */
const LAST_DAY_BEFORE_TET = '2027-02-05';

const POSTAL = {
  US: /^\d{5}(-\d{4})?$/,
  AU: /^\d{4}$/,
  CA: /^[ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTVWXYZ] ?\d[ABCEGHJ-NPRSTVWXYZ]\d$/,
};
/** Hawaii, Alaska: outside the service. */
const US_EXCLUDED = /^(96[78]|99[5-9])/;
/** Military mail, Puerto Rico, the Virgin Islands, Guam: a person checks whether the carrier delivers there. */
const US_TO_CHECK = /^(00[6-9]|09\d|340|96[2-69])/;
/** The US carrier's limits in the brief: kilograms, the longest side, and length plus girth in centimetres. */
const US_SIZE = { kg: 39, side: 230, girth: 310 };

/** A postal code as the country writes it, or '' when it is not one. A string always: Boston is 02108, Darwin 0800. */
export function postalCode(route, value) {
  if (!ROUTES.includes(route) || typeof value !== 'string') return '';
  const code = value.trim().toUpperCase();
  if (!POSTAL[route].test(code) || /^0+(-0+)?$/.test(code)) return '';
  return route === 'CA' ? `${code.slice(0, 3)} ${code.slice(-3)}` : code;
}

/** A positive measurement written with a comma or a point ("2,5"), at most three decimals; NaN otherwise. */
export function measure(value) {
  const number = typeof value === 'string' && /^\d{1,4}([.,]\d{1,3})?$/.test(value.trim()) ? Number(value.trim().replace(',', '.')) : Number.NaN;
  return number > 0 ? number : Number.NaN;
}

const isDay = day => typeof day === 'string' && /^20\d\d-\d\d-\d\d$/.test(day) && Number.isFinite(Date.parse(day)) && new Date(day).toISOString().slice(0, 10) === day;
const blank = value => value === undefined || value === null || value === '';

function checkSize(parcel, id, errors) {
  if (!blank(parcel.kg) && Number.isNaN(measure(parcel.kg))) errors[`${id}-kg`] = 'kg';
  const sides = ['l', 'w', 'h'].filter(side => Number.isNaN(measure(parcel[side])));
  if (sides.length && !['l', 'w', 'h'].every(side => blank(parcel[side]))) errors[`${id}-${sides[0]}`] = 'dims';
}

function isOversize({ kg, l, w, h }) {
  if (!blank(kg) && measure(kg) > US_SIZE.kg) return true;
  if (blank(l)) return false;
  const [longest, ...others] = [l, w, h].map(measure).sort((a, b) => b - a);
  return longest > US_SIZE.side || longest + 2 * (others[0] + others[1]) > US_SIZE.girth;
}

/** The form's own mistakes, by field id, in the order of the form. */
function mistakes(form, today) {
  const errors = {};
  if (!ROUTES.includes(form.route)) errors.route = 'route';
  if (!ROLES.includes(form.role)) errors.role = 'role';
  if (!errors.route && !postalCode(form.route, form.zip)) errors.zip = 'zip';
  if (!ADDRESSES.includes(form.address)) errors.address = 'address';
  const parcels = Array.isArray(form.parcels) ? form.parcels : [];
  if (!parcels.length || parcels.length > MAX_PARCELS) errors.parcels = 'parcels';
  for (const [p, parcel] of parcels.slice(0, MAX_PARCELS).entries()) {
    const items = Array.isArray(parcel?.items) ? parcel.items : [];
    if (!items.length || items.length > MAX_ITEMS) errors[`p${p}-i0-kind`] = 'items';
    for (const [i, item] of items.slice(0, MAX_ITEMS).entries()) {
      if (!KINDS.includes(item?.kind)) errors[`p${p}-i${i}-kind`] = 'kind';
    }
    checkSize(parcel ?? {}, `p${p}`, errors);
  }
  if (!blank(form.ready) && (!isDay(form.ready) || form.ready < today)) errors.ready = 'ready';
  const earliest = !blank(form.ready) && !errors.ready ? form.ready : today;
  if (!blank(form.need) && (!isDay(form.need) || form.need < earliest)) errors.need = 'need';
  return errors;
}

/** What this service does not take: `{ code, at? }`, `at` being the item's or parcel's field id. Each parcel, each item. */
function refusals(form, lane) {
  const stops = [];
  if (lane === 'closed') stops.push({ code: 'laneClosed' });
  if (form.address === 'box') stops.push({ code: 'box' });
  if (form.route === 'US' && US_EXCLUDED.test(form.zip.trim())) stops.push({ code: 'area' });
  for (const [p, parcel] of form.parcels.entries()) {
    for (const [i, { kind }] of parcel.items.entries()) {
      if (kind === 'excluded') stops.push({ code: 'excluded', at: `p${p}-i${i}` });
      if (kind === 'animal' && form.route === 'US') stops.push({ code: 'animalUS', at: `p${p}-i${i}` });
    }
    if (form.route === 'US' && isOversize(parcel)) stops.push({ code: 'oversize', at: `p${p}` });
  }
  return stops;
}

/** What HMV has to look at, or the customer still has to bring. */
function reviewNotes(form, lane, today) {
  const kinds = new Set(form.parcels.flatMap(parcel => parcel.items.map(item => item.kind)));
  const beforeTet = !blank(form.need) && form.need <= LAST_DAY_BEFORE_TET;
  return [
    (kinds.has('dry') || kinds.has('animal')) && 'label',
    kinds.has('other') && 'other',
    form.address === 'unsure' && 'address',
    form.route === 'US' && US_TO_CHECK.test(form.zip.trim()) && 'areaCheck',
    form.parcels.some(parcel => blank(parcel.kg) || blank(parcel.l)) && 'size',
    lane === 'season' && beforeTet && 'beforeTet',
    lane === 'next' && 'nextDeparture',
    !blank(form.need) && form.need === (form.ready || today) && 'sameDay',
    (blank(form.ready) || blank(form.need)) && 'dates',
  ].filter(Boolean);
}

/**
 * @param {object} form what the form holds: strings throughout, `parcels: [{ items: [{ kind, name }], kg, l, w, h }]`
 * @param {{ today: string, lanes: Record<string, string> }} at the day in Vietnam and each lane's state (season.js)
 * @returns {{ status: 'FIX', errors: Record<string, string> } | { status: 'OUT_OF_SCOPE', post: string, stops: { code: string, at?: string }[] } | { status: 'REVIEW_REQUIRED', post: string, notes: string[] }}
 */
export function reviewParcel(form, { today, lanes }) {
  const errors = mistakes(form ?? {}, today);
  if (Object.keys(errors).length) return { status: 'FIX', errors };
  const post = postalCode(form.route, form.zip);
  // A lane nobody configured is not served.
  const lane = hasOwn(lanes, form.route) ? lanes[form.route] : 'closed';
  const stops = refusals(form, lane);
  if (stops.length) return { status: 'OUT_OF_SCOPE', post, stops };
  return { status: 'REVIEW_REQUIRED', post, notes: reviewNotes(form, lane, today) };
}

/** What a request for advice also needs: where in Vietnam the parcel leaves from, and the name of every item. */
export function requestErrors(form) {
  const errors = {};
  const text = value => (typeof value === 'string' ? value.trim() : '');
  for (const [p, parcel] of form.parcels.entries()) {
    for (const [i, item] of parcel.items.entries()) {
      if (text(item.name).length < 2 || text(item.name).length > LIMITS.item) errors[`p${p}-i${i}-name`] = 'name';
    }
  }
  if (text(form.origin).length < 2 || text(form.origin).length > LIMITS.origin) errors.origin = 'origin';
  return errors;
}
