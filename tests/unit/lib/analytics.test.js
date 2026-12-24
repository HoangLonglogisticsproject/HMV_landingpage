// @vitest-environment jsdom
import { afterEach, test } from 'vitest';
import assert from 'node:assert/strict';
import { SOURCING_CATEGORIES } from '@/features/trade-desk/rules.js';
import { products } from '@/data/hmv.js';
import { track } from '@/lib/analytics.js';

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
