import { afterEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { assessment } from '../../../fixtures/route-assessment/assessment.js';
import { validateRouteAssessment } from '@/features/route-assessment/validation.js';
import { validateInquiry } from '@/features/trade-desk/validation.js';
import { memoryAdapter, webhookAdapter } from '@/next/inquiry/adapters.js';
import { createGeneralLogisticsService, createRouteAssessmentService, routeAssessmentRecord } from '@/next/inquiry/route-assessment.js';
import { toRecord } from '@/next/inquiry/service.js';

const meta = { reference: 'HMV-2026-7KQ4XM', createdAt: '2026-11-21T08:00:00.000Z' };
const fixed = { now: () => new Date('2026-11-21T08:00:00Z'), newReference: () => meta.reference };

afterEach(() => vi.restoreAllMocks());

test('the record has every key of a Trade Desk record (one webhook format) and names its service', () => {
  const tradeDesk = toRecord(validateInquiry({
    idempotencyKey: 'k-12345678', product: 'dried-cassava-chips', contact: { company: 'Feed Co', email: 'b@example.com' }, consent: { contact: true },
  }).value, meta);
  const record = routeAssessmentRecord(validateRouteAssessment({ ...assessment, consent: { contact: true }, frequency: 'weekly' }).value, meta);
  for (const key of Object.keys(tradeDesk)) assert.ok(key in record, key);
  assert.deepEqual(record.product, { id: 'vietnam-cambodia-consolidation', name: 'Vietnam–Cambodia Consolidation' });
  assert.deepEqual(record.service, record.product);
  assert.deepEqual([record.origin, record.destination, record.volume], ['Bình Dương, Việt Nam', 'Phnom Penh, Campuchia', '2.5 CBM, 900 kg']);
  assert.deepEqual(record.requirements, [
    { key: 'cargo', label: 'Cargo description', value: 'Linh kiện điện tử, 4 pallet' },
    { key: 'frequency', label: 'Expected frequency', value: 'weekly' },
  ]);
  assert.deepEqual(record.source, { page: '/vi/logistics/vietnam-cambodia-consolidation', landingPage: '/vi', referrer: 'https://www.google.com', utm: { source: 'google', medium: '', campaign: '' }, cta: 'vi_route_assessment' });
  assert.deepEqual(record.consent, { inquiryProcessing: 'Yes', messagingContact: 'Not provided', processingReceivedAt: meta.createdAt, checkboxTickedAt: 'Not recorded', version: 'Not recorded' });
  // An optional field left empty is not a requirement.
  assert.deepEqual(routeAssessmentRecord(validateRouteAssessment(assessment).value, meta).requirements.map(r => r.key), ['cargo']);
});

test('accepted through the delivery adapter: one delivery for a double submit, its reference returned', async () => {
  const adapter = memoryAdapter();
  const submit = createRouteAssessmentService(adapter, fixed);
  const [first, again] = await Promise.all([submit(assessment), submit(assessment)]);
  assert.deepEqual(first, { status: 'accepted', reference: meta.reference });
  assert.deepEqual(again, first);
  assert.equal(adapter.records.length, 1);
  assert.equal(adapter.records[0].service.name, 'Vietnam–Cambodia Consolidation');
  // The same key with other content is a conflict, never the first result.
  assert.deepEqual(await submit({ ...assessment, notes: 'changed' }), { status: 'conflict' });
});

test('invalid requests, spam and a missing adapter: nothing delivered', async () => {
  const adapter = memoryAdapter();
  const submit = createRouteAssessmentService(adapter, fixed);
  assert.deepEqual(await submit({ ...assessment, origin: '' }), { status: 'invalid', errors: ['origin'] });
  assert.equal((await submit({ ...assessment, idempotencyKey: 'spam-1234567', website: 'x' })).status, 'accepted');
  assert.equal(adapter.records.length, 0);
  assert.deepEqual(await createRouteAssessmentService(null)(assessment), { status: 'unavailable' });
});

test('the CMS adapter takes commodity inquiries only: a route assessment is not accepted (503), never sent to it', async () => {
  const deliver = vi.fn();
  assert.deepEqual(await createRouteAssessmentService({ name: 'cms', deliver })(assessment), { status: 'unavailable' });
  assert.equal(deliver.mock.calls.length, 0);
});

test('through the webhook: the record as signed JSON with the request idempotency key', async () => {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    return { ok: true, status: 200 };
  };
  const submit = createRouteAssessmentService(webhookAdapter({ url: 'https://hooks.example/lead', secret: 's3cret', fetchImpl }), fixed);
  assert.equal((await submit(assessment)).status, 'accepted');
  const { url, init } = calls[0];
  assert.equal(url, 'https://hooks.example/lead');
  assert.equal(init.headers['idempotency-key'], assessment.idempotencyKey);
  assert.match(init.headers['x-hmv-signature'], /^sha256=[0-9a-f]{64}$/);
  const body = JSON.parse(init.body);
  assert.deepEqual([body.reference, body.product.name, body.source.cta, body.source.page], [meta.reference, 'Vietnam–Cambodia Consolidation', 'vi_route_assessment', '/vi/logistics/vietnam-cambodia-consolidation']);
  assert.equal(body.contact.email, 'buyer@example.com');
});

const generalRequest = { ...assessment, service: 'general-logistics-inquiry', source: 'contact_logistics', destination: 'Rotterdam, Netherlands', idempotencyKey: '0f1e2d3c-4b5a-4968-8776-5a4b3c2d1e0f' };

test('general logistics: the record names the server-controlled service and keeps the Trade Desk record shape; the route assessment keeps its own', async () => {
  const adapter = memoryAdapter();
  const submit = createGeneralLogisticsService(adapter, fixed);
  assert.deepEqual(await submit(generalRequest), { status: 'accepted', reference: meta.reference });
  const [record] = adapter.records;
  assert.deepEqual(record.service, { id: 'general-logistics-inquiry', name: 'General Logistics Inquiry' });
  assert.deepEqual(record.product, record.service);
  assert.equal(record.destination, 'Rotterdam, Netherlands');
  assert.equal(record.source.cta, 'contact_logistics');
  assert.equal(routeAssessmentRecord(validateRouteAssessment(assessment).value, meta).service.name, 'Vietnam–Cambodia Consolidation');
});

test('general logistics: what the customer needs and the market are read in Service, for Sales; the id, by which it is routed, stays', async () => {
  const adapter = memoryAdapter();
  await createGeneralLogisticsService(adapter, fixed)({ ...generalRequest, need: 'transit', market: 'cambodia' });
  const [record] = adapter.records;
  assert.deepEqual(record.service, { id: 'general-logistics-inquiry', name: 'General Logistics Inquiry · Transit cargo · Cambodia', need: 'transit' });
  assert.equal(record.transport, 'Transit cargo');
  assert.deepEqual(record.requirements.at(-1), { key: 'market', label: 'Market', value: 'Cambodia' });
});

test('general logistics: a route assessment request is refused by this service and the reverse; nothing is delivered', async () => {
  const adapter = memoryAdapter();
  assert.deepEqual(await createGeneralLogisticsService(adapter, fixed)(assessment), { status: 'invalid', errors: ['service'] });
  assert.deepEqual(await createRouteAssessmentService(adapter, fixed)(generalRequest), { status: 'invalid', errors: ['service'] });
  assert.equal(adapter.records.length, 0);
});

test('general logistics: one delivery for a double submit, a conflict for the same key with other content, and no CMS delivery', async () => {
  const adapter = memoryAdapter();
  const submit = createGeneralLogisticsService(adapter, fixed);
  const [first, again] = await Promise.all([submit(generalRequest), submit(generalRequest)]);
  assert.deepEqual(again, first);
  assert.equal(adapter.records.length, 1);
  assert.deepEqual(await submit({ ...generalRequest, cargo: 'changed' }), { status: 'conflict' });
  const deliver = vi.fn();
  assert.deepEqual(await createGeneralLogisticsService({ name: 'cms', deliver })(generalRequest), { status: 'unavailable' });
  assert.equal(deliver.mock.calls.length, 0);
});
