// Validation of a shipment inquiry: the Vietnam–Cambodia consolidation route assessment (POST /api/route-assessment) and the
// general logistics inquiry (POST /api/logistics-inquiry), one rule set bound to each service's own controlled id. Authoritative
// on the server, shared with the form (RouteAssessmentForm) for early feedback. The contact, consent, visit
// context and idempotency key follow the Trade Desk's rules (features/trade-desk/validation.js); the shipment fields are
// the shipper's own text, trimmed, each with one length limit (the field's maxLength): over it is an error, never a
// shortened value. Unknown keys are dropped.
import { MARKETS, NEEDS } from '@/data/logistics/freight';
import { consentVersionOf } from '@/features/inquiries/consentText';
import { KEY, LIMITS as CONTACT_LIMITS, checkContact, errorList, sourceContext } from '@/features/trade-desk/validation';
import { hasOwn } from '@/lib/own';

/** The service a route assessment is for: its id in the request, its name for the commercial team (record, sheet). */
export const SERVICE = { id: 'vietnam-cambodia-consolidation', name: 'Vietnam–Cambodia Consolidation' };
/**
 * A general logistics inquiry: a classification of the inquiry, not a promise that HMV carries any cargo. The server owns
 * the name: a request carries the id only, and each endpoint refuses the other service's id.
 */
export const GENERAL_LOGISTICS = { id: 'general-logistics-inquiry', name: 'General Logistics Inquiry' };

/** Character limits of the form's fields. */
export const LIMITS = { origin: 120, destination: 120, cargo: 500, volume: 120, frequency: 120, notes: 2000, ...CONTACT_LIMITS };
/** The shipment fields, in form order; the first four are required. */
export const SHIPMENT = ['origin', 'destination', 'cargo', 'volume', 'frequency', 'notes'];
const REQUIRED = new Set(['origin', 'destination', 'cargo', 'volume']);
/** What a general inquiry also chooses: optional, since a page opened before the form asked sends neither. */
const QUOTE_CHOICES = Object.entries({ need: NEEDS, market: MARKETS });
// The call to action's analytics slug (`en_route_assessment`); anything else is dropped.
const SOURCE = /^[a-z0-9_]{1,40}$/;

/**
 * The validation of the inquiries of one service: the request must name that service's id, and the value it yields does. `choices`: the
 * fields answered with an id of a list; one the list does not have is that field's error.
 * @param {{ id: string }} service
 * @param {[string, object][]} [choices]
 * @returns {(input: any) => { ok: true, value: object, spam: boolean } | { ok: false, errors: string[] }} takes the request body
 */
const shipmentValidator = (service, choices = []) => function validate(input) {
  const body = input && typeof input === 'object' ? input : {};
  const check = errorList();
  // The checks run in form order, which is the order of the errors: service, shipment, contact, then the key.
  if (body.service !== service.id) check.fail('service');
  const shipment = {};
  for (const field of SHIPMENT) {
    shipment[field] = check.typed(field, body[field], LIMITS[field]);
    if (REQUIRED.has(field) && !shipment[field]) check.fail(field);
  }
  for (const [field, list] of choices) {
    if (body[field] == null || body[field] === '') continue;
    if (hasOwn(list, body[field])) shipment[field] = body[field];
    else check.fail(field);
  }
  const contact = checkContact(body, check);
  const idempotencyKey = typeof body.idempotencyKey === 'string' ? body.idempotencyKey.trim() : '';
  if (!KEY.test(idempotencyKey)) check.fail('idempotencyKey');

  if (check.errors.length) return { ok: false, errors: [...new Set(check.errors)] };
  return {
    ok: true,
    // A filled honeypot field (hidden from people): accepted, never delivered.
    spam: typeof body.website === 'string' && body.website.trim() !== '',
    value: {
      idempotencyKey,
      locale: body.locale === 'vi' ? 'vi' : 'en',
      service: service.id,
      source: typeof body.source === 'string' && SOURCE.test(body.source) ? body.source : '',
      ...shipment,
      contact,
      consentVersion: consentVersionOf(body),
      context: sourceContext(body.context),
    },
  };
};

export const validateRouteAssessment = shipmentValidator(SERVICE);
export const validateGeneralLogistics = shipmentValidator(GENERAL_LOGISTICS, QUOTE_CHOICES);

/**
 * HMV Global Commerce Network (/ecosystem/commerce-network): a fulfillment company's request for an assessment. HMV's customer is the
 * fulfillment company; its sellers stay the partner's, and HMV records none of their data. The contract therefore has no free
 * text at all: the partner's aggregated volumes as numbers, the frequency and the lane as controlled choices, and the partner's
 * own business contact. A key the contract does not have (a seller list, a cargo description, notes) is refused before any
 * delivery, never stored and never silently dropped, so a client cannot believe it was sent.
 */
export const COMMERCE_CARGO = { id: 'commerce-cargo-assessment', name: 'Commerce Cargo Assessment' };

/** The form's choices: id → the English name (the record) and the Vietnamese one (the form). */
export const CARGO_CHOICES = {
  frequency: {
    daily: { en: 'Daily', vi: 'Hằng ngày' },
    weekly: { en: 'Weekly', vi: 'Hằng tuần' },
    monthly: { en: 'Monthly', vi: 'Hằng tháng' },
  },
  origin: { vietnam: { en: 'Vietnam', vi: 'Việt Nam' }, cambodia: { en: 'Cambodia', vi: 'Campuchia' } },
  destination: {
    'north-america': { en: 'North America', vi: 'Bắc Mỹ' },
    europe: { en: 'Europe', vi: 'Châu Âu' },
    'east-asia': { en: 'East Asia', vi: 'Đông Á' },
    'southeast-asia': { en: 'Southeast Asia', vi: 'Đông Nam Á' },
    oceania: { en: 'Oceania', vi: 'Châu Đại Dương' },
    other: { en: 'Other', vi: 'Khác' },
  },
};

/** The aggregated volumes: whole SKUs and kilograms a month, CBM a month (two decimals at most, optional). */
const CARGO_AMOUNTS = {
  skus: { max: 100_000, integer: true, required: true },
  monthlyKg: { max: 10_000_000, integer: true, required: true },
  monthlyCbm: { max: 100_000, integer: false, required: false },
};
/** The form's fields, in order. */
export const CARGO_FIELDS = ['skus', 'monthlyKg', 'monthlyCbm', 'frequency', 'origin', 'destination'];
const CARGO_KEYS = new Set(['service', ...CARGO_FIELDS, 'contact', 'consent', 'context', 'idempotencyKey', 'locale', 'source', 'website']);
const CONTACT_KEYS = new Set(['company', 'email', 'name', 'phone', 'preference', 'messaging']);
// Digits, with up to two decimals (a point or a Vietnamese comma): a number, never a word.
const NUMBER = /^\d{1,9}([.,]\d{1,2})?$/;

/** An aggregated amount: a JSON number or the form's digits, within its limit; null when absent. */
function cargoAmount(field, value, { max, integer, required }, { fail }) {
  if (value === undefined || value === null || value === '') {
    if (required) fail(field);
    return null;
  }
  const digits = typeof value === 'number' ? String(value) : value;
  const amount = typeof digits === 'string' && NUMBER.test(digits.trim()) ? Number(digits.trim().replace(',', '.')) : Number.NaN;
  if (!(amount > 0 && amount <= max) || (integer && !Number.isInteger(amount))) {
    fail(field);
    return null;
  }
  return amount;
}

const keysOf = value => (value && typeof value === 'object' ? Object.keys(value) : []);

/** Partner-level data only: whether the request has a key outside the contract, at the top or in the contact. */
const outsideContract = body => keysOf(body).some(k => !CARGO_KEYS.has(k)) || keysOf(body.contact).some(k => !CONTACT_KEYS.has(k));

/** The program's choices of the request, by id; an id the choice does not have is that field's error. */
function cargoChoices(body, { fail }) {
  const chosen = {};
  for (const [field, choices] of Object.entries(CARGO_CHOICES)) {
    chosen[field] = typeof body[field] === 'string' && Object.hasOwn(choices, body[field]) ? body[field] : '';
    if (!chosen[field]) fail(field);
  }
  return chosen;
}

/**
 * @param {any} input the request body
 * @returns {{ ok: true, value: object, spam: boolean } | { ok: false, errors: string[] }}
 */
export function validateCommerceCargo(input) {
  const body = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  const check = errorList();
  if (body.service !== COMMERCE_CARGO.id) check.fail('service');
  if (outsideContract(body)) check.fail('unexpected');
  const amounts = Object.fromEntries(Object.entries(CARGO_AMOUNTS).map(([field, rule]) => [field, cargoAmount(field, body[field], rule, check)]));
  const choices = cargoChoices(body, check);
  const contact = checkContact(body, check);
  const idempotencyKey = typeof body.idempotencyKey === 'string' ? body.idempotencyKey.trim() : '';
  if (!KEY.test(idempotencyKey)) check.fail('idempotencyKey');

  if (check.errors.length) return { ok: false, errors: [...new Set(check.errors)] };
  return {
    ok: true,
    spam: typeof body.website === 'string' && body.website.trim() !== '',
    value: {
      idempotencyKey,
      locale: body.locale === 'vi' ? 'vi' : 'en',
      service: COMMERCE_CARGO.id,
      source: typeof body.source === 'string' && SOURCE.test(body.source) ? body.source : '',
      ...amounts,
      ...choices,
      contact,
      consentVersion: consentVersionOf(body),
      context: sourceContext(body.context),
    },
  };
}
