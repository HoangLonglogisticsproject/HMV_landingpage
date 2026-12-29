// PROPOSED intake contract for HMV AgriTrade's imports. No endpoint uses it: the site takes no import inquiry yet, and one sent through
// the Contact page or the Trade Desk as a product outside the catalogue would go to HMV Sourcing. The trial form of a review copy
// shows what it would record, and tests/unit/features/agri-imports/intake.test.js runs it through the site's own inquiry service, sheet
// adapter and notifier against stand-ins. To open the intake for real, HMV approves a POST endpoint with this validation and the
// row of `importLead` in next/inquiry/classification.js. No new sheet, column or channel is needed.
import { APPLICATIONS_OF, marketOrigin, namesOfUse } from '@/data/agriImports';
import { consentVersionOf } from '@/features/inquiries/consentText';
import { checkMessaging, consentRecord } from '@/features/inquiries/messaging';
import { KEY, contactErrors, errorList, isAmount, sourceContext } from '@/features/trade-desk/validation';
import { hasOwn, own } from '@/lib/own';

export const IMPORT_KIND = 'agri-import';
export const ROLES = ['buyer', 'supplier'];
export const STATUSES = ['NON', 'GM', 'UNKNOWN'];
export const EVIDENCE = { test: 'Lot test results', ip: 'Identity preservation (IP) records', both: 'Test results and IP records', later: 'To be provided' };
export const LIMITS = { place: 120, amount: 20, window: 120, notes: 500 };

const TYPES = { buyer: 'BUYER_INTEREST', supplier: 'SUPPLIER_INTRO' };
const MEANINGS = { buyer: 'REQUIREMENT', supplier: 'DECLARATION' };
const CODES = { buyer: { NON: 'NON_GMO_REQUIRED', GM: 'GMO_ACCEPTED', UNKNOWN: 'UNCONFIRMED' }, supplier: { NON: 'NON_GMO', GM: 'GMO', UNKNOWN: 'UNCONFIRMED' } };

/** The product of `market` that has the application `use`; undefined for anything else. */
export const productOf = (market, use) => Object.entries(own(APPLICATIONS_OF, market) ?? {}).find(([, uses]) => uses.includes(use))?.[0];

/**
 * What a choice means: a buyer's requirement is never a supplier's declaration, and an unknown status always waits for a person.
 * Null for a choice the page does not offer, one not made included.
 */
export function classifyImport({ market, use, role, status }) {
  if (!productOf(market, use) || !ROLES.includes(role) || !STATUSES.includes(status)) return null;
  return { type: TYPES[role], product: use, meaning: MEANINGS[role], status: CODES[role][status], review: status === 'UNKNOWN' ? 'MANUAL_REVIEW' : 'PENDING_REVIEW' };
}

const text = value => (typeof value === 'string' ? value.trim() : '');

/** @param {any} input the request body: only the choices and the company's answers count, never a brand, a group or a type it names */
export function validateImport(input) {
  const body = input && typeof input === 'object' ? input : {};
  const check = errorList();
  if (body.kind !== IMPORT_KIND) check.fail('kind');
  const choice = { market: text(body.market), use: text(body.use), role: text(body.role), status: text(body.status) };
  if (!productOf(choice.market, choice.use)) check.fail('use');
  if (!ROLES.includes(choice.role)) check.fail('role');
  if (!STATUSES.includes(choice.status)) check.fail('status');
  // Which documents: asked for Non-GMO only, so with another status it is a leftover of an earlier choice.
  const evidence = text(body.evidence);
  if (evidence && (choice.status !== 'NON' || !hasOwn(EVIDENCE, evidence))) check.fail('evidence');
  const place = check.typed('place', body.place, LIMITS.place);
  const amount = check.typed('amount', body.amount, LIMITS.amount);
  if (amount && !isAmount(amount)) check.fail('amount');
  const window = check.typed('window', body.window, LIMITS.window);
  const notes = check.typed('notes', body.notes, LIMITS.notes);
  const contact = Object.fromEntries(['company', 'name', 'email', 'phone'].map(field => [field, text(body.contact?.[field])]));
  contact.email = contact.email.toLowerCase();
  const messaging = checkMessaging(body.contact, body.consent);
  for (const field of [...contactErrors(contact, body.consent?.contact === true), ...messaging.errors]) check.fail(field);
  const idempotencyKey = text(body.idempotencyKey);
  if (!KEY.test(idempotencyKey)) check.fail('idempotencyKey');
  if (check.errors.length) return { ok: false, errors: [...new Set(check.errors)] };
  return {
    ok: true,
    spam: text(body.website) !== '',
    value: {
      idempotencyKey, locale: body.locale === 'vi' ? 'vi' : 'en',
      ...choice, evidence, place, amount, window, notes,
      contact: { ...contact, ...messaging.value }, consentVersion: consentVersionOf(body), context: sourceContext(body.context),
    },
  };
}

/** The record a delivery adapter receives, in the shape of the site's other records (next/inquiry/service.js). */
export function importRecord(value, { reference, createdAt, recordType = 'PRODUCTION' }) {
  const buyer = value.role === 'buyer';
  const is = classifyImport(value);
  const { name, app } = namesOfUse(value.use);
  const country = marketOrigin(value.market);
  return {
    reference, createdAt, recordType,
    locale: value.locale,
    kind: IMPORT_KIND,
    market: value.market,
    role: value.role,
    product: { id: value.use, name },
    origin: !buyer && value.place ? `${value.place}, ${country}` : country,
    destination: buyer && value.place ? `${value.place}, Vietnam` : 'Vietnam',
    volume: value.amount ? `${value.amount} MT${buyer ? '' : ' minimum per lot'}` : '',
    application: app,
    transport: '',
    requirements: [
      { key: 'gmo', label: buyer ? 'GMO requirement (buyer)' : 'GMO declaration (supplier, not verified)', value: is.status },
      { key: 'evidence', label: buyer ? 'Documents requested' : 'Documents the supplier says it has', value: own(EVIDENCE, value.evidence) ?? '' },
      { key: 'window', label: 'Delivery window', value: value.window },
      { key: 'review', label: 'Review', value: is.review },
    ].filter(entry => entry.value),
    // The brief's codes, readable in the sheet and in the message without a new column.
    notes: [`${is.type} · ${is.product} · ${is.meaning} ${is.status} · ${is.review}`, value.notes].filter(Boolean).join('\n'),
    contact: value.contact,
    source: value.context,
    consent: consentRecord(value.contact, createdAt, { version: value.consentVersion, locale: value.locale }),
  };
}

/** The proposed row of the classification, from the validated record. */
export const importLead = record => ({
  leadGroup: 'Agricultural', brand: 'HMV AgriTrade', serviceCategory: `${marketOrigin(record.market)} Imports`,
  inquiryType: record.role === 'supplier' ? 'Supplier Introduction' : 'Buyer Interest',
});
