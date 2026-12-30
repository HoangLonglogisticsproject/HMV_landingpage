import { afterEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { assessment } from '../../../fixtures/route-assessment/assessment.js';
import { cargoRequest } from '../../../fixtures/route-assessment/cargo.js';
import { CONSENT_VERSION } from '@/features/inquiries/consentText.js';
import { architecture } from '@/data/ecosystem/architecture.js';
import { productCategories } from '@/data/productCategories.js';
import { products } from '@/data/hmv.js';
import { classify, destinationOf } from '@/next/inquiry/classification.js';
import { memoryAdapter } from '@/next/inquiry/adapters.js';
import { createCommerceCargoService, createGeneralLogisticsService, createRouteAssessmentService } from '@/next/inquiry/route-assessment.js';
import { createInquiryService } from '@/next/inquiry/service.js';
import { COLUMNS } from '@/next/inquiry/sheets.js';
import { leadMessage } from '@/next/inquiry/telegram.js';

// Every form of the site, sent through its own service, against the owner's table of lead groups and brands.

const context = { page: '/trade-solutions', landingPage: '/', referrer: 'https://www.linkedin.com', utm: { source: 'LinkedIn', medium: 'social', campaign: 'q1-sourcing' } };
const desk = {
  idempotencyKey: 'classification-key-1',
  locale: 'en',
  destination: 'United States',
  volume: { amount: '20', unit: 'mt' },
  contact: { company: 'ABC Trading Ltd.', email: 'buyer@example.com', name: 'Ann', phone: '+1 555 0100' },
  consent: { contact: true, version: CONSENT_VERSION },
};
const sourced = { ...desk, kind: 'non-catalog', sourcing: { description: 'Durian, frozen', category: 'fresh-produce' } };
const general = { ...assessment, service: 'general-logistics-inquiry', source: 'contact_logistics' };
const FORMS = [
  ['a catalogue product', createInquiryService, { ...desk, product: 'bananas' }, 'leads', ['Agricultural', 'HMV Global AgriTrade', 'Agricultural Products', 'RFQ']],
  ['a catalogue raw material', createInquiryService, { ...desk, product: 'tapioca-starch' }, 'leads', ['Agricultural', 'HMV Global AgriTrade', 'Raw Materials', 'RFQ']],
  ['a product outside the catalogue, agricultural too', createInquiryService, sourced, 'consol', ['Logistics', 'HMV Global Sourcing', 'Supplier Discovery', 'Sourcing Request']],
  ['a route assessment', createRouteAssessmentService, assessment, 'consol', ['Logistics', 'HMV Global Logistics', 'Vietnam–Cambodia Consolidation', 'Route Assessment']],
  ['an ocean freight quotation', createGeneralLogisticsService, { ...general, need: 'sea', market: 'us' }, 'consol', ['Logistics', 'HMV Global Logistics', 'Ocean Freight', 'Freight Quotation']],
  ['an air freight quotation', createGeneralLogisticsService, { ...general, need: 'air', market: 'korea' }, 'consol', ['Logistics', 'HMV Global Logistics', 'Air Freight', 'Freight Quotation']],
  ['cargo in transit', createGeneralLogisticsService, { ...general, need: 'transit', market: 'cambodia' }, 'consol', ['Logistics', 'HMV Global Logistics', 'Transit Cargo', 'Transit Quotation']],
  ['customs and documents', createGeneralLogisticsService, { ...general, need: 'customs' }, 'consol', ['Logistics', 'HMV Global Logistics', 'Customs & Documents', 'Customs Advice']],
  ['advice needed', createGeneralLogisticsService, { ...general, need: 'unsure', market: 'us' }, 'consol', ['Logistics', 'HMV Global Logistics', 'Customs & Cross-border Operations', 'Shipment / Customs Inquiry']],
  ['shipments and customs, from a page opened before the form asked', createGeneralLogisticsService, general, 'consol', ['Logistics', 'HMV Global Logistics', 'Customs & Cross-border Operations', 'Shipment / Customs Inquiry']],
  ['a partnership assessment', createCommerceCargoService, cargoRequest, 'consol', ['Logistics', 'HMV Global Commerce Network', 'B2B Cargo & Fulfillment Network', 'Partnership']],
];
const column = (record, header) => [...COLUMNS.values()].find(c => c.header === header).value(record, 'key');

async function recordOf(service, body) {
  const adapter = memoryAdapter();
  // The service's own adapter: each form is accepted and hands over one record.
  assert.equal((await (service === createInquiryService ? service({ adapter }) : service(adapter))(body)).status, 'accepted');
  return adapter.records[0];
}

afterEach(() => vi.restoreAllMocks());

test.each(FORMS)('%s: its lead group, brand, service and type, in the sheet and in the message; page and campaign kept', async (_, service, body, destination, expected) => {
  const record = await recordOf(service, { ...body, context });
  assert.equal(destinationOf(record), destination);
  assert.deepEqual(['Lead Group', 'Brand', 'Service Category', 'Inquiry Type'].map(h => column(record, h)), expected);
  assert.deepEqual(['Source Page', 'Landing Page', 'Referrer', 'UTM Source', 'UTM Medium', 'UTM Campaign'].map(h => column(record, h)),
    ['/trade-solutions', '/', 'https://www.linkedin.com', 'LinkedIn', 'social', 'q1-sourcing']);
  const lines = leadMessage(record, 'sheet').split('\n');
  const [group, brand, category, type] = expected;
  for (const line of [`Lead Group: ${group.toUpperCase()}`, `Brand: ${brand}`, `Service Category: ${category}`, `Inquiry Type: ${type}`, 'Source Page: /trade-solutions', 'UTM Source: LinkedIn', 'UTM Medium: social', 'UTM Campaign: q1-sourcing', 'Referrer: https://www.linkedin.com']) {
    assert.ok(lines.includes(line), line);
  }
});

test.each(FORMS)('%s without any attribution: accepted, and classified the same', async (_, service, body, destination, expected) => {
  const record = await recordOf(service, { ...body, context: undefined });
  assert.equal(destinationOf(record), destination);
  assert.deepEqual(Object.values(classify(record)), expected);
  assert.doesNotMatch(leadMessage(record, 'sheet'), /Source Page|UTM|Referrer|undefined/);
});

test('the server classifies by the checked choice, whatever else the request says', async () => {
  const record = await recordOf(createGeneralLogisticsService, {
    ...general, need: 'sea', market: 'us', origin: 'Bình Dương', destination: 'Long Beach, CA', cargo: 'customs, transit, Tết gifts, soybeans', brand: 'HMV Global AgriTrade', leadGroup: 'Agricultural',
    context: { ...context, utm: { source: 'customs', campaign: 'air-freight' } },
  });
  assert.deepEqual(Object.values(classify(record)), ['Logistics', 'HMV Global Logistics', 'Ocean Freight', 'Freight Quotation']);
  assert.equal(column(record, 'Service'), 'General Logistics Inquiry · Ocean freight · United States');
  const invented = await createGeneralLogisticsService(memoryAdapter())({ ...general, need: 'express' });
  assert.deepEqual(invented, { status: 'invalid', errors: ['need'] });
});

test('an inquiry no rule covers: no group and no brand is guessed; it is stored, marked for a check by hand, and never an error', () => {
  const shared = { reference: 'HMV-2026-ABCDEF', locale: 'en', origin: '', destination: 'Japan', volume: '', requirements: [], notes: '', source: { page: '/contact' }, contact: {}, consent: { version: CONSENT_VERSION } };
  for (const [what, storedOn] of [
    [{ service: { id: 'constructor', name: 'New service' }, product: null }, 'consol'],
    [{ service: null, product: null }, 'leads'],
    [{ kind: 'logistics', product: { id: 'x', name: 'X' } }, 'leads'],
    [{ kind: 'catalog', product: { id: 'toString', name: 'X' } }, 'leads'],
    [{ kind: 'non-catalog', product: null }, 'leads'],
  ]) {
    const record = { ...shared, ...what };
    assert.deepEqual(Object.values(classify(record)), ['Unclassified', 'Unclassified', 'Unclassified', 'Manual Review']);
    assert.equal(destinationOf(record), storedOn);
    assert.deepEqual(['Lead Group', 'Brand', 'Inquiry Type', 'Inquiry Kind'].map(h => column(record, h)), ['Unclassified', 'Unclassified', 'Manual Review', 'Unclassified']);
    for (const { value } of COLUMNS.values()) assert.doesNotThrow(() => value(record, 'key'));
    const message = leadMessage(record, 'sheet');
    assert.match(message, /^NEW HMV INQUIRY — CHECK BY HAND\n\nLead Group: UNCLASSIFIED\nBrand: Unclassified\n/);
    assert.doesNotMatch(message, /LOGISTICS|AGRICULTURAL|HMV (AgriTrade|Border Trade|Sourcing|Commerce Network)/);
  }
});

test('the names written for the sales team are the site\'s: the four brands, and the raw materials of the catalogue', () => {
  assert.deepEqual([...new Set(FORMS.map(([, , , , [, brand]]) => brand))].sort(), architecture('en').brands.map(b => b.name).sort());
  const raw = products.map(p => p.id).filter(id => classify({ kind: 'catalog', product: { id } }).serviceCategory === 'Raw Materials');
  assert.deepEqual(raw.sort(), [...productCategories('en').find(c => c.id === 'cassava-starch').products].sort());
});
