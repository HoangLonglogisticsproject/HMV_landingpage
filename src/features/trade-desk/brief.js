// The buyer's requirement: the state the Trade Desk conversation fills, and the source of truth for the summary, the
// route and the inquiry. The desk asks three things, product, destination and volume; nothing else is asked, inferred
// or filled in. Pure functions only.
import { SOURCING_CATEGORIES, VOLUME_UNITS, defaultUnit, productById, unitsFor } from './rules';
import { withMessaging } from '@/features/inquiries/messaging';
import { LIMITS, isAmount } from './validation';

/**
 * The volume an opener carries: its amount and its unit are one answer, kept together or not at all. A unit this product and
 * page offer keeps its amount ("50 kg / week" stays 50 kg / week); any other unit, or none, cannot carry the amount to
 * another one: the amount is dropped, the page's own unit is selected and the buyer is asked again. A quantity is never
 * converted and never read in another unit ("50 kg / week" is never 50 containers).
 */
function carriedVolume(volume, product, segment) {
  const amount = typeof volume?.amount === 'string' && isAmount(volume.amount) ? volume.amount.trim() : '';
  if (amount && unitsFor(product, segment).includes(volume?.unit)) return { amount, unit: volume.unit };
  return { amount: '', unit: defaultUnit(product, segment) };
}

/** DOM id of a desk control: shared by the conversation and the desk's focus handling. */
export const fieldId = (uid, key) => `${uid}-${key}`;

/**
 * @param {{ product?: string | null, notes?: string, destination?: string, volume?: { amount?: string, unit?: string } }} [start]
 * `notes`: the buyer's own words naming the product, when they typed them; they reach HMV as the inquiry's notes.
 * `destination` and `volume`: answers an opener already asked (the Quick RFQ); only what the desk's own answers would
 * accept is kept, anything else is asked again. `segment`: the buyer segment of the page the desk was opened on (golden
 * passion fruit's), which chooses the unit the volume starts with.
 */
export function emptyBrief({ product = null, notes = '', destination = '', volume = undefined, segment = undefined } = {}) {
  const known = productById(product) ? product : null;
  const place = typeof destination === 'string' ? destination.trim() : '';
  return {
    product: known,
    // A sourcing request for a product outside the catalogue: { description, category } once the buyer has described it.
    sourcing: null,
    destination: place.length <= LIMITS.destination ? place : '',
    volume: carriedVolume(volume, known, segment),
    notes,
  };
}

const filled = value => String(value ?? '').trim() !== '';

/**
 * Product, destination and volume are known: enough to open a commercial inquiry for quotation. Never for a sourcing
 * request: HMV first reviews whether it can source the product.
 */
export const isRfqReady = brief => !brief.sourcing && Boolean(brief.product) && filled(brief.destination) && filled(brief.volume.amount);

/**
 * Who continues with the buyer: HMV Sales ('rfq') for a ready requirement, HMV Customer Service ('discovery')
 * otherwise. The CMS derives the same route from what it stores.
 */
export const routeOf = brief => (isRfqReady(brief) ? 'rfq' : 'discovery');

/**
 * Where the conversation is: the next question, or the route decision once ready or while the buyer is exploring.
 * `sourcing`: the buyer chose to describe a product outside the catalogue and has not yet. A sourcing request needs its
 * destination (the commercial team cannot assess it without one); its volume may be skipped.
 */
export function stageOf(brief, { exploring, sourcing = false }) {
  if (brief.sourcing) {
    if (!filled(brief.destination)) return 'destination';
    return exploring || filled(brief.volume.amount) ? 'decision' : 'volume';
  }
  if (!brief.product) return sourcing ? 'sourcing' : 'product';
  if (exploring || isRfqReady(brief)) return 'decision';
  return filled(brief.destination) ? 'volume' : 'destination';
}

/** The requirement in the buyer's language; '' for what is not known yet. */
export function summarize(brief, lang) {
  const sourced = brief.sourcing && `${brief.sourcing.description} · ${SOURCING_CATEGORIES[brief.sourcing.category][lang]}`;
  return {
    product: sourced || (productById(brief.product)?.[lang] ?? ''),
    destination: brief.destination.trim(),
    volume: filled(brief.volume.amount) ? `${brief.volume.amount.trim()} ${VOLUME_UNITS[brief.volume.unit][lang]}` : '',
  };
}

/**
 * The inquiry sent to POST /api/inquiry, validated again there. The contract's application, transport and
 * requirements stay empty: the desk does not ask them, and nothing is filled in for them.
 */
export function toInquiry(brief, { contact, consent, messaging, locale, context, idempotencyKey, website = '' }) {
  const person = withMessaging(contact, consent, messaging);
  if (brief.sourcing) {
    // A sourcing request names no catalogue product; nothing product-specific is sent (validation.js checkSourcing).
    return {
      idempotencyKey,
      locale,
      kind: 'non-catalog',
      sourcing: { description: brief.sourcing.description, category: brief.sourcing.category },
      destination: brief.destination,
      volume: brief.volume,
      notes: '',
      ...person,
      context,
      website,
    };
  }
  return {
    idempotencyKey,
    locale,
    product: brief.product,
    destination: brief.destination,
    volume: brief.volume,
    application: '',
    transport: '',
    requirements: {},
    notes: brief.notes,
    ...person,
    context,
    website,
  };
}
