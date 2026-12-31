import { MARKETS, NEEDS } from '@/data/logistics/freight';
import { CARGO_CHOICES, COMMERCE_CARGO, GENERAL_LOGISTICS, SERVICE, validateCommerceCargo, validateGeneralLogistics, validateRouteAssessment } from '@/features/route-assessment/validation';
import { consentRecord } from '@/features/inquiries/messaging';
import { deliveryAdapterFromEnv } from './adapters';
import { createInquiryService } from './service';

// Shipment inquiries of three services: the Vietnam–Cambodia consolidation route assessment behind POST /api/route-assessment,
// the general logistics inquiry behind POST /api/logistics-inquiry and HMV Global Commerce Network's assessment behind POST
// /api/commerce-cargo. Each is the inquiry service with its own validation
// and record, through the delivery adapter the Trade Desk uses (no new configuration). Every record carries `service`, which
// routes them to the logistics sheet and its Telegram channel (sheets.js, telegram.js); the service's name tells them apart there.

/**
 * The record a delivery adapter receives, in the shape of a Trade Desk record (service.js toRecord), so the webhook
 * keeps one format: `product` names the service where a commodity inquiry names its product, the cargo and the
 * frequency are labelled requirements, and `source` adds the call to action (`cta`) to the visit context. `service`
 * says the same explicitly; n8n routes on `service.id` to the Consol pipeline and its own sheet
 * (docs/inbound/TRADE_DESK_DELIVERY.md).
 */
const shipmentRecord = service => (value, { reference, createdAt, recordType = 'PRODUCTION' }) => {
  const requirements = [
    { key: 'cargo', label: 'Cargo description', value: value.cargo },
    { key: 'frequency', label: 'Expected frequency', value: value.frequency },
  ].filter(r => r.value);
  return {
    reference,
    createdAt,
    recordType,
    locale: value.locale,
    kind: 'logistics',
    product: { id: service.id, name: service.name },
    service: { id: service.id, name: service.name },
    origin: value.origin,
    destination: value.destination,
    volume: value.volume,
    application: '',
    transport: '',
    requirements,
    notes: value.notes,
    contact: value.contact,
    source: { ...value.context, cta: value.source },
    consent: consentRecord(value.contact, createdAt, { version: value.consentVersion, locale: value.locale, service: service.id }),
  };
};

export const routeAssessmentRecord = shipmentRecord(SERVICE);

/**
 * A general logistics inquiry's record. What the customer needs and the market follow the service's name, in the one column every logistics
 * sheet has, so that Sales tells transit from freight, and one lane from another, without opening the row. The sheet
 * and the channel come from the service's id; `service.need`, one of the list or absent, says which request it is (classification.js).
 */
const generalLogisticsRecord = (value, meta) => {
  const need = NEEDS[value.need]?.en ?? '';
  const market = MARKETS[value.market]?.en ?? '';
  const service = { ...GENERAL_LOGISTICS, name: [GENERAL_LOGISTICS.name, need, market].filter(Boolean).join(' · ') };
  const record = shipmentRecord(service)(value, meta);
  return { ...record, ...(need && { service: { ...record.service, need: value.need } }), transport: need, requirements: [...record.requirements, ...(market ? [{ key: 'market', label: 'Market', value: market }] : [])] };
};

/**
 * An HMV Global Commerce Network assessment as a shipment record, written by the server from the validated aggregates only: the partner's
 * SKUs, kilograms and CBM a month, the frequency and the lane by name. No text of the request but the partner's own contact
 * reaches the record, so none reaches the sheet's Raw Payload or the notification.
 */
export const commerceCargoRecord = (value, meta) => {
  const name = field => CARGO_CHOICES[field][value[field]].en;
  return shipmentRecord(COMMERCE_CARGO)({
    ...value,
    origin: name('origin'),
    destination: name('destination'),
    volume: [`${value.monthlyKg} kg/month`, value.monthlyCbm && `${value.monthlyCbm} CBM/month`].filter(Boolean).join(', '),
    cargo: `Fulfillment parcels, ${value.skus} SKUs (partner aggregate)`,
    frequency: name('frequency'),
    notes: '',
  }, meta);
};

/**
 * The service of one shipment endpoint for `adapter` (deliveryAdapterFromEnv). The CMS ingestion contract takes commodity
 * inquiries only, so with the CMS adapter a shipment inquiry is not accepted (503): the form then offers the email draft
 * where a commercial address is configured, and nothing is lost silently. The webhook, the sheet and the local log adapter take it.
 */
const shipmentService = (validate, record) => (adapter, options = {}) =>
  createInquiryService({ ...options, adapter: adapter?.name === 'cms' ? null : adapter, validate, record });

/**
 * The delivery modes (INQUIRY_DELIVERY) that may carry a general logistics inquiry: the direct Google Sheets delivery, and the
 * local `log` mode (which deliveryAdapterFromEnv refuses in production). The webhook of the retired n8n workflow routes by
 * `service.id` and would send this service to the agricultural pipeline, and the CMS takes commodity inquiries only: with
 * any other mode the endpoint has no adapter and answers 503 (fail closed), never an incorrect CRM. The mode is read from the
 * configuration, not from the adapter's name: `sheets+webhook` builds a failover adapter that is also named `sheets`.
 */
const LOGISTICS_MODES = new Set(['sheets', 'log']);

/** The adapter of the general logistics endpoint for `env`, or null (503) when its delivery mode may not carry it. */
export const logisticsAdapterFromEnv = env => (LOGISTICS_MODES.has(env.INQUIRY_DELIVERY) ? deliveryAdapterFromEnv(env) : null);

export const createRouteAssessmentService = shipmentService(validateRouteAssessment, routeAssessmentRecord);
export const createGeneralLogisticsService = shipmentService(validateGeneralLogistics, generalLogisticsRecord);
export const createCommerceCargoService = shipmentService(validateCommerceCargo, commerceCargoRecord);
