import { test } from 'vitest';
import assert from 'node:assert/strict';
import { assessment } from '../../../fixtures/route-assessment/assessment.js';
import { SELLER, cargoRequest, sellerAdditions } from '../../../fixtures/route-assessment/cargo.js';
import { CONSENT_VERSION } from '@/features/inquiries/consentText.js';
import { GENERAL_LOGISTICS, LIMITS, SERVICE, validateCommerceCargo, validateGeneralLogistics, validateRouteAssessment } from '@/features/route-assessment/validation.js';

test('a complete request: trimmed, the email lower-cased, the visit context reduced to paths and an origin', () => {
  const result = validateRouteAssessment({ ...assessment, unknown: 'dropped' });
  assert.equal(result.ok, true);
  assert.equal(result.spam, false);
  assert.deepEqual(result.value, {
    idempotencyKey: assessment.idempotencyKey,
    locale: 'vi',
    service: SERVICE.id,
    source: 'vi_route_assessment',
    origin: 'Bình Dương, Việt Nam',
    destination: 'Phnom Penh, Campuchia',
    cargo: 'Linh kiện điện tử, 4 pallet',
    volume: '2.5 CBM, 900 kg',
    frequency: '',
    notes: '',
    contact: { company: 'Factory Co', email: 'buyer@example.com', name: '', phone: '+84 28 1234 5678' },
    consentVersion: CONSENT_VERSION,
    context: { page: '/vi/logistics/vietnam-cambodia-consolidation', landingPage: '/vi', referrer: 'https://www.google.com', utm: { source: 'google', medium: '', campaign: '' } },
  });
});

test('the required shipment fields, the contact, consent and key: each missing one named, in form order', () => {
  const result = validateRouteAssessment({ service: SERVICE.id, contact: { email: 'nope' } });
  assert.deepEqual(result, { ok: false, errors: ['origin', 'destination', 'cargo', 'volume', 'contact.company', 'contact.email', 'consent.contact', 'idempotencyKey'] });
  assert.deepEqual(validateRouteAssessment(null).errors.slice(0, 2), ['service', 'origin']);
});

test('another service is refused; a text over its limit is an error, never shortened; a bad phone is refused', () => {
  assert.deepEqual(validateRouteAssessment({ ...assessment, service: 'dried-cassava-chips' }).errors, ['service']);
  const long = validateRouteAssessment({ ...assessment, notes: 'x'.repeat(LIMITS.notes + 1), frequency: 'y'.repeat(LIMITS.frequency + 1) });
  assert.deepEqual(long.errors, ['frequency', 'notes']);
  assert.deepEqual(validateRouteAssessment({ ...assessment, contact: { ...assessment.contact, phone: 'call me' } }).errors, ['contact.phone']);
});

test('the source keeps a plain slug only; the locale is en unless vi; a filled honeypot is spam', () => {
  assert.equal(validateRouteAssessment({ ...assessment, source: 'Free text <script>' }).value.source, '');
  assert.equal(validateRouteAssessment({ ...assessment, locale: 'fr' }).value.locale, 'en');
  assert.equal(validateRouteAssessment({ ...assessment, website: 'http://spam.example' }).spam, true);
});

const general = { ...assessment, service: GENERAL_LOGISTICS.id, source: 'contact_logistics', origin: 'Bình Dương, Việt Nam', destination: 'Rotterdam, Netherlands' };

test('general logistics: a destination in any country is valid and the value names the server-controlled service', () => {
  const result = validateGeneralLogistics(general);
  assert.equal(result.ok, true);
  assert.deepEqual([result.value.service, result.value.destination, result.value.source], ['general-logistics-inquiry', 'Rotterdam, Netherlands', 'contact_logistics']);
  assert.equal(GENERAL_LOGISTICS.name, 'General Logistics Inquiry');
});

test('general logistics: missing shipment information, a bad contact and a missing consent are each refused', () => {
  assert.deepEqual(validateGeneralLogistics({ ...general, origin: '', cargo: ' ', volume: '' }).errors, ['origin', 'cargo', 'volume']);
  assert.deepEqual(validateGeneralLogistics({ ...general, contact: { company: 'Co', email: 'nope' } }).errors, ['contact.email']);
  assert.deepEqual(validateGeneralLogistics({ ...general, consent: { contact: false } }).errors, ['consent.contact']);
  assert.deepEqual(validateGeneralLogistics({ ...general, idempotencyKey: 'x' }).errors, ['idempotencyKey']);
});

test('general logistics: the need and the market are ids of a list, optional; anything else is that field’s error, and the route assessment drops both', () => {
  const both = { need: 'transit', market: 'cambodia' };
  assert.partialDeepStrictEqual(validateGeneralLogistics({ ...general, ...both }).value, both);
  for (const none of [{}, { need: '', market: '' }, { need: null }]) assert.equal(validateGeneralLogistics({ ...general, ...none }).ok, true);
  for (const wrong of ['Transit', 'constructor', 7, false, ['sea'], { sea: 1 }]) assert.deepEqual(validateGeneralLogistics({ ...general, need: wrong, market: wrong }).errors, ['need', 'market'], JSON.stringify(wrong));
  assert.equal('need' in validateRouteAssessment({ ...assessment, ...both }).value, false);
});

test('each endpoint refuses the other service, an unknown one and a label it did not issue', () => {
  assert.deepEqual(validateGeneralLogistics({ ...general, service: SERVICE.id }).errors, ['service']);
  assert.deepEqual(validateRouteAssessment({ ...general }).errors, ['service']);
  for (const service of ['dried-cassava-chips', 'General Logistics Inquiry', '', undefined, 7]) {
    assert.deepEqual(validateGeneralLogistics({ ...general, service }).errors, ['service'], String(service));
  }
  // A service name sent by the buyer is dropped: the record's name is the server's.
  assert.equal('serviceName' in validateGeneralLogistics({ ...general, serviceName: 'Anything' }).value, false);
});

// The cargo program for fulfillment companies: partner-level aggregates only (no free text), the partner's own contact.
test('cargo program: amounts as numbers (a decimal comma read), choices by id, the partner contact; nothing else in the value', () => {
  const result = validateCommerceCargo(cargoRequest);
  assert.equal(result.ok, true);
  assert.deepEqual(result.value, {
    idempotencyKey: cargoRequest.idempotencyKey,
    locale: 'vi',
    service: 'commerce-cargo-assessment',
    source: 'commerce_cargo',
    skus: 120,
    monthlyKg: 800,
    monthlyCbm: 4.5,
    frequency: 'weekly',
    origin: 'vietnam',
    destination: 'north-america',
    contact: { company: 'Fulfillment Co', email: 'ops@fulfillment.example', name: 'Lan', phone: '+84 28 1234 5678' },
    consentVersion: CONSENT_VERSION,
    context: { page: '/vi/logistics/commerce-cargo', landingPage: '/vi', referrer: 'https://www.google.com', utm: { source: 'google', medium: '', campaign: '' } },
  });
  // JSON numbers too; CBM may be left out.
  const numbers = validateCommerceCargo({ ...cargoRequest, skus: 3, monthlyKg: 50, monthlyCbm: '' });
  assert.deepEqual([numbers.value.skus, numbers.value.monthlyKg, numbers.value.monthlyCbm], [3, 50, null]);
});

test('cargo program: seller data is refused, at the top level or in the contact, never kept or silently dropped', () => {
  for (const addition of sellerAdditions) {
    const result = validateCommerceCargo({ ...cargoRequest, ...addition });
    assert.equal(result.ok, false, JSON.stringify(addition));
    assert.ok(result.errors.includes('unexpected'), JSON.stringify(addition));
    assert.ok(!JSON.stringify(result).includes(SELLER));
  }
  // A list or text where a number or a choice belongs is that field's error, never a name read as a value.
  const words = validateCommerceCargo({ ...cargoRequest, skus: `120 SKUs of ${SELLER}`, monthlyKg: [800], origin: SELLER, destination: 'Hanoi', frequency: {} });
  assert.deepEqual(words, { ok: false, errors: ['skus', 'monthlyKg', 'frequency', 'origin', 'destination'] });
  // Out of range, not whole, or a prototype key.
  const bounds = validateCommerceCargo({ ...cargoRequest, skus: '0', monthlyKg: '1.5', monthlyCbm: '100001', destination: 'toString' });
  assert.deepEqual(bounds.errors, ['skus', 'monthlyKg', 'monthlyCbm', 'destination']);
});

test('cargo program: its own service id only; the shipment contracts do not take it, nor it theirs', () => {
  assert.deepEqual(validateCommerceCargo({ ...cargoRequest, service: GENERAL_LOGISTICS.id }).errors, ['service']);
  assert.ok(validateCommerceCargo({ ...assessment, service: 'commerce-cargo-assessment' }).errors.includes('unexpected'));
  assert.ok(validateGeneralLogistics(cargoRequest).errors.includes('service'));
  assert.equal(validateCommerceCargo({ ...cargoRequest, website: 'x' }).spam, true);
  assert.deepEqual(validateCommerceCargo(null).errors, ['service', 'skus', 'monthlyKg', 'frequency', 'origin', 'destination', 'contact.company', 'contact.email', 'consent.contact', 'idempotencyKey']);
});
