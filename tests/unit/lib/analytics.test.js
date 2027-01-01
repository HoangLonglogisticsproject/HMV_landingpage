// @vitest-environment jsdom
import { afterEach, test } from 'vitest';
import assert from 'node:assert/strict';
import { SOURCING_CATEGORIES } from '@/features/trade-desk/rules.js';
import { products } from '@/data/hmv.js';
import { onTrack, track, trackLead } from '@/lib/analytics.js';
import { cleanAddress, measurementIds } from '@/lib/measurementRules.js';

afterEach(() => {
  delete window.dataLayer;
});

test('events reach the dataLayer with their allowed, categorical parameters only', () => {
  track('trade_desk_open', { source: 'product_hero', product: 'passion-fruit', locale: 'vi' });
  track('trade_route_rfq', { goal: 'sourcing', product: 'dried-cassava-chips', destination: 'Chennai, India', volume: '2,000' });
  track('generate_lead', { product: 'dried-cassava-chips', locale: 'vi', route: 'discovery' });
  // The old questionnaire's events are gone: ignored like any unknown one.
  track('trade_brief_generated', { product: 'dried-cassava-chips', missing: 3 });
  assert.deepEqual(window.dataLayer, [
    { event: 'trade_desk_open', source: 'product_hero', product: 'passion-fruit', locale: 'vi' },
    // A goal, the destination and the volume are not parameters of any event: they are dropped.
    { event: 'trade_route_rfq', product: 'dried-cassava-chips' },
    { event: 'generate_lead', product: 'dried-cassava-chips', locale: 'vi', route: 'discovery' },
  ]);
});

test('the homepage call to action to the Quick RFQ carries its place and language only', () => {
  track('home_supply_plan_click', { source: 'sticky', locale: 'vi', destination: 'Busan, South Korea', email: 'buyer@example.com' });
  track('home_supply_plan_click', { source: 'Hero section, top', locale: 'en' });
  assert.deepEqual(window.dataLayer, [
    { event: 'home_supply_plan_click', source: 'sticky', locale: 'vi' },
    { event: 'home_supply_plan_click', locale: 'en' },
  ]);
});

test('Quick RFQ events carry categorical values only; a destination, a volume or contact details are dropped', () => {
  track('quick_rfq_start', { product: 'dried-cassava-chips', locale: 'en', step: 'requirement', destination: 'Busan, South Korea' });
  track('quick_rfq_requirement_complete', { product: 'dried-cassava-chips', locale: 'en', step: 'requirement', volume: '500' });
  track('quick_rfq_contact_start', { locale: 'vi', step: 'contact' });
  track('quick_rfq_submit', { product: 'bananas', locale: 'en', step: 'contact', email: 'buyer@example.com', company: 'Acme' });
  track('quick_rfq_error', { product: 'bananas', locale: 'en', step: 'contact', reason: 'unavailable', message: 'Could not send' });
  track('quick_rfq_success', { product: 'bananas', locale: 'en', reference: 'HMV-2026-ABC123' });
  track('generate_lead', { product: 'bananas', locale: 'en', route: 'rfq', source: 'quick_rfq', name: 'Kim' });
  // A free-text value in an allowed parameter is dropped too: only slugs pass.
  track('quick_rfq_error', { product: 'Busan, South Korea', locale: 'en', reason: 'Could not send' });
  assert.deepEqual(window.dataLayer, [
    { event: 'quick_rfq_start', product: 'dried-cassava-chips', locale: 'en', step: 'requirement' },
    { event: 'quick_rfq_requirement_complete', product: 'dried-cassava-chips', locale: 'en', step: 'requirement' },
    { event: 'quick_rfq_contact_start', locale: 'vi', step: 'contact' },
    { event: 'quick_rfq_submit', product: 'bananas', locale: 'en', step: 'contact' },
    { event: 'quick_rfq_error', product: 'bananas', locale: 'en', step: 'contact', reason: 'unavailable' },
    { event: 'quick_rfq_success', product: 'bananas', locale: 'en' },
    { event: 'generate_lead', product: 'bananas', locale: 'en', route: 'rfq', source: 'quick_rfq' },
    { event: 'quick_rfq_error', locale: 'en' },
  ]);
});

test('no personal data can pass: unknown keys, free text and contact details are dropped, unknown events ignored', () => {
  track('generate_lead', { goal: 'sourcing', product: 'Buyer@Example.com', locale: 'en', email: 'buyer@example.com', company: 'Acme', phone: '+84 909', message: 'hi' });
  track('trade_goal_selected', { goal: 'Product sourcing for ACME Ltd' });
  track('form_submit', { email: 'buyer@example.com' });
  // trade_goal_selected is not an event any more: ignored like any unknown one.
  assert.deepEqual(window.dataLayer, [{ event: 'generate_lead', locale: 'en' }]);
});

test('a phone number does not pass in an allowed parameter either, however it is written; every product and product group does', () => {
  for (const phone of ['0909123456', '84909123456', '+84 909 123 456', '0909-123-456', 84909123456]) track('generate_lead', { product: phone, source: phone });
  assert.deepEqual(window.dataLayer, Array.from({ length: 5 }, () => ({ event: 'generate_lead' })));
  window.dataLayer = [];
  const ids = [...products.map(p => p.id), 'non-catalog'];
  for (const product of ids) track('generate_lead', { product });
  for (const category of Object.keys(SOURCING_CATEGORIES)) track('trade_product_selected', { category });
  assert.deepEqual(window.dataLayer.map(e => e.product ?? e.category), [...ids, ...Object.keys(SOURCING_CATEGORIES)]);
});

test('a lead is what the server accepted: once per reference, never a TEST record, a missing or a made-up reference', () => {
  const lead = { product: 'gift-parcel-review', locale: 'vi', route: 'gift_route', destination: 'jp', role: 'sender', campaign: 'tet_2027', name: 'Nguyen Van A', reference: 'HMV-2027-ABCDEF' };
  trackLead({ reference: 'HMV-2027-ABCDEF', test: false }, lead);
  trackLead({ reference: 'HMV-2027-ABCDEF', test: false }, lead);
  trackLead({ reference: 'HMV-2027-ABCDEG', test: true }, lead);
  for (const none of [null, {}, { reference: '' }, { reference: 'TEST-0001' }]) trackLead(none, lead);
  assert.deepEqual(window.dataLayer, [{ event: 'generate_lead', product: 'gift-parcel-review', locale: 'vi', route: 'gift_route', destination: 'jp', role: 'sender', campaign: 'tet_2027' }]);
});

test('a measurement the visitor agreed to hears the filtered event only, and stops when it is told to', () => {
  const heard = [];
  const stop = onTrack((event, params) => heard.push([event, params]));
  track('campaign_click', { campaign: 'tet_2027', source: 'destination', destination: 'jp', locale: 'vi', email: 'a@example.com' });
  stop();
  track('campaign_view', { campaign: 'tet_2027', locale: 'vi' });
  assert.deepEqual(heard, [['campaign_click', { campaign: 'tet_2027', source: 'destination', destination: 'jp', locale: 'vi' }]]);
});

test('GA4 and Meta: on Vercel Production with an ID of the right form, nowhere else; the address without anything but campaign tags', () => {
  const live = { VERCEL_ENV: 'production' };
  assert.deepEqual(measurementIds(live, 'G-ABC1234567', '123456789012345'), { ga: 'G-ABC1234567', pixel: '123456789012345' });
  for (const [env, ga, pixel] of [[{}, 'G-ABC1234567', '123456789012345'], [{ VERCEL_ENV: 'preview' }, 'G-ABC1234567', '123456789012345'], [live, undefined, undefined], [live, 'GTM-ABC123', 'abc'], [live, "G-ABC1234'+x", '12']]) {
    assert.deepEqual(measurementIds(env, ga, pixel), { ga: '', pixel: '' });
  }
  assert.equal(cleanAddress('https://www.hmv-global.com/vi?utm_source=facebook&utm_content=me_va_con&email=a@b.c&to=jp#request'), 'https://www.hmv-global.com/vi?utm_source=facebook&utm_content=me_va_con');
  assert.equal(cleanAddress('https://www.hmv-global.com/vi?ref=HMV-2027-ABCDEF'), 'https://www.hmv-global.com/vi');
});
