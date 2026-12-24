// @ts-check
import { test, expect } from '../support/e2e.js';

/**
 * Valid requests to the four real intake endpoints: each passes validation and stops at the delivery step, which has no adapter
 * in this environment (503; playwright.next.config.js). These are the only tests that send one, and a *.local-build spec is
 * never collected against a hosted preview, which may have a delivery. The data says TEST all the same. Refused requests are
 * tested beside their feature, accepted ones in tests/unit/next/inquiry/, and the forms against mocked answers.
 */
const TEST = 'TEST - ignore';
const common = { idempotencyKey: '7e570000-0000-4000-8000-000000000001', locale: 'en', contact: { company: 'HMV TEST', email: 'test@example.com' }, consent: { contact: true } };
const passionFruit = { ...common, product: 'passion-fruit', destination: TEST, volume: { amount: '5', unit: 'kg' } };
const cassava = { ...passionFruit, product: 'dried-cassava-chips', volume: { amount: '5', unit: 'mt_month' } };
const shipment = { ...common, origin: TEST, destination: TEST, cargo: TEST, volume: '3 CBM' };

const VALID = {
  '/api/inquiry': [
    // A product alone (discovery), then with its destination and every kind of volume.
    { ...common, product: 'passion-fruit', application: '', transport: '', requirements: {} },
    passionFruit,
    { ...passionFruit, volume: { amount: '50', unit: 'kg_week' } },
    { ...passionFruit, volume: { amount: '2', unit: 'containers' } },
    { ...passionFruit, volume: { amount: '10', unit: 'mt_month' } },
    { ...passionFruit, volume: { amount: '' } },
    cassava,
    { ...cassava, origin: 'cambodia', volume: { amount: '5000', unit: 'mt_month' } },
    // An optional field of the wrong type is dropped, not an error.
    { ...passionFruit, application: { toString: 1 }, transport: ['air'] },
    { ...passionFruit, application: 'constructor', transport: '__proto__', requirements: { toString: 1 } },
    { ...passionFruit, context: { page: { toString: 1 }, utm: { source: ['x'] } } },
    // A product outside the catalogue.
    { ...common, kind: 'non-catalog', destination: TEST, sourcing: { description: TEST, category: 'other-b2b' } },
  ],
  '/api/route-assessment': [{ ...shipment, service: 'vietnam-cambodia-consolidation', source: 'en_route_assessment' }],
  '/api/logistics-inquiry': [{ ...shipment, service: 'general-logistics-inquiry', source: 'contact_logistics' }],
  '/api/commerce-cargo': [
    { ...common, service: 'commerce-cargo-assessment', source: 'commerce_cargo', skus: 120, monthlyKg: 800, frequency: 'weekly', origin: 'vietnam', destination: 'europe' },
  ],
};

for (const [path, bodies] of Object.entries(VALID)) {
  test(`POST ${path}: a valid request passes validation and, without a delivery adapter, is refused with 503`, async ({ request }) => {
    for (const data of bodies) {
      const response = await request.post(path, { data });
      expect([response.status(), await response.json()], JSON.stringify(data)).toEqual([503, { error: 'unavailable' }]);
    }
  });
}
