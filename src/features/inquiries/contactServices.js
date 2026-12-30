import { CARGO_CHOICES, COMMERCE_CARGO, GENERAL_LOGISTICS, validateCommerceCargo, validateGeneralLogistics } from '@/features/route-assessment/validation';
import { SOURCING_CATEGORIES, VOLUME_UNITS, defaultUnit, unitsFor } from '@/features/trade-desk/rules';
import { LIMITS, validateInquiry } from '@/features/trade-desk/validation';
import { products } from '@/data/hmv';
import { FREIGHT, MARKETS, NEEDS, QUOTE_SOURCES } from '@/data/logistics/freight';

// The four services of the Contact form (CommercialInquiry.jsx), one per HMV brand: the few questions each needs, the endpoint that
// takes it and the request it makes. The contracts are the endpoints' own, unchanged: a question marked optional here is
// optional there, and a required one is checked here whatever the endpoint accepts. Analytics gets the ids of `lead` only.
//
// A question: `name` in the form (and in the copy), `at` the request field it answers when that differs (what a 400 names),
// `kind` (text by default), `options(lang)` of a select, `wide` across both columns. `draft`: the same answers for an email
// (inquiry.js), in English as the records are; HMV Global Commerce Network has none, as on its own page: a draft could carry sellers' data.

const namesOf = choices => lang => Object.entries(choices).map(([id, name]) => [id, name[lang]]);
const digits = { inputMode: 'numeric', maxLength: 9 };
const destination = { name: 'destination', required: true, maxLength: LIMITS.destination };
const inEnglish = ({ quantity: amount, unit }) => (amount.trim() ? `${amount.trim()} ${VOLUME_UNITS[unit].en}` : '');
const quantity = { name: 'quantity', at: 'volume.amount', kind: 'quantity', wide: true };

/** @type {Record<string, { brand: string, service?: string, endpoint?: string, validate: (request: any) => any, questions: any[], request: (v: any) => object, draft?: (v: any) => object, lead: (v: any) => object }>} */
export const SERVICES = {
  agriculture: {
    brand: 'agri-trade',
    validate: validateInquiry,
    questions: [
      { name: 'product', kind: 'select', required: true, options: lang => products.map(p => [p.id, p[lang]]) },
      // Not required by the endpoint: no export offer can be prepared without the market (the Quick RFQ asks it too).
      destination,
      quantity,
      { name: 'notes', kind: 'area', wide: true, maxLength: LIMITS.notes },
    ],
    request: v => ({ product: v.product, destination: v.destination, volume: volumeOf('agriculture', v), notes: v.notes }),
    draft: v => ({ product: products.find(p => p.id === v.product)?.en ?? '', destination: v.destination, volume: inEnglish(v), message: v.notes }),
    lead: v => ({ product: v.product, route: 'rfq' }),
  },
  logistics: {
    brand: 'border-trade',
    service: GENERAL_LOGISTICS.id,
    endpoint: '/api/logistics-inquiry',
    validate: validateGeneralLogistics,
    questions: [
      // Not required by the endpoint: without it Sales cannot tell transit from freight, and "not sure" is an answer.
      ...(FREIGHT.on ? [{ name: 'need', kind: 'select', required: true, options: namesOf(NEEDS) }, { name: 'market', kind: 'select', options: namesOf(MARKETS) }] : []),
      { name: 'origin', required: true, maxLength: 120 },
      destination,
      { name: 'cargo', kind: 'area', required: true, wide: true, maxLength: 500 },
      { name: 'load', at: 'volume', required: true, wide: true, maxLength: 120 },
    ],
    request: v => ({ need: v.need, market: v.market, origin: v.origin, destination: v.destination, cargo: v.cargo, volume: v.load }),
    draft: v => ({
      product: GENERAL_LOGISTICS.name,
      destination: v.destination,
      volume: v.load,
      requirements: [['Service needed', NEEDS[v.need]?.en ?? ''], ['Market', MARKETS[v.market]?.en ?? ''], ['Origin', v.origin], ['Cargo', v.cargo]],
      message: '',
    }),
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
    draft: v => ({ product: `${v.description} · ${SOURCING_CATEGORIES[v.category].en}`, destination: v.destination, volume: inEnglish(v), message: '' }),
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

/** The quantity as shown and sent: in the usual unit until an amount is typed or a unit chosen (then `unit` is set: fitQuantity). */
export const volumeOf = (id, { product, quantity: amount, unit }) => ({ amount, unit: unit || (id === 'sourcing' ? 'mt' : defaultUnit(product)) });

/**
 * The answers once the service or the product has changed. An amount means nothing without its unit: when that unit is not
 * offered any more both go, never the amount alone into another unit, and `dropped` is what to ask the buyer again.
 */
export function fitQuantity(id, values) {
  const asked = SERVICES[id].questions.includes(quantity);
  if (!asked || !values.unit || unitsOf(id, values).includes(values.unit)) return { values, dropped: null };
  return { values: { ...values, quantity: '', unit: '' }, dropped: values.quantity.trim() ? { amount: values.quantity.trim(), unit: values.unit } : null };
}

/** The answers to a service's own questions, to come back to: the unit with its amount, or neither. */
export const answersOf = (id, values) => Object.fromEntries(SERVICES[id].questions.flatMap(q => (q === quantity ? ['quantity', 'unit'] : [q.name])).map(name => [name, values[name]]));

/** The call to action a request is counted under: the page whose link opened a freight quotation, or this form. */
export const sourceOf = (id, from) => (id === 'logistics' && from ? QUOTE_SOURCES[from] : `contact_${id}`);

/** The request without its contact, consents and visit: `service` and `source` only where the endpoint has them. */
export function requestOf(id, values, from) {
  const { service, request } = SERVICES[id];
  return { ...(service && { service, source: sourceOf(id, from) }), ...request(values) };
}
