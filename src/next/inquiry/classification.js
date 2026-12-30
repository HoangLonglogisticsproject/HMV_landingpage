// What an inquiry is, for the people who work on it: the lead group (which of the two sheets and Telegram channels takes it),
// the HMV brand, the service and the type of request. Derived from the contract the server validated (the service of a
// shipment form, a catalogue product, a sourcing request), never from the page or the campaign: a lead without attribution,
// or from an unknown page, is classified all the same. Derived when it is needed and never stored in the record, so the
// webhook body and the comparison of a reused idempotency key stay as they were; the Raw Payload cell adds it (sheets.js).
//
// Plain relative imports only, here and in sheets.js: scripts/check-inquiry-sheet.mjs runs them in Node without the bundler.
// The brand names are those of data/ecosystem/architecture.js (checked by a test).

import { PRODUCT_SLUG_VI } from '../../i18n/routes.js';
import { hasOwn } from '../../lib/own.js';

const lead = (leadGroup, brand, serviceCategory, inquiryType) => ({ leadGroup, brand, serviceCategory, inquiryType });

/** The shipment forms, by the service id the server gives each (features/route-assessment/validation.js). */
const SERVICES = new Map([
  ['vietnam-cambodia-consolidation', lead('Logistics', 'HMV Border Trade', 'Vietnam–Cambodia Consolidation', 'Route Assessment')],
  // One form takes shipments and customs questions and does not ask which: the type says both rather than guess.
  ['general-logistics-inquiry', lead('Logistics', 'HMV Border Trade', 'Customs & Cross-border Operations', 'Shipment / Customs Inquiry')],
  ['commerce-cargo-assessment', lead('Logistics', 'HMV Commerce Network', 'B2B Cargo & Fulfillment Network', 'Partnership')],
  // For individuals: a service of the brand of customs and freight (the owner, 2026-12-31), never HMV Commerce Network's B2B cargo.
  ['gift-parcel-review', lead('Logistics', 'HMV Global Logistics', 'International Gift Parcels', 'Gift Parcel Review')],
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
