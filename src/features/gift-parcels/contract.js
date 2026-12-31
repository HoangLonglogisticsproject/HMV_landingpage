// The intake contract behind POST /api/gift-parcel (next/inquiry/gift-parcel.js), off unless GIFT_PARCEL_INTAKE=on.
// The form checks with it before sending and a review copy simulates with it; the classification is next/inquiry/classification.js's, from the validated record only.
import { consentRecord, checkMessaging } from '@/features/inquiries/messaging';
import { consentVersionOf } from '@/features/inquiries/consentText';
import { KEY, contactErrors, errorList, sourceContext } from '@/features/trade-desk/validation';
import { SEASON } from '@/data/logistics/giftSeason';
import { hasOwn, own } from '@/lib/own';
import { ASKS, requestErrors, reviewParcel } from './rules';
import { needsWord, seasonAt, vietnamDay } from './season';

/** A service of HMV Global Logistics for individuals, never HMV Global Commerce Network's B2B cargo. */
export const GIFT_SERVICE = { id: 'gift-parcel-review', name: 'International Gift Parcels' };
export const GIFT_LEAD = { leadGroup: 'Logistics', brand: 'HMV Global Logistics', serviceCategory: 'International Gift Parcels', inquiryType: 'Gift Parcel Review' };
/** What the customer asks HMV for. On a lane without a confirmed schedule (offer `advice`) it is also the type of the inquiry (next/inquiry/classification.js). */
export const ASK_NAMES = { advice: 'Consultation', quote: 'Quotation' };
/** The row of the classification, from the validated record; `route`: a short request to a country without a lane (request.js). */
export const giftLead = ({ service }) => ({ ...GIFT_LEAD, inquiryType: `Gift Parcel ${own({ ...ASK_NAMES, route: 'Route Inquiry' }, service.request) ?? 'Review'}` });

/** What a request is for (season.js offerOf), as Sales finds it at the head of the notes and in the sheet's Service column. */
const OFFER_CODES = { tet: SEASON.code, regular: 'REGULAR', waitlist: 'WAITLIST_AFTER_TET' };
/** Why a request for advice is no booking: what HMV had confirmed of the lane when it came in. */
export const LANE_CODES = { pending: 'SCHEDULE_NOT_CONFIRMED', full: 'FULL_BEFORE_TET', late: 'PAST_TET_HANDOVER' };
/** What the customer agreed to, where it is not what they came for. */
const AGREED = {
  regular: 'Ordinary service: agrees that the parcel may arrive after Tết',
  waitlist: 'Waiting list: agrees to a departure after Tết, schedule not confirmed',
};
/**
 * Where on this site the request began, by the word of the link that led to the form (`?from=`): the event on the homepage, the page of
 * logistics, the supply chain's, Contact. Any other word, or none: the page itself. Never a campaign tag, which keeps its own columns.
 */
export const ENTRIES = { home: 'home_tet_event', home_destination: 'home_tet_destination', home_family: 'home_tet_family', logistics: 'logistics_gifts', supply_chain: 'supply_chain_gifts', contact: 'contact_gifts' };

/** The brief's codes: who asks, and where the parcel goes. The parcel always leaves from Vietnam. */
export const ROLE_CODES = { sender: 'VN_SENDER', family: 'OVERSEAS_FAMILY' };
const COUNTRIES = { US: 'United States', AU: 'Australia', CA: 'Canada' };
export const KIND_NAMES = { clothes: 'Clothing', paper: 'Cards and paper', dry: 'Packaged dry food', personal: 'Personal effects', documents: 'Documents', animal: 'Contains meat, egg, dairy or bird’s nest', other: 'Other, to be checked', excluded: 'Excluded' };

const text = value => (typeof value === 'string' ? value.trim() : '');
const FORM_FIELDS = ['route', 'role', 'zip', 'address', 'ready', 'need', 'origin'];

/** The form as plain text fields, whatever the request held; the keys the contract does not have are left out. */
function readForm(body) {
  const fields = Object.fromEntries(FORM_FIELDS.map(field => [field, text(body[field])]));
  const parcels = (Array.isArray(body.parcels) ? body.parcels : []).slice(0, 20).map(parcel => ({
    ...Object.fromEntries(['kg', 'l', 'w', 'h'].map(field => [field, text(parcel?.[field])])),
    items: (Array.isArray(parcel?.items) ? parcel.items : []).slice(0, 20).map(item => ({ kind: text(item?.kind), name: text(item?.name) })),
  }));
  return { ...fields, after: body.after === true, ask: ASKS.includes(body.ask) ? body.ask : 'advice', parcels };
}

/** One person to answer: a name, and an email address or a phone number. Never a company, never the recipient. */
export function checkPerson(body, check) {
  const contact = { company: '', name: check.typed('contact.name', body.contact?.name), email: check.typed('contact.email', body.contact?.email).toLowerCase(), phone: check.typed('contact.phone', body.contact?.phone) };
  if (contact.name.length < 2) check.fail('contact.name');
  if (!contact.email && contact.phone.replaceAll(/\D/g, '').length < 7) check.fail('contact.reach');
  // The address and number rules of every other form, without their company.
  const wrong = new Set(contactErrors(contact, true));
  if (contact.email && wrong.has('contact.email')) check.fail('contact.email');
  if (wrong.has('contact.phone')) check.fail('contact.phone');
  const messaging = checkMessaging(body.contact, body.consent);
  for (const field of messaging.errors) check.fail(field);
  if (body.consent?.contact !== true) check.fail('consent.contact');
  return { ...contact, ...messaging.value };
}

/** What the check says against the request: the form's mistakes, the lane as it is now, what the service does not take. */
function checkParcel(form, review, asked, check) {
  if (review.status === 'FIX') for (const field of Object.keys(review.errors)) check.fail(field);
  else for (const field of Object.keys(requestErrors(form, review))) check.fail(field);
  const stops = (review.stops ?? []).map(({ code }) => code);
  // A lane that takes nothing for this parcel (not confirmed, closed since, its Tết offer over and nothing else confirmed) is not about the
  // items; one that changed since the customer's check is asked about again, so a request for Tết never becomes one for later by itself.
  if (stops.includes('laneClosed') || (review.status === 'REVIEW_REQUIRED' && !review.offer)) check.fail('laneNotOpen');
  else if (review.status === 'REVIEW_REQUIRED' && (asked.lane !== review.lane || asked.offer !== review.offer)) check.fail('laneChanged');
  // What the service does not take never becomes a request for a quotation.
  if (stops.some(code => code !== 'laneClosed')) check.fail('outOfScope');
}

/**
 * @param {any} input the request body
 * @param {number} now the server's clock: the lane is checked again when the request arrives, whatever the page still shows
 * @param {{ lanes?: object }} [config] a review copy's own lanes (season.js)
 */
export function validateGift(input, now, config) {
  const body = input && typeof input === 'object' ? input : {};
  const check = errorList();
  if (body.service !== GIFT_SERVICE.id) check.fail('service');
  const form = readForm(body);
  const site = seasonAt(now, config);
  const review = reviewParcel(form, { today: vietnamDay(now), ...site });
  checkParcel(form, review, { lane: text(body.lane), offer: text(body.offer) }, check);
  const contact = checkPerson(body, check);
  const idempotencyKey = text(body.idempotencyKey);
  if (!KEY.test(idempotencyKey)) check.fail('idempotencyKey');
  if (check.errors.length) return { ok: false, errors: [...new Set(check.errors)] };
  return {
    ok: true,
    spam: text(body.website) !== '',
    value: {
      idempotencyKey, locale: body.locale === 'vi' ? 'vi' : 'en', service: GIFT_SERVICE.id,
      ...form, zip: review.post, lane: review.lane, offer: review.offer, campaign: site.event ? SEASON.code : 'REGULAR', notes: review.notes,
      contact, consentVersion: consentVersionOf(body), context: sourceContext(body.context), entry: own(ENTRIES, body.from) ?? 'gift_page',
    },
  };
}

const itemLine = ({ name, kind }) => `${name} (${hasOwn(KIND_NAMES, kind) ? KIND_NAMES[kind] : ''})`;
const size = ({ kg, l, w, h }) => [kg && `${kg} kg`, l && `${l} × ${w} × ${h} cm`].filter(Boolean).join(', ') || 'size to follow';

/** The record a delivery adapter receives, in the shape of the site's shipment records (next/inquiry/route-assessment.js). */
export function giftRecord(value, { reference, createdAt, recordType = 'PRODUCTION' }) {
  const parcels = value.parcels.map((parcel, i) => `Parcel ${i + 1}: ${parcel.items.map(itemLine).join('; ')}`);
  // For Tết, ordinary or for later: told apart in the sheet and in the message, so that none is read as another.
  const advice = value.offer === 'advice';
  const offer = advice ? value.campaign : OFFER_CODES[value.offer];
  const requirements = [
    { key: 'cargo', label: 'Cargo description', value: parcels.join(' | ') },
    { key: 'role', label: 'Requester', value: ROLE_CODES[value.role] },
    { key: 'ask', label: 'Asks for', value: ASK_NAMES[value.ask] },
    { key: 'lane', label: 'Lane', value: advice ? LANE_CODES[value.lane] : '' },
    { key: 'address', label: 'Address type', value: value.address === 'unsure' ? 'To be confirmed' : 'Home or business' },
    { key: 'ready', label: 'Ready to hand over', value: value.ready },
    { key: 'need', label: 'Preferred delivery', value: value.need },
    { key: 'after', label: 'Timing', value: needsWord(value.lane, value.offer) ? AGREED[value.offer] : '' },
    { key: 'review', label: 'Review', value: ['REVIEW_REQUIRED', ...value.notes].join(', ') },
  ].filter(entry => entry.value);
  return {
    reference, createdAt, recordType,
    locale: value.locale,
    kind: 'logistics',
    product: { ...GIFT_SERVICE },
    service: { ...GIFT_SERVICE, name: `${GIFT_SERVICE.name} · ${offer}`, ...(advice && { request: value.ask }) },
    origin: `${value.origin}, Vietnam`,
    destination: `${COUNTRIES[value.route]}, ${value.zip}`,
    volume: value.parcels.map(size).join(' | '),
    application: '',
    transport: 'Air',
    requirements,
    // The sheet's Notes column and the message show the brief's codes and the review without a new column.
    notes: [offer, ASK_NAMES[value.ask].toUpperCase(), advice && LANE_CODES[value.lane], ROLE_CODES[value.role], `VN → ${value.route}`, 'REVIEW_REQUIRED'].filter(Boolean).join(' · '),
    contact: value.contact,
    // For HMV's reports (sheets.js): the country's code, who asks and the campaign the site was in.
    facts: { destination: value.route, role: ROLE_CODES[value.role], campaign: value.campaign },
    source: { ...value.context, cta: value.entry },
    consent: consentRecord(value.contact, createdAt, { version: value.consentVersion, locale: value.locale, service: GIFT_SERVICE.id }),
  };
}
