import { APPLICATIONS, ORIGINS, SOURCING_CATEGORIES, TRANSPORT, VOLUME_UNITS, productById, requirementsFor } from '@/features/trade-desk/rules';
import { consentRecord } from '@/features/inquiries/messaging';
import { validateInquiry } from '@/features/trade-desk/validation';
import { inquiryFingerprint } from '@/features/trade-desk/fingerprint';
import { createReference } from './reference';

// Inquiry service behind POST /api/inquiry: validation → record → delivery adapter. Results:
// { status: 'accepted', reference } | 'invalid' (with `errors`) | 'unavailable' (no adapter, or one that cannot
// carry this kind of inquiry) | 'failed' (delivery; `unconfirmed` when the inquiry may have been stored) | 'conflict' (an
// idempotency key already used for a different inquiry).

/** The kinds of inquiry an adapter carries: its own list, or catalogue inquiries only (fail closed for an unknown one). */
export const kindsOf = adapter => adapter?.kinds ?? ['catalog'];

/**
 * The record a delivery adapter receives: the validated inquiry with English labels for the commercial team, and the
 * Record Type the server decided (record-type.js). A catalogue inquiry names its product; a sourcing request names no
 * product (`product: null`) and carries the buyer's description and the product group instead.
 */
export function toRecord(value, { reference, createdAt, recordType = 'PRODUCTION' }) {
  const shared = { reference, createdAt, recordType, locale: value.locale };
  const volume = value.volume.amount ? `${value.volume.amount} ${VOLUME_UNITS[value.volume.unit].en}` : '';
  if (value.kind === 'non-catalog') {
    const { description, category } = value.sourcing;
    return {
      ...shared,
      kind: 'non-catalog',
      product: null,
      sourcing: { description, category: { id: category, name: SOURCING_CATEGORIES[category].en } },
      origin: '',
      destination: value.destination,
      volume,
      application: '',
      transport: '',
      requirements: [],
      notes: value.notes,
      contact: value.contact,
      source: value.context,
      consent: consentRecord(value.contact, createdAt, { version: value.consentVersion, locale: value.locale }),
    };
  }
  const requirements = requirementsFor(value).filter(r => value.requirements[r.key]).map(r => ({
    key: r.key,
    label: r.label.en,
    value: r.kind === 'choice' ? r.options.find(o => o.id === value.requirements[r.key]).label.en : value.requirements[r.key],
  }));
  const product = productById(value.product);
  return {
    ...shared,
    kind: 'catalog',
    product: { id: product.id, name: product.en },
    origin: ORIGINS[value.origin]?.en ?? '',
    destination: value.destination,
    volume,
    application: APPLICATIONS[value.product]?.[value.application]?.en ?? '',
    transport: TRANSPORT[value.transport]?.en ?? '',
    requirements,
    notes: value.notes,
    contact: value.contact,
    source: value.context,
    consent: consentRecord(value.contact, createdAt, { version: value.consentVersion, locale: value.locale }),
  };
}

/** @typedef {{ ok: true, value: any, spam: boolean }} Valid @typedef {{ ok: false, errors: string[] }} Invalid */

/**
 * `validate` and `record`: the request's validation and the record it is delivered as; by default a Trade Desk inquiry
 * (the route assessment passes its own: src/next/inquiry/route-assessment.js).
 * @param {{ adapter: { deliver(record: object, inquiry: object): Promise<{ reference: string } | void> } | null, now?: () => Date,
 *   newReference?: (date: Date) => string, cache?: Map<string, any>, ttlMs?: number,
 *   validate?: (input: any) => Valid | Invalid | Promise<Valid | Invalid>,
 *   record?: (value: any, meta: { reference: string, createdAt: string }) => object }} options
 */
export function createInquiryService({ adapter, now = () => new Date(), newReference = createReference, cache = new Map(), ttlMs = 15 * 60_000,
  validate = validateInquiry, record = toRecord }) {
  async function deliver(value, recordType) {
    const date = now();
    const reference = newReference(date);
    try {
      const receipt = await adapter.deliver(record(value, { reference, createdAt: date.toISOString(), recordType }), value);
      // A destination that issues references (the CMS) is authoritative: the buyer quotes the one it stored.
      return { status: 'accepted', reference: receipt?.reference ?? reference };
    } catch (error) {
      // A destination that holds this key for another inquiry (the sheet, across server instances): the same answer as
      // the cache's conflict, never the stored inquiry's result.
      if (error?.conflict) return { status: 'conflict' };
      // The idempotency key and the cause only: never contact details.
      console.error(`inquiry ${value.idempotencyKey} not delivered: ${error instanceof Error ? error.message : error}`);
      // The inquiry may be stored (an unanswered write): the buyer is told so, and that a retry (same key) is safe, rather
      // than invited to send it another way and create a second lead.
      return { status: 'failed', ...(error?.possiblyDelivered && { unconfirmed: true }) };
    }
  }

  /**
   * @param {unknown} input the request body
   * @param {{ recordType?: 'TEST' | 'PRODUCTION' }} [context] what the server decided about the request (record-type.js)
   */
  return async function submit(input, { recordType = 'PRODUCTION' } = {}) {
    const result = await validate(input);
    if (!result.ok) return { status: 'invalid', errors: result.errors };
    if (!adapter) return { status: 'unavailable' };
    // A kind of inquiry the destination cannot carry (a sourcing request with the CMS, whose contract names a catalogue
    // product) is refused before anything is sent: no mislabelled product, no row, no reference.
    const kind = result.value.kind ?? 'catalog';
    if (!kindsOf(adapter).includes(kind)) {
      console.error(`inquiry ${result.value.idempotencyKey}: ${adapter.name} does not carry ${kind} inquiries`);
      return { status: 'unavailable' };
    }
    if (result.spam) return { status: 'accepted', reference: newReference(now()) };

    // Duplicate submits (double click, retry after a lost response) share one delivery and one reference. A key is
    // bound to the content it was first used with: the same key with other content is a conflict, never the first
    // inquiry's result, and never replaces it.
    // ponytail: per server instance; across instances the CMS's unique idempotency key makes it durable (a webhook
    // destination must deduplicate on its own).
    const key = result.value.idempotencyKey;
    // The campaign tags and the consent version are no part of it, as in the sheet's own comparison (sheets.js `content`).
    const { consentVersion: _version, context, ...asked } = result.value;
    const fingerprint = inquiryFingerprint({ ...asked, context: { ...context, utm: undefined }, recordType });
    const clock = now().getTime();
    const prior = cache.get(key);
    if (prior && prior.expires > clock) return prior.fingerprint === fingerprint ? prior.result : { status: 'conflict' };
    const pending = deliver(result.value, recordType).then(outcome => {
      if (outcome.status !== 'accepted' && cache.get(key)?.result === pending) cache.delete(key);
      return outcome;
    });
    cache.set(key, { fingerprint, result: pending, expires: clock + ttlMs });
    for (const [k, entry] of cache) if (cache.size > 500 || entry.expires <= clock) cache.delete(k); else break;
    return pending;
  };
}
