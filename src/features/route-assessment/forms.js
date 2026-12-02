import { GENERAL_LOGISTICS, SERVICE, validateGeneralLogistics, validateRouteAssessment } from './validation';

// The two configurations of the shipment form (RouteAssessmentForm): which service it is for, which endpoint takes it, how
// it is validated, and its analytics `route` (`trackSource`: the call to action's slug is reported with the lead too).
export const ENDPOINT = '/api/route-assessment';
export const FORMS = {
  consolidation: { service: SERVICE, endpoint: ENDPOINT, validate: validateRouteAssessment, route: 'route_assessment' },
  general: { service: GENERAL_LOGISTICS, endpoint: '/api/logistics-inquiry', validate: validateGeneralLogistics, route: 'general_logistics_inquiry', trackSource: true },
};
