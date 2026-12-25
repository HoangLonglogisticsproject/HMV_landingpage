import { CONSENT_VERSION } from '../../../src/features/inquiries/consentText.js';

// A complete route assessment, as the form sends it.
export const assessment = {
  idempotencyKey: '7c1e2a90-4b5d-4c3e-8f21-0a9b8c7d6e5f',
  locale: 'vi',
  service: 'vietnam-cambodia-consolidation',
  source: 'vi_route_assessment',
  origin: ' Bình Dương, Việt Nam ',
  destination: 'Phnom Penh, Campuchia',
  cargo: 'Linh kiện điện tử, 4 pallet',
  volume: '2.5 CBM, 900 kg',
  frequency: '',
  notes: '',
  contact: { company: 'Factory Co', email: 'Buyer@Example.com', name: '', phone: '+84 28 1234 5678' },
  consent: { contact: true, version: CONSENT_VERSION },
  context: { page: '/vi/logistics/vietnam-cambodia-consolidation?x=1', landingPage: '/vi', referrer: 'https://www.google.com/search?q=x', utm: { source: 'google' } },
  website: '',
};
