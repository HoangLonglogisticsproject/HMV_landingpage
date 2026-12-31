// Analytics port: events are appended to window.dataLayer and stay in the page. No Google tag or Tag Manager is installed, so
// nothing reads them and nothing reaches GA4 yet (docs/architecture/ANALYTICS.md: what is ready and what HMV must provide).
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
  // The season's event on the homepage (features/gift-parcels/HomeEvent.jsx), `role`: which of its two ways into the check. Not a lead.
  home_event_click: ['role', 'locale'],
  // A call to action that takes the buyer to the page's Quick RFQ (not a lead); `source`: its place (features/inquiries/RfqButton).
  // The calls to action that open the Trade Desk are counted by trade_desk_open.
  home_supply_plan_click: ['source', 'locale'],
  // An accepted inquiry of either lane; `source` is set by the Quick RFQ.
  generate_lead: ['product', 'locale', 'route', 'source', 'category'],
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
}
