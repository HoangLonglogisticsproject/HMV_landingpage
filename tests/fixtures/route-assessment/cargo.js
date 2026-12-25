import { CONSENT_VERSION } from '../../../src/features/inquiries/consentText.js';

// A complete assessment request of the cargo program for fulfillment companies, as the form sends it (amounts as typed).
export const cargoRequest = {
  idempotencyKey: '5d2c8e10-3a4b-4c6d-9e8f-1a2b3c4d5e6f',
  locale: 'vi',
  service: 'commerce-cargo-assessment',
  source: 'commerce_cargo',
  skus: '120',
  monthlyKg: '800',
  monthlyCbm: '4,5',
  frequency: 'weekly',
  origin: 'vietnam',
  destination: 'north-america',
  contact: { company: 'Fulfillment Co', email: 'Ops@Fulfillment.example', name: 'Lan', phone: '+84 28 1234 5678' },
  consent: { contact: true, version: CONSENT_VERSION },
  context: { page: '/vi/logistics/commerce-cargo', landingPage: '/vi', referrer: 'https://www.google.com/search?q=x', utm: { source: 'google' } },
  website: '',
};

// What a fulfillment partner could add about its sellers: names, contacts, a list, free text.
export const SELLER = 'Nguyen Van A';
export const sellerAdditions = [
  { sellers: [{ name: SELLER, email: 'seller@example.com', phone: '+84 90 000 0000' }] },
  { notes: `Main seller: ${SELLER}, seller@example.com` },
  { cargo: `Parcels of ${SELLER}` },
  { description: SELLER },
  { sellerName: SELLER },
  { contact: { company: 'Fulfillment Co', email: 'ops@fulfillment.example', sellerName: SELLER, sellerEmail: 'seller@example.com' } },
];
