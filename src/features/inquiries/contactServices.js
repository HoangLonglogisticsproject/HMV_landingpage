import { CARGO_CHOICES, COMMERCE_CARGO, GENERAL_LOGISTICS, validateCommerceCargo, validateGeneralLogistics } from '@/features/route-assessment/validation';
import { SOURCING_CATEGORIES, VOLUME_UNITS, defaultUnit, unitsFor } from '@/features/trade-desk/rules';
import { LIMITS, validateInquiry } from '@/features/trade-desk/validation';
import { products } from '@/data/hmv';

// The four services of the Contact form (CommercialInquiry.jsx), one per HMV brand: the few questions each needs, the endpoint that
// takes it and the request it makes. The contracts are the endpoints' own, unchanged: a question marked optional here is
// optional there. Analytics gets the ids of `lead` only.
//
// A question: `name` in the form (and in the copy), `at` the request field it answers when that differs (what a 400 names),
// `kind` (text by default), `options(lang)` of a select, `wide` across both columns.

const namesOf = choices => lang => Object.entries(choices).map(([id, name]) => [id, name[lang]]);
const digits = { inputMode: 'numeric', maxLength: 9 };
const destination = { name: 'destination', required: true, maxLength: LIMITS.destination };
const quantity = { name: 'quantity', at: 'volume.amount', kind: 'quantity', wide: true };

/** @type {Record<string, { brand: string, service?: string, endpoint?: string, validate: (request: any) => any, questions: any[], request: (v: any) => object, lead: (v: any) => object }>} */
export const SERVICES = {
  agriculture: {
    brand: 'agri-trade',
    validate: validateInquiry,
    questions: [
      { name: 'product', kind: 'select', required: true, options: lang => products.map(p => [p.id, p[lang]]) },
      { ...destination, required: false },
      quantity,
      { name: 'notes', kind: 'area', wide: true, maxLength: LIMITS.notes },
    ],
    request: v => ({ product: v.product, destination: v.destination, volume: volumeOf('agriculture', v), notes: v.notes }),
    lead: v => ({ product: v.product, route: 'rfq' }),
  },
  logistics: {
    brand: 'border-trade',
    service: GENERAL_LOGISTICS.id,
    endpoint: '/api/logistics-inquiry',
    validate: validateGeneralLogistics,
    questions: [
      { name: 'origin', required: true, maxLength: 120 },
      destination,
      { name: 'cargo', kind: 'area', required: true, wide: true, maxLength: 500 },
      { name: 'load', at: 'volume', required: true, wide: true, maxLength: 120 },
    ],
    request: v => ({ origin: v.origin, destination: v.destination, cargo: v.cargo, volume: v.load }),
    lead: () => ({ product: GENERAL_LOGISTICS.id, route: 'general_logistics_inquiry' }),
  },
  sourcing: {
    brand: 'sourcing',
    validate: validateInquiry,
    questions: [
      { name: 'category', at: 'sourcing.category', kind: 'select', required: true, wide: true, options: namesOf(SOURCING_CATEGORIES) },
      { name: 'description', at: 'sourcing.description', kind: 'area', required: true, wide: true, maxLength: LIMITS['sourcing.description'] },
      { ...destination, wide: true },
      quantity,
    ],
    request: v => ({ kind: 'non-catalog', sourcing: { description: v.description, category: v.category }, destination: v.destination, volume: volumeOf('sourcing', v) }),
    lead: v => ({ product: 'non-catalog', category: v.category, route: 'rfq' }),
  },
  // Totals and choices only: the endpoint refuses any other key, so no seller's data can be sent.
  fulfillment: {
    brand: 'commerce-network',
    service: COMMERCE_CARGO.id,
    endpoint: '/api/commerce-cargo',
    validate: validateCommerceCargo,
    questions: [
      { name: 'skus', required: true, ...digits },
      { name: 'monthlyKg', required: true, ...digits },
      { name: 'cargoOrigin', at: 'origin', kind: 'select', required: true, options: namesOf(CARGO_CHOICES.origin) },
      { name: 'cargoDestination', at: 'destination', kind: 'select', required: true, options: namesOf(CARGO_CHOICES.destination) },
      { name: 'frequency', kind: 'select', required: true, wide: true, options: namesOf(CARGO_CHOICES.frequency) },
    ],
    request: v => ({ skus: v.skus, monthlyKg: v.monthlyKg, origin: v.cargoOrigin, destination: v.cargoDestination, frequency: v.frequency }),
    lead: () => ({ product: COMMERCE_CARGO.id, route: 'commerce_cargo_assessment' }),
  },
};

/** The units a quantity may be given in: the product's own, or every unit of the contract for a product to source. */
export const unitsOf = (id, { product }) => (id === 'sourcing' ? Object.keys(VOLUME_UNITS) : unitsFor(product));

/** The quantity as sent: a unit chosen for another product or service gives way to the usual one. */
export function volumeOf(id, values) {
  const usual = id === 'sourcing' ? 'mt' : defaultUnit(values.product);
  return { amount: values.quantity, unit: unitsOf(id, values).includes(values.unit) ? values.unit : usual };
}

/** The request without its contact, consents and visit: `service` and `source` only where the endpoint has them. */
export function requestOf(id, values) {
  const { service, request } = SERVICES[id];
  return { ...(service && { service, source: `contact_${id}` }), ...request(values) };
}
