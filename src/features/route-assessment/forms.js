import { CARGO_CHOICES, CARGO_FIELDS, COMMERCE_CARGO, GENERAL_LOGISTICS, SERVICE, validateCommerceCargo, validateGeneralLogistics, validateRouteAssessment } from './validation';

// The three configurations of the shipment form (RouteAssessmentForm): which service it is for, which endpoint takes it, how
// it is validated, and its analytics `route` (`trackSource`: the call to action's slug is reported with the lead too). HMV
// Commerce Network's has its own fields (aggregated volumes, `choices` as selects, no free text) and no email draft: a draft
// would be text the partner could add seller details to.
export const ENDPOINT = '/api/route-assessment';
export const FORMS = {
  consolidation: { service: SERVICE, endpoint: ENDPOINT, validate: validateRouteAssessment, route: 'route_assessment' },
  general: { service: GENERAL_LOGISTICS, endpoint: '/api/logistics-inquiry', validate: validateGeneralLogistics, route: 'general_logistics_inquiry', trackSource: true },
  cargo: {
    service: COMMERCE_CARGO,
    endpoint: '/api/commerce-cargo',
    validate: validateCommerceCargo,
    route: 'commerce_cargo_assessment',
    fields: CARGO_FIELDS,
    required: ['skus', 'monthlyKg', 'frequency', 'origin', 'destination'],
    choices: CARGO_CHOICES,
    emailDraft: false,
  },
};
