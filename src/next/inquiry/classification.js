// What an inquiry is, for the people who work on it: the lead group (which of the two sheets and Telegram channels takes it),
// the HMV brand, the service and the type of request. Derived from the contract the server validated (the service of a
// shipment form, a catalogue product, a sourcing request), never from the page or the campaign: a lead without attribution,
// or from an unknown page, is classified all the same. Derived when it is needed and never stored in the record, so the
// webhook body and the comparison of a reused idempotency key stay as they were; the Raw Payload cell adds it (sheets.js).
//
// Plain relative imports only, here and in sheets.js: scripts/check-inquiry-sheet.mjs runs them in Node without the bundler.
// The brand names are those of data/ecosystem/architecture.js (checked by a test).

import { PRODUCT_SLUG_VI } from '../../i18n/routes.js';
import { hasOwn, own } from '../../lib/own.js';

/**
 * The brand as the sheet's `Brand` column and the message show it, by the name it had until 2026-12-31. The rules below keep that name as
 * their code, and the rows written before keep it as their value: a report over both periods joins them by this table
 * (docs/inbound/TRADE_DESK_DELIVERY.md, "Brand names").
 */
export const BRAND_LABELS = {
  'HMV AgriTrade': 'HMV Global AgriTrade',
  'HMV Border Trade': 'HMV Global Logistics',
  'HMV Sourcing': 'HMV Global Sourcing',
  'HMV Commerce Network': 'HMV Global Commerce Network',
};

const lead = (leadGroup, brand, serviceCategory, inquiryType) => ({ leadGroup, brand: own(BRAND_LABELS, brand) ?? brand, serviceCategory, inquiryType });

/** The shipment forms, by the service id the server gives each (features/route-assessment/validation.js). */
const SERVICES = new Map([
  ['vietnam-cambodia-consolidation', lead('Logistics', 'HMV Border Trade', 'Vietnam–Cambodia Consolidation', 'Route Assessment')],
  // A page opened before the form asked what is needed (or FREIGHT.on = false): the words that form's requests have always had.
  ['general-logistics-inquiry', lead('Logistics', 'HMV Border Trade', 'Customs & Cross-border Operations', 'Shipment / Customs Inquiry')],
  ['commerce-cargo-assessment', lead('Logistics', 'HMV Commerce Network', 'B2B Cargo & Fulfillment Network', 'Partnership')],
  // For individuals: a service of the brand of customs and freight (the owner, 2026-12-31), never HMV Commerce Network's B2B cargo.
  ['gift-parcel-review', lead('Logistics', 'HMV Global Logistics', 'International Gift Parcels', 'Gift Parcel Review')],
  // A customer who asks where a parcel is (features/parcel-status): for the logistics team, never a sales lead.
  ['parcel-status-request', lead('Logistics', 'HMV Global Logistics', 'Customer Support', 'Parcel Status Request')],
  // A parcel its customer registered without anyone's help (features/parcels). Prepared, not connected: no such record is sent to a sheet or a channel yet.
  ['parcel-registration', lead('Logistics', 'HMV Global Logistics', 'International Parcels', 'Parcel Registration')],
]);
/**
 * The same form where a person at HMV has to answer first (features/parcels/contract.js requestKind): `quotation`, with a price, on a way HMV supplies;
 * `route`, with whether it can take anything that way, which nobody has confirmed.
 */
const PARCEL_REQUESTS = new Map([
  ['quotation', lead('Logistics', 'HMV Global Logistics', 'International Parcels', 'Parcel Quotation')],
  ['route', lead('Logistics', 'HMV Global Logistics', 'International Parcels', 'Parcel Route Inquiry')],
]);
/** A general logistics inquiry by what the customer chose, checked against the list by the server (data/logistics/freight.js NEEDS). */
const LOGISTICS_NEEDS = new Map([
  ['sea', lead('Logistics', 'HMV Border Trade', 'Ocean Freight', 'Freight Quotation')],
  ['air', lead('Logistics', 'HMV Border Trade', 'Air Freight', 'Freight Quotation')],
  ['transit', lead('Logistics', 'HMV Border Trade', 'Transit Cargo', 'Transit Quotation')],
  ['customs', lead('Logistics', 'HMV Border Trade', 'Customs & Documents', 'Customs Advice')],
  // The customer asks HMV to advise and names no service, so none is named for them: Sales asks.
  ['unsure', lead('Logistics', 'HMV Border Trade', 'General Logistics', 'Consultation Request')],
]);
/**
 * A gift parcel on a lane without a confirmed schedule, or asked about with the short form: what the customer asked for, never a booking
 * (features/gift-parcels/contract.js, request.js). `route`: to a country without a lane, where HMV looks into the route first.
 */
const GIFT_REQUESTS = new Map([
  ['advice', lead('Logistics', 'HMV Global Logistics', 'International Gift Parcels', 'Gift Parcel Consultation')],
  ['quote', lead('Logistics', 'HMV Global Logistics', 'International Gift Parcels', 'Gift Parcel Quotation')],
  ['route', lead('Logistics', 'HMV Global Logistics', 'International Gift Parcels', 'Gift Parcel Route Inquiry')],
]);
/** HMV AgriTrade's imports, by the market the server validated (features/agri-imports/contract.js). */
const IMPORTS = new Map([['us', 'United States']]);
const importLead = ({ market, role }) => {
  if (!IMPORTS.has(market)) return UNCLASSIFIED;
  const type = role === 'supplier' ? 'Supplier Introduction' : 'Buyer Interest';
  return lead('Agricultural', 'HMV AgriTrade', `${IMPORTS.get(market)} Imports`, type);
};
/** Any product outside the catalogue, agricultural or not, is HMV Sourcing's (what the Contact and catalogue pages tell the buyer). */
const SOURCING = lead('Logistics', 'HMV Sourcing', 'Supplier Discovery', 'Sourcing Request');
/** The catalogue's raw materials (its group "Cassava & starch"); every other product is an agricultural product. */
const RAW_MATERIALS = new Set(['dried-cassava-chips', 'tapioca-starch']);

/** No rule above says whose it is: neither group and no brand is guessed, a person decides. */
const UNCLASSIFIED = lead('Unclassified', 'Unclassified', 'Unclassified', 'Manual Review');

/** @returns {{ leadGroup: 'Agricultural' | 'Logistics' | 'Unclassified', brand: string, serviceCategory: string, inquiryType: string }} */
export function classify(record) {
  if (record.service?.id === 'general-logistics-inquiry' && LOGISTICS_NEEDS.has(record.service.need)) return LOGISTICS_NEEDS.get(record.service.need);
  if (record.service?.id === 'gift-parcel-review' && GIFT_REQUESTS.has(record.service.request)) return GIFT_REQUESTS.get(record.service.request);
  if (record.service?.id === 'parcel-registration' && PARCEL_REQUESTS.has(record.service.request)) return PARCEL_REQUESTS.get(record.service.request);
  if (record.service) return SERVICES.get(record.service.id) ?? UNCLASSIFIED;
  if (record.kind === 'agri-import') return importLead(record);
  if (record.kind === 'non-catalog') return record.sourcing ? SOURCING : UNCLASSIFIED;
  if ((record.kind ?? 'catalog') !== 'catalog' || !hasOwn(PRODUCT_SLUG_VI, record.product?.id)) return UNCLASSIFIED;
  return lead('Agricultural', 'HMV AgriTrade', RAW_MATERIALS.has(record.product.id) ? 'Raw Materials' : 'Agricultural Products', 'RFQ');
}

export const isClassified = record => classify(record) !== UNCLASSIFIED;

/**
 * The configured destination of a record, the sheet's and the channel's alike: `leads` (agricultural) or `consol` (logistics).
 * An unclassified inquiry is never lost: it is stored where its form's fields fit (a shipment form's on the logistics sheet,
 * any other on the first), marked `Unclassified` / `Manual Review` there and `CHECK BY HAND` in the message. Where it is
 * stored is not a classification.
 */
export function destinationOf(record) {
  const { leadGroup } = classify(record);
  if (leadGroup === 'Unclassified') return record.service ? 'consol' : 'leads';
  return leadGroup === 'Logistics' ? 'consol' : 'leads';
}
