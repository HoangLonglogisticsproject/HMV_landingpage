import { GENERAL_LOGISTICS, SERVICE, validateGeneralLogistics, validateRouteAssessment } from '@/features/route-assessment/validation';
import { createInquiryService } from './service';

// Shipment inquiries of two services: the Vietnam–Cambodia consolidation route assessment behind POST /api/route-assessment
// and the general logistics inquiry behind POST /api/logistics-inquiry. Each is the inquiry service with its own validation
// and record, through the delivery adapter the Trade Desk uses (no new configuration). Both records carry `service`, which
// routes them to the logistics sheet and its Telegram channel (sheets.js, telegram.js); the service's name tells them apart there.

/**
 * The record a delivery adapter receives, in the shape of a Trade Desk record (service.js toRecord), so the webhook
 * keeps one format: `product` names the service where a commodity inquiry names its product, the cargo and the
 * frequency are labelled requirements, and `source` adds the call to action (`cta`) to the visit context. `service`
 * says the same explicitly; n8n routes on `service.id` to the Consol pipeline and its own sheet
 * (docs/inbound/TRADE_DESK_DELIVERY.md).
 */
const shipmentRecord = service => (value, { reference, createdAt }) => {
  const requirements = [
    { key: 'cargo', label: 'Cargo description', value: value.cargo },
    { key: 'frequency', label: 'Expected frequency', value: value.frequency },
  ].filter(r => r.value);
  return {
    reference,
    createdAt,
    locale: value.locale,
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
    // Submitting requires the contact-consent checkbox: its timestamp is the submission's.
    consent: { contactAcceptedAt: createdAt },
  };
};

export const routeAssessmentRecord = shipmentRecord(SERVICE);
const generalLogisticsRecord = shipmentRecord(GENERAL_LOGISTICS);

/**
 * The service of one shipment endpoint for `adapter` (deliveryAdapterFromEnv). The CMS ingestion contract takes commodity
 * inquiries only, so with the CMS adapter a shipment inquiry is not accepted (503): the form then offers the email draft
 * where a commercial address is configured, and nothing is lost silently. The webhook, the sheet and the local log adapter take it.
 */
const shipmentService = (validate, record) => (adapter, options = {}) =>
  createInquiryService({ ...options, adapter: adapter?.name === 'cms' ? null : adapter, validate, record });

export const createRouteAssessmentService = shipmentService(validateRouteAssessment, routeAssessmentRecord);
export const createGeneralLogisticsService = shipmentService(validateGeneralLogistics, generalLogisticsRecord);
