// The short request of an individual, the second shape POST /api/gift-parcel takes (`form: 'request'`; the first is contract.js's, a parcel
// checked item by item): where the gift goes, what it is, and how to answer. It asks a person at HMV for advice, a quotation or a look into
// the route: never a parcel taken, a schedule or a price. To any country; the server decides what each is when the request arrives.
import { consentRecord } from '@/features/inquiries/messaging';
import { consentVersionOf } from '@/features/inquiries/consentText';
import { KEY, errorList, sourceContext } from '@/features/trade-desk/validation';
import { OTHER, destinationName, destinationsIn, isDestination } from '@/data/logistics/destinations';
import { SEASON } from '@/data/logistics/giftSeason';
import { own } from '@/lib/own';
import { ASK_NAMES, ENTRIES, GIFT_SERVICE, KIND_NAMES, LANE_CODES, ROLE_CODES, checkPerson } from './contract';
import { ASKS, ROLES, measure } from './rules';
import { requestOf, seasonAt } from './season';

export const SHORT = 'request';
/** What a gift can be here; medicine, dangerous goods and the like are no choice of the form, and are said to be outside the service. */
export const GIFT_KINDS = ['clothes', 'paper', 'dry', 'animal', 'personal', 'documents', 'other'];
export const REQUEST_LIMITS = { place: 80, items: 300, origin: 80, zip: 12, kg: 8 };

/** HMV's U.S. service takes nothing with meat, egg, dairy or bird's nest (rules.js). A condition of that lane, never of another country. */
export const isRefusedKind = (kind, to) => kind === 'animal' && to === 'US';

/** Where the gift goes, and what HMV takes there now (season.js requestOf). */
function checkDestination(to, place, site, check) {
  const kind = to && requestOf(site, to);
  if (!to) check.fail('to');
  else if (!kind) check.fail('laneNotOpen');
  if (to === OTHER) {
    if (place.length < 2) check.fail('place');
    if (destinationsIn(place).length) check.fail('placeListed');
  }
  return kind;
}
/** The groups chosen, of those the form has: at least one, and none the destination does not take. */
function checkKinds(chosen, to, check) {
  const kinds = GIFT_KINDS.filter(id => Array.isArray(chosen) && chosen.includes(id));
  if (!kinds.length) check.fail('kinds');
  if (kinds.some(id => isRefusedKind(id, to))) check.fail('outOfScope');
  return kinds;
}
/** What is asked of HMV: of a route it has not confirmed, only whether it can be served. */
function askOf(kind, ask) {
  if (kind === 'check') return 'route';
  return ASKS.includes(ask) ? ask : 'advice';
}

/**
 * What is wrong with a request, as codes: `to`, `place`, `placeListed` (a country of the list, written by hand: it is chosen there, so that a
 * lane that is stopped is stopped here too), `role`, `kinds`, `outOfScope`, `kg`, `laneNotOpen`; contact and consents as everywhere.
 * @param {any} input the request body
 * @param {number} now the server's clock
 * @param {object} [config] season.js seasonAt
 */
export function validateRequest(input, now, config) {
  const body = input && typeof input === 'object' ? input : {};
  const check = errorList();
  if (body.service !== GIFT_SERVICE.id) check.fail('service');
  const typed = Object.fromEntries(Object.entries(REQUEST_LIMITS).map(([field, limit]) => [field, check.typed(field, body[field], limit)]));
  const to = body.to === OTHER || isDestination(body.to) ? body.to : '';
  const site = seasonAt(now, config);
  const kind = checkDestination(to, typed.place, site, check);
  if (!ROLES.includes(body.role)) check.fail('role');
  const kinds = checkKinds(body.kinds, to, check);
  if (typed.kg && Number.isNaN(measure(typed.kg))) check.fail('kg');
  const contact = checkPerson(body, check);
  const idempotencyKey = typeof body.idempotencyKey === 'string' ? body.idempotencyKey : '';
  if (!KEY.test(idempotencyKey)) check.fail('idempotencyKey');
  if (check.errors.length) return { ok: false, errors: [...new Set(check.errors)] };
  return {
    ok: true,
    spam: typeof body.website === 'string' && body.website.trim() !== '',
    value: {
      form: SHORT, idempotencyKey, locale: body.locale === 'vi' ? 'vi' : 'en', service: GIFT_SERVICE.id,
      ...typed, place: to === OTHER ? typed.place : '', to, role: body.role, kinds,
      ask: askOf(kind, body.ask),
      lane: own(site.lanes, to) ?? '', campaign: site.event ? SEASON.code : 'REGULAR',
      contact, consentVersion: consentVersionOf(body), context: sourceContext(body.context), entry: own(ENTRIES, body.from) ?? 'gift_page',
    },
  };
}

const NAMES = { ...ASK_NAMES, route: 'Route check' };
/** Why no request here is a booking: what HMV had confirmed of the lane when it came in. */
const STATE_CODES = { ...LANE_CODES, season: 'OPEN_FOR_TET', regular: 'ORDINARY_SERVICE' };

/** The record a delivery adapter receives, in the shape of contract.js giftRecord. */
export function requestRecord(value, { reference, createdAt, recordType = 'PRODUCTION' }) {
  const country = value.to === OTHER ? `${value.place} (written by the customer)` : destinationName(value.to, 'en');
  const state = value.ask === 'route' ? ['ROUTE_NOT_CONFIRMED', value.lane === 'full' && LANE_CODES.full] : [STATE_CODES[value.lane]];
  const requirements = [
    { key: 'cargo', label: 'Cargo description', value: [value.kinds.map(id => KIND_NAMES[id]).join(', '), value.items].filter(Boolean).join(': ') },
    { key: 'role', label: 'Requester', value: ROLE_CODES[value.role] },
    { key: 'ask', label: 'Asks for', value: NAMES[value.ask] },
  ];
  return {
    reference, createdAt, recordType,
    locale: value.locale,
    kind: 'logistics',
    product: { ...GIFT_SERVICE },
    service: { ...GIFT_SERVICE, name: `${GIFT_SERVICE.name} · ${value.campaign}`, request: value.ask },
    origin: [value.origin, 'Vietnam'].filter(Boolean).join(', '),
    destination: [country, value.zip].filter(Boolean).join(', '),
    volume: value.kg && `${value.kg} kg`,
    application: '',
    transport: '',
    requirements,
    notes: [value.campaign, NAMES[value.ask].toUpperCase(), ...state, ROLE_CODES[value.role], `VN → ${value.to}`, 'REVIEW_REQUIRED'].filter(Boolean).join(' · '),
    contact: value.contact,
    facts: { destination: value.to, role: ROLE_CODES[value.role], campaign: value.campaign },
    source: { ...value.context, cta: value.entry },
    consent: consentRecord(value.contact, createdAt, { version: value.consentVersion, locale: value.locale, service: GIFT_SERVICE.id }),
  };
}
