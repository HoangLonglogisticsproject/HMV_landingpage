// PROPOSED intake contract for gift parcels. No endpoint uses it: the site takes no gift request yet. The trial form of a review
// copy shows what it would record, and tests/unit/features/gift-parcels/intake.test.js runs it through the site's own inquiry service,
// sheet adapter and notifier against stand-ins. To open the intake for real, HMV approves: a POST endpoint with this
// validation, the row of `GIFT_LEAD` in next/inquiry/classification.js, and the consent and privacy wording for individuals.
import { consentRecord, checkMessaging } from '@/features/inquiries/messaging';
import { consentVersionOf } from '@/features/inquiries/consentText';
import { KEY, contactErrors, errorList, sourceContext } from '@/features/trade-desk/validation';
import { hasOwn } from '@/lib/own';
import { requestErrors, reviewParcel } from './rules';
import { seasonAt, vietnamDay } from './season';

/** Not HMV Commerce Network's B2B cargo and not HMV Border Trade: a service of the parent brand, for individuals. */
export const GIFT_SERVICE = { id: 'gift-parcel-review', name: 'International Gift Parcels' };
export const GIFT_LEAD = { leadGroup: 'Logistics', brand: 'HMV Global', serviceCategory: 'International Gift Parcels', inquiryType: 'Gift Parcel Review' };

/** The brief's codes: who asks, and where the parcel goes. The parcel always leaves from Vietnam. */
export const ROLE_CODES = { sender: 'VN_SENDER', family: 'OVERSEAS_FAMILY' };
const COUNTRIES = { US: 'United States', AU: 'Australia', CA: 'Canada' };
const KIND_NAMES = { clothes: 'Clothing', paper: 'Cards and paper', dry: 'Packaged dry food', animal: 'Contains meat, egg, dairy or bird’s nest', other: 'Other, to be checked', excluded: 'Excluded' };

const text = value => (typeof value === 'string' ? value.trim() : '');
const FORM_FIELDS = ['route', 'role', 'zip', 'address', 'ready', 'need', 'origin'];

/** The form as plain text fields, whatever the request held; the keys the contract does not have are left out. */
function readForm(body) {
  const fields = Object.fromEntries(FORM_FIELDS.map(field => [field, text(body[field])]));
  const parcels = (Array.isArray(body.parcels) ? body.parcels : []).slice(0, 20).map(parcel => ({
    ...Object.fromEntries(['kg', 'l', 'w', 'h'].map(field => [field, text(parcel?.[field])])),
    items: (Array.isArray(parcel?.items) ? parcel.items : []).slice(0, 20).map(item => ({ kind: text(item?.kind), name: text(item?.name) })),
  }));
  return { ...fields, after: body.after === true, parcels };
}

/** One person to answer: a name, and an email address or a phone number. Never a company, never the recipient. */
function checkPerson(body, check) {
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
  const review = reviewParcel(form, { today: vietnamDay(now), lanes: seasonAt(now, config).lanes });
  if (review.status === 'FIX') for (const field of Object.keys(review.errors)) check.fail(field);
  else for (const field of Object.keys(requestErrors(form, review.lane))) check.fail(field);
  // A lane operations have not confirmed takes nothing; and one that changed since the customer's check is asked about again,
  // so a request for Tết never becomes one for later by itself.
  if (review.lane === 'pending') check.fail('laneNotOpen');
  else if (review.status === 'REVIEW_REQUIRED' && text(body.lane) !== review.lane) check.fail('laneChanged');
  // What the service does not take never becomes a request for a quotation.
  if (review.status === 'OUT_OF_SCOPE') check.fail('outOfScope');
  const contact = checkPerson(body, check);
  const idempotencyKey = text(body.idempotencyKey);
  if (!KEY.test(idempotencyKey)) check.fail('idempotencyKey');
  if (check.errors.length) return { ok: false, errors: [...new Set(check.errors)] };
  return {
    ok: true,
    spam: text(body.website) !== '',
    value: {
      idempotencyKey, locale: body.locale === 'vi' ? 'vi' : 'en', service: GIFT_SERVICE.id,
      ...form, zip: review.post, lane: review.lane, notes: review.notes,
      contact, consentVersion: consentVersionOf(body), context: sourceContext(body.context),
    },
  };
}

const size = ({ kg, l, w, h }) => [kg && `${kg} kg`, l && `${l} × ${w} × ${h} cm`].filter(Boolean).join(', ') || 'size to follow';

/** The record a delivery adapter receives, in the shape of the site's shipment records (next/inquiry/route-assessment.js). */
export function giftRecord(value, { reference, createdAt, recordType = 'PRODUCTION' }) {
  const parcels = value.parcels.map((parcel, i) =>
    `Parcel ${i + 1}: ${parcel.items.map(item => `${item.name} (${hasOwn(KIND_NAMES, item.kind) ? KIND_NAMES[item.kind] : ''})`).join('; ')}`);
  const requirements = [
    { key: 'cargo', label: 'Cargo description', value: parcels.join(' | ') },
    { key: 'role', label: 'Requester', value: ROLE_CODES[value.role] },
    { key: 'address', label: 'Address type', value: value.address === 'unsure' ? 'To be confirmed' : 'Home or business' },
    { key: 'ready', label: 'Ready to hand over', value: value.ready },
    { key: 'need', label: 'Preferred delivery', value: value.need },
    { key: 'after', label: 'Timing', value: value.after ? 'Agrees to a departure after Tết' : '' },
    { key: 'review', label: 'Review', value: ['REVIEW_REQUIRED', ...value.notes].join(', ') },
  ].filter(entry => entry.value);
  return {
    reference, createdAt, recordType,
    locale: value.locale,
    kind: 'logistics',
    product: { ...GIFT_SERVICE },
    service: { ...GIFT_SERVICE },
    origin: `${value.origin}, Vietnam`,
    destination: `${COUNTRIES[value.route]}, ${value.zip}`,
    volume: value.parcels.map(size).join(' | '),
    application: '',
    transport: 'Air',
    requirements,
    // The sheet's Notes column and the message show the brief's codes and the review without a new column.
    notes: `${ROLE_CODES[value.role]} · VN → ${value.route} · REVIEW_REQUIRED`,
    contact: value.contact,
    source: value.context,
    consent: consentRecord(value.contact, createdAt, { version: value.consentVersion, locale: value.locale, service: GIFT_SERVICE.id }),
  };
}
