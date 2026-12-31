// The first check of a gift parcel: what must be corrected, what this service does not take, and what HMV has to look at.
// Never "accepted", never a price, a customs decision or a delivery date. Shared by the page and by the server contract
// (contract.js), so both give the same answer. The size limits only decide when to warn: they are not rules of a country or of every
// carrier, operations confirm them before the intake opens, and the page states no figure.
import { SEASON } from '@/data/logistics/giftSeason';
import { hasOwn } from '@/lib/own';
import { TET_OVER, needsWord, offerOf } from './season';

/** The countries whose postal codes and items this check knows; `CHECKED`: those the page offers it for, their conditions approved by HMV. */
export const ROUTES = ['US', 'CA', 'AU'];
export const CHECKED = ['US', 'CA'];
export const ROLES = ['sender', 'family'];
/** What the customer asks HMV for: advice, or a quotation. */
export const ASKS = ['advice', 'quote'];
export const ADDRESSES = ['street', 'box', 'unsure'];
/** `animal`: contains meat, egg, dairy or bird's nest. */
export const KINDS = ['clothes', 'paper', 'dry', 'animal', 'other', 'excluded'];
export const MAX_PARCELS = 5;
export const MAX_ITEMS = 10;
export const LIMITS = { origin: 80, item: 120 };
/** The day of a configured time, which is written in Vietnam's offset (season.js). */
const dayOf = time => (time ?? '').slice(0, 10);
const isBeforeTet = day => day < dayOf(SEASON.endsAt);

const POSTAL = {
  US: /^\d{5}(-\d{4})?$/,
  AU: /^\d{4}$/,
  CA: /^[ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTVWXYZ] ?\d[ABCEGHJ-NPRSTVWXYZ]\d$/,
};
/** Hawaii, Alaska: outside the service. 96799 is American Samoa, a territory. */
const US_EXCLUDED = /^(96[78](?!99)|968|99[5-9])/;
/** Military mail, Puerto Rico, the Virgin Islands, Guam, American Samoa, prefixes no state has: a person checks the delivery. */
const US_TO_CHECK = /^(00[0-46-9]|09\d|340|96[2-69]|96799)/;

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

/** Kilograms, the sides from the longest, length plus girth (longest + 2 × the two others) and the volume; NaN for what is not known yet. */
function sizes({ kg, l, w, h }) {
  const [side, second, third] = [l, w, h].map(measure).sort((a, b) => b - a);
  const round = number => Math.round(number * 1000) / 1000;
  return { kg: measure(kg), side, second, girth: round(side + 2 * (second + third)), volume: round(side * second * third) };
}
/**
 * What each service says of a parcel this size, the strictest first: `refuse`; `check`, a person decides; `extra`, taken with a
 * surcharge. A comparison with an unknown size (NaN) is false. Canada refuses above both of its limits; above one of them only, or
 * longer than usual, a person decides. Australia's limit counts the volume too; above it another service may still take the parcel.
 */
const SIZE_RULES = {
  US: {
    refuse: p => p.kg > 39 || p.side > 230 || p.girth > 310,
    check: () => false,
    extra: p => p.kg > 22 || p.side > 119 || p.second > 70 || p.girth > 260,
  },
  AU: {
    refuse: () => false,
    check: p => p.kg > 21.5 || p.side > 100 || p.volume / 4000 > 21.5,
    extra: () => false,
  },
  CA: {
    refuse: p => p.kg > 68 && p.girth > 410,
    check: p => p.kg > 68 || p.girth > 410 || p.side > 270,
    extra: p => p.kg > 22 || p.side >= 120 || p.girth >= 330,
  },
};
const sizeOf = (route, parcel) => ['refuse', 'check', 'extra'].find(level => SIZE_RULES[route][level](sizes(parcel)));

function checkParcels(form, errors) {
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
}

function checkDays(form, today, errors) {
  if (!blank(form.ready) && (!isDay(form.ready) || form.ready < today)) errors.ready = 'ready';
  const earliest = !blank(form.ready) && !errors.ready ? form.ready : today;
  if (!blank(form.need) && (!isDay(form.need) || form.need < earliest)) errors.need = 'need';
}

/** The form's own mistakes, by field id, in the order of the form. */
function mistakes(form, today) {
  const errors = {};
  if (!ROUTES.includes(form.route)) errors.route = 'route';
  if (!ROLES.includes(form.role)) errors.role = 'role';
  if (!errors.route && !postalCode(form.route, form.zip)) errors.zip = 'zip';
  if (!ADDRESSES.includes(form.address)) errors.address = 'address';
  checkParcels(form, errors);
  checkDays(form, today, errors);
  return errors;
}

/** Why the service does not take an item of this kind on this route, or nothing. */
function refusedItem(kind, route) {
  if (kind === 'excluded') return 'excluded';
  return kind === 'animal' && route === 'US' ? 'animalUS' : undefined;
}

/** What this service does not take: `{ code, at? }`, `at` being the item's or parcel's field id. Each parcel, each item. */
function refusals(form, lane) {
  const stops = [];
  if (lane === 'closed') stops.push({ code: 'laneClosed' });
  if (form.address === 'box') stops.push({ code: 'box' });
  if (form.route === 'US' && US_EXCLUDED.test(form.zip.trim())) stops.push({ code: 'area' });
  for (const [p, parcel] of form.parcels.entries()) {
    for (const [i, { kind }] of parcel.items.entries()) {
      const code = refusedItem(kind, form.route);
      if (code) stops.push({ code, at: `p${p}-i${i}` });
    }
    if (sizeOf(form.route, parcel) === 'refuse') stops.push({ code: 'oversize', at: `p${p}` });
  }
  return stops;
}

/** What the days of the parcel mean on its lane; `cutoff`: the last handover for Tết, on a lane that still takes inquiries for it. */
function dayNotes(form, { lane, cutoff }, today) {
  return [
    lane === 'season' && !blank(form.ready) && form.ready === dayOf(cutoff) && 'cutoffDay',
    lane === 'season' && !blank(form.need) && isBeforeTet(form.need) && 'beforeTet',
    !blank(form.need) && form.need === (form.ready || today) && 'sameDay',
    (blank(form.ready) || blank(form.need)) && 'dates',
  ];
}

/** What HMV has to look at, or the customer still has to bring. */
function reviewNotes(form, terms, today) {
  const kinds = new Set(form.parcels.flatMap(parcel => parcel.items.map(item => item.kind)));
  const levels = new Set(form.parcels.map(parcel => sizeOf(form.route, parcel)));
  return [
    (kinds.has('dry') || kinds.has('animal')) && 'label',
    kinds.has('other') && 'other',
    form.address === 'unsure' && 'address',
    form.route === 'US' && US_TO_CHECK.test(form.zip.trim()) && 'areaCheck',
    form.parcels.some(parcel => blank(parcel.kg) || blank(parcel.l)) && 'size',
    levels.has('check') && (form.route === 'AU' ? 'carrierAU' : 'sizeCheck'),
    levels.has('extra') && 'surcharge',
    ...dayNotes(form, terms, today),
  ].filter(Boolean);
}

/**
 * What is left to a parcel HMV does not take as the customer meant it, the best first: `earlier`, a handover day before the last one for
 * Tết; `regular`, `waitlist` or `advice`, another offer; without one only a text to keep, until a schedule is confirmed (`pending`, `later`).
 */
function optionsOf({ state, lane, offer }) {
  if (offer && offer !== 'advice' && !needsWord(lane, offer)) return [];
  const missed = state === 'season' && lane === 'late';
  return [...(missed ? ['earlier'] : []), offer ?? (TET_OVER.includes(lane) ? 'later' : 'pending')];
}

/**
 * @param {object} form what the form holds: strings throughout, `parcels: [{ items: [{ kind, name }], kg, l, w, h }]`
 * @param {{ today: string, lanes: Record<string, string>, terms?: Record<string, { cutoff: string | null, regular?: boolean, waitlist?: boolean }> }} at the
 *   day in Vietnam, each lane's state and what goes with it (season.js)
 * @returns {{ status: 'FIX', errors: Record<string, string> } | { status: 'OUT_OF_SCOPE', post: string, stops: { code: string, at?: string }[] } | { status: 'REVIEW_REQUIRED', post: string, lane: string, offer: string | null, cutoff: string | null, options: string[], notes: string[] }}
 *   `lane`: the lane's state for this parcel: one handed over after the last day for Tết is `late`, whatever the lane still takes for
 *   others. `offer`: what HMV takes a request for (season.js offerOf), or null. `options`: what is left when that is not what they came for.
 */
export function reviewParcel(form, { today, lanes, terms = {} }) {
  const errors = mistakes(form ?? {}, today);
  if (Object.keys(errors).length) return { status: 'FIX', errors };
  const post = postalCode(form.route, form.zip);
  // A lane nobody configured is not served.
  const state = hasOwn(lanes, form.route) ? lanes[form.route] : 'closed';
  const { cutoff = null, ...also } = terms[form.route] ?? {};
  const stops = refusals(form, state);
  if (stops.length) return { status: 'OUT_OF_SCOPE', post, stops };
  const lane = state === 'season' && cutoff && form.ready > dayOf(cutoff) ? 'late' : state;
  const offer = offerOf(lane, also);
  return { status: 'REVIEW_REQUIRED', post, lane, offer, cutoff, options: optionsOf({ state, lane, offer }), notes: reviewNotes(form, { lane, cutoff }, today) };
}

/**
 * What a request for advice also needs: where in Vietnam the parcel leaves from, the name of every item and, for anything else than the
 * Tết the customer came for, their own word that it suits them (`form.after`); on a list for after Tết, no delivery day before it. Neither
 * is assumed.
 * @param {object} form
 * @param {{ lane: string, offer: string | null }} answer the review it is based on
 */
export function requestErrors(form, { lane, offer }) {
  const errors = {};
  const text = value => (typeof value === 'string' ? value.trim() : '');
  for (const [p, parcel] of form.parcels.entries()) {
    for (const [i, item] of parcel.items.entries()) {
      if (text(item.name).length < 2 || text(item.name).length > LIMITS.item) errors[`p${p}-i${i}-name`] = 'name';
    }
  }
  if (text(form.origin).length < 2 || text(form.origin).length > LIMITS.origin) errors.origin = 'origin';
  if (offer === 'waitlist' && !blank(form.need) && isBeforeTet(form.need)) errors.need = 'needAfterTet';
  if (needsWord(lane, offer) && form.after !== true) errors.after = offer;
  return errors;
}
