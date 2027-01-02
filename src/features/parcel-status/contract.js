// The contract behind POST /api/parcel-status (next/inquiry/parcel-status.js): a customer asks where a parcel is, and the logistics team
// looks. The code is a tracking number, or the reference of an inquiry on this site, which names no parcel: the record says which it looks
// like, so neither is taken for the other. The answer is a person's; nothing of a parcel is ever sent back from here.
import { consentRecord } from '@/features/inquiries/messaging';
import { consentVersionOf } from '@/features/inquiries/consentText';
import { checkPerson } from '@/features/gift-parcels/contract';
import { KEY, errorList, sourceContext } from '@/features/trade-desk/validation';

export const STATUS_SERVICE = { id: 'parcel-status-request', name: 'Parcel Status Request' };
export const STATUS_LIMITS = { code: 60, detail: 300 };

/** The site's own inquiry reference (next/inquiry/reference.js), as people type it. */
export const isInquiryReference = code => /^HMV-?\d{4}-?[A-Z0-9]{6}$/i.test(code.trim());
/** The code of a parcel registered on this site (next/parcels/store.js), as people type it: given before the parcel is handed over. */
export const isRegistrationCode = code => /^HMV-?P-?\d{4}-?[A-Z0-9]{6}$/i.test(code.trim());
const isCode = code => /^[\p{L}\p{N}][\p{L}\p{N}\s./_-]{3,}$/u.test(code);

/** @param {any} input the request body */
export function validateStatus(input) {
  const body = input && typeof input === 'object' ? input : {};
  const check = errorList();
  if (body.service !== STATUS_SERVICE.id) check.fail('service');
  const code = check.typed('code', body.code, STATUS_LIMITS.code);
  const detail = check.typed('detail', body.detail, STATUS_LIMITS.detail);
  if (code ? !isCode(code) : detail.length < 10) check.fail('code');
  const contact = checkPerson(body, check);
  const idempotencyKey = typeof body.idempotencyKey === 'string' ? body.idempotencyKey : '';
  if (!KEY.test(idempotencyKey)) check.fail('idempotencyKey');
  if (check.errors.length) return { ok: false, errors: [...new Set(check.errors)] };
  return {
    ok: true,
    spam: typeof body.website === 'string' && body.website.trim() !== '',
    value: { idempotencyKey, locale: body.locale === 'vi' ? 'vi' : 'en', service: STATUS_SERVICE.id, code, detail, contact, consentVersion: consentVersionOf(body), context: sourceContext(body.context) },
  };
}

/** The code as the logistics team reads it: which of the three kinds it looks like. */
function codeLine(code) {
  if (!code) return 'No code given';
  if (isRegistrationCode(code)) return `Parcel registration code (not a tracking number): ${code}`;
  return `${isInquiryReference(code) ? 'Inquiry reference (not a tracking number)' : 'Tracking number or receipt code'}: ${code}`;
}

/** The record a delivery adapter receives, in the shape of the site's shipment records (next/inquiry/route-assessment.js). */
export function statusRecord(value, { reference, createdAt, recordType = 'PRODUCTION' }) {
  return {
    reference, createdAt, recordType,
    locale: value.locale,
    kind: 'logistics',
    product: { ...STATUS_SERVICE },
    service: { ...STATUS_SERVICE },
    origin: '', destination: '', volume: '', application: '', transport: '',
    requirements: [{ key: 'cargo', label: 'Parcel', value: codeLine(value.code) }],
    notes: ['STATUS REQUEST, NOT A SALES LEAD', value.detail].filter(Boolean).join(' · '),
    contact: value.contact,
    source: { ...value.context, cta: 'parcel_status' },
    consent: consentRecord(value.contact, createdAt, { version: value.consentVersion, locale: value.locale, service: STATUS_SERVICE.id }),
  };
}
