// Analytics port: events are appended to window.dataLayer and stay in the page. They reach GA4 or Meta only once HMV has set an ID and the
// visitor has agreed (next/Measurement.tsx); today no ID is set, so nothing leaves the page (docs/architecture/ANALYTICS.md).
// No personal data can pass: only the events and parameter names listed here, and only categorical values (lowercase slugs that
// start with a letter). Emails, phone numbers, names and free text are dropped here; the callers pass ids and constants, never
// what a visitor typed.
const EVENTS = {
  trade_desk_open: ['source', 'product', 'locale'],
  // A sourcing request outside the catalogue: `product` is the slug 'non-catalog' and `category` the product group's id
  // (features/trade-desk/rules.js SOURCING_CATEGORIES), never the buyer's description.
  trade_product_selected: ['product', 'source', 'category'],
  // A typed product the catalogue does not know: counted, its words never sent.
  trade_product_unlisted: ['source', 'locale'],
  trade_destination_completed: ['product'],
  trade_volume_completed: ['product'],
  trade_route_rfq: ['product'],
  trade_route_discovery: ['product', 'category'],
  trade_contact_start: ['product', 'route', 'category'],
  // The Quick RFQ (features/inquiries/QuickRfq.jsx): `step` is 'requirement' | 'contact'; `reason` the kind of failure.
  quick_rfq_start: ['product', 'locale', 'step'],
  quick_rfq_requirement_complete: ['product', 'locale', 'step'],
  quick_rfq_contact_start: ['product', 'locale', 'step'],
  quick_rfq_submit: ['product', 'locale', 'step'],
  quick_rfq_success: ['product', 'locale'],
  quick_rfq_error: ['product', 'locale', 'step', 'reason'],
  // The gift parcel page (features/gift-parcels): a check, a prepared text, a copied one. None is a request HMV received (generate_lead is).
  gift_check: ['destination', 'role', 'outcome', 'locale'],
  gift_draft: ['destination', 'role', 'locale'],
  gift_copy: ['destination', 'role', 'locale'],
  // The gift campaign, in the order of its funnel. `campaign_view`: at least half of it was on the screen, once per page; `campaign_click`:
  // `source` is the place of the link, `way` the parcel's direction where the homepage asks it ('out' from Vietnam, 'in' to it); `destination_select`: the code of the country at
  // the other end, or 'other', never what was typed; `form_start`: the first answer in a form. None is a lead: only the server's acceptance is (trackLead).
  campaign_view: ['campaign', 'locale'],
  campaign_click: ['campaign', 'source', 'destination', 'way', 'locale'],
  destination_select: ['destination', 'source', 'locale'],
  form_start: ['product', 'locale'],
  // The two-way parcel journey (features/parcels), in the order of its funnel; `country`: the one at the other end, never a place in it. What HMV
  // answers about a parcel (`outcome`: 'priced' | 'confirm' | 'route' | 'stopped'), the package, each service added or taken out again. Then one of two, never
  // both: `parcel_registration`, a customer completed their order by themselves, which is no lead; or a request HMV has to price, which is one
  // (generate_lead). There is no payment yet, so no event of one.
  parcel_price_view: ['way', 'country', 'outcome', 'locale'],
  parcel_package_select: ['way', 'country', 'package', 'locale'],
  parcel_service_add: ['way', 'country', 'service', 'locale'],
  parcel_service_remove: ['way', 'country', 'service', 'locale'],
  parcel_registration: ['way', 'country', 'package', 'locale'],
  // A call to action that takes the buyer to the page's Quick RFQ (not a lead); `source`: its place (features/inquiries/RfqButton).
  // The calls to action that open the Trade Desk are counted by trade_desk_open.
  home_supply_plan_click: ['source', 'locale'],
  // An accepted inquiry of either lane; `source` is set by the Quick RFQ.
  generate_lead: ['product', 'locale', 'route', 'source', 'category', 'destination', 'role', 'campaign', 'way', 'country'],
  // A customer asks where a parcel is (features/parcel-status): HMV has the question. Service to a customer, never a lead.
  parcel_status_request: ['locale'],
  // HMV Global AgriTrade's imports (features/agri-imports): interest shown on the page, never a lead. `product` is the application's id
  // once one is open, `status` the choice made: 'non' | 'gm' | 'unknown'.
  import_open: ['market', 'product', 'role', 'locale'],
  import_status: ['market', 'product', 'role', 'status', 'locale'],
  import_print: ['market', 'product', 'role', 'locale'],
};
const CATEGORY = /^[a-z][a-z0-9_-]{0,39}$/;

/** @param {keyof typeof EVENTS} event @param {Record<string, unknown>} [params] */
export function track(event, params = {}) {
  const keys = EVENTS[event];
  if (!keys || typeof window === 'undefined') return;
  const safe = {};
  for (const key of keys) {
    const value = params[key];
    if (typeof value === 'string' && CATEGORY.test(value)) safe[key] = value;
  }
  if (!window.dataLayer) window.dataLayer = [];
  window.dataLayer.push({ event, ...safe });
  listener?.(event, safe);
}

/** @type {((event: string, params: Record<string, string>) => void) | null} */
let listener = null;
/** Hands every later event, already filtered, to the measurement the visitor agreed to (next/Measurement.tsx); returns how to stop. */
export function onTrack(listen) {
  listener = listen;
  return () => { listener = null; };
}

/** An inquiry's reference, or the registration code of a parcel (`HMV-P-…`). */
const REFERENCE = /^HMV-(P-)?\d{4}-[A-Z0-9]{6}$/;
/** References already counted in this tab: a request sent again after a lost answer is one lead. */
const counted = new Set();

/**
 * Counts what the server accepted with a reference, never a TEST record, once per reference. The reference itself goes nowhere.
 * @param {keyof typeof EVENTS} event @param {{ reference?: string, test?: boolean } | null} accepted the server's answer @param {Record<string, unknown>} params
 */
export function trackAccepted(event, accepted, params) {
  if (!accepted || accepted.test || !REFERENCE.test(accepted.reference ?? '') || counted.has(accepted.reference)) return;
  counted.add(accepted.reference);
  track(event, params);
}
/** Counts a lead. @param {{ reference?: string, test?: boolean } | null} accepted @param {Record<string, unknown>} params */
export const trackLead = (accepted, params) => trackAccepted('generate_lead', accepted, params);
