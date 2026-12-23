// @vitest-environment jsdom
import { afterEach, beforeAll, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { sendInquiry } from '@/lib/inquiry';
import { createInquiryMailto } from '@/features/inquiries/inquiry';
import { TradeDeskHost } from '@/features/trade-desk/TradeDeskHost.jsx';
import { openTradeDesk } from '@/features/trade-desk/open.js';
import { validateInquiry } from '@/features/trade-desk/validation.js';

// The Trade Desk's sourcing request for a product outside the catalogue (contract v2): described by the buyer, a product
// group, the destination required and the volume optional, always reviewed by hand; no description in analytics.
vi.mock('@/lib/inquiry', () => ({ sendInquiry: vi.fn(), contactChannels: {} }));
vi.mock('@/features/inquiries/inquiry', () => ({ createInquiryMailto: vi.fn(() => '#email-draft'), hasEmailDraft: vi.fn(() => true) }));
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let root, container;
const dialog = () => document.querySelector('[role="dialog"]');
const field = key => dialog().querySelector(`[id$="-${key}"]`);
const button = text => [...dialog().querySelectorAll('button')].find(b => b.textContent.includes(text));
const click = el => act(async () => el.click());
const setValue = (el, value, event) => act(async () => {
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set.call(el, value);
  el.dispatchEvent(new Event(event, { bubbles: true }));
});
const type = (el, value) => setValue(el, value, 'input');
const choose = (el, value) => setValue(el, value, 'change');
const say = async (key, value) => {
  await type(field(key), value);
  await click(field(key).form.querySelector('.desk-send'));
};
const thread = () => [...dialog().querySelectorAll('.desk-msg')].map(m => `${m.querySelector('.desk-msg-from').textContent}: ${[...m.querySelectorAll('p')].map(p => p.textContent).join(' ')}`);
const errors = () => [...dialog().querySelectorAll('[data-slot="field-error"]')].map(e => e.textContent);
const tick = () => act(async () => new Promise(resolve => setTimeout(resolve, 10)));
const open = async detail => {
  await act(async () => openTradeDesk(detail));
  for (let i = 0; i < 300 && !dialog(); i++) await tick();
  assert.ok(dialog());
};
const DESCRIPTION = 'Recycled PET flakes, clear, hot-washed';

beforeAll(() => import('@/features/trade-desk/TradeDesk.jsx'));
beforeEach(async () => {
  container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
  sendInquiry.mockReset();
  createInquiryMailto.mockClear();
  delete window.dataLayer;
  await act(async () => root.render(h(TradeDeskHost, { lang: 'en' })));
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

/** From the opener to the contact card of a sourcing request. */
async function describe({ volume } = {}) {
  await type(field('sourcing'), DESCRIPTION);
  await choose(field('sourcing.category'), 'industrial-materials');
  await click(button('Continue'));
  // A sourcing request needs its destination: no "still exploring" there.
  assert.equal(button("I'm still exploring"), undefined);
  await say('destination', 'Ho Chi Minh City, Vietnam');
  if (volume) await say('volume', volume);
  else await click(button('Not known yet'));
  await click(button('Discuss with HMV'));
  await type(field('contact.company'), 'Example Plastics Co');
  await type(field('contact.email'), 'buyer@example.com');
  await click(field('consent.contact'));
}

test('opened for a sourcing request (Sourcing & International Trade): description, group, destination; never a quotation route', async () => {
  sendInquiry.mockResolvedValue({ status: 201, body: { reference: 'HMV-2026-SRC234' } });
  await open({ source: 'line_trade', mode: 'sourcing' });
  assert.ok(field('sourcing'), 'the description is asked first');
  // Both fields are required, checked before going on.
  await click(button('Continue'));
  assert.deepEqual(errors(), ['Describe the product in 3 to 300 characters.', 'Choose a product group.']);
  await describe();
  assert.ok(thread().some(line => line.includes('review whether this product can be sourced')));
  assert.match(dialog().querySelector('.desk-panel').textContent, /Exploring requirement/);
  await click(button('Send Request'));
  const [inquiry] = sendInquiry.mock.calls.at(-1);
  assert.deepEqual([inquiry.kind, inquiry.product, inquiry.sourcing, inquiry.destination], ['non-catalog', undefined, { description: DESCRIPTION, category: 'industrial-materials' }, 'Ho Chi Minh City, Vietnam']);
  assert.ok(validateInquiry(inquiry).ok, 'what the desk sends is what the server accepts');
  assert.match(dialog().querySelector('.desk-sent').textContent, /HMV-2026-SRC234[\s\S]*not a confirmation of supply, price or availability/);
  // Analytics: the group's id and the fixed slug, never the description or the contact.
  const pushed = JSON.stringify(window.dataLayer);
  for (const secret of ['PET', 'Example Plastics', 'buyer@example.com', 'Ho Chi Minh']) assert.ok(!pushed.includes(secret), secret);
  const lead = window.dataLayer.find(e => e.event === 'generate_lead');
  assert.deepEqual([lead.product, lead.category, lead.route], ['non-catalog', 'industrial-materials', 'discovery']);
});

test('a typed product the catalogue does not know: counted without its words, and offered as a sourcing request', async () => {
  sendInquiry.mockResolvedValue({ status: 201, body: { reference: 'HMV-2026-SRC235' } });
  await open({ source: 'nav' });
  // The way in among the products: "not in this list".
  assert.ok(button('My product is not in this list'));
  await say('product', 'recycled PET flakes');
  assert.ok(thread().some(line => line.includes('Which HMV product is closest')));
  const unlisted = window.dataLayer.find(e => e.event === 'trade_product_unlisted');
  assert.deepEqual(unlisted, { event: 'trade_product_unlisted', source: 'nav', locale: 'en' });
  await click(button('Send it as a sourcing request'));
  assert.equal(field('sourcing').value, 'recycled PET flakes', 'the typed words become the description');
});

test('a catalogue product is unchanged: the volume completes a quotation request, no sourcing fields', async () => {
  sendInquiry.mockResolvedValue({ status: 201, body: { reference: 'HMV-2026-CAT234' } });
  await open({ product: 'dried-cassava-chips', source: 'product_hero' });
  await say('destination', 'Qingdao, China');
  await say('volume', '500');
  await click(button('Request Quotation'));
  await type(field('contact.company'), 'Feed Co');
  await type(field('contact.email'), 'buyer@example.com');
  await click(field('consent.contact'));
  await click(button('Send Request'));
  const [inquiry] = sendInquiry.mock.calls.at(-1);
  assert.equal(inquiry.kind, undefined);
  assert.equal(inquiry.product, 'dried-cassava-chips');
  assert.equal(inquiry.sourcing, undefined);
  assert.equal(window.dataLayer.find(e => e.event === 'generate_lead').route, 'rfq');
});

test('a request the server may have stored: retry with the same key, no email draft; a TEST answer is not a lead', async () => {
  sendInquiry.mockResolvedValueOnce({ status: 502, body: { error: 'unconfirmed' } });
  await open({ source: 'line_trade', mode: 'sourcing' });
  await describe({ volume: '20' });
  await click(button('Send Request'));
  assert.match(dialog().querySelector('.desk-failed').textContent, /could not confirm that your request was recorded/);
  assert.equal(button('Prepare an email instead'), undefined);
  sendInquiry.mockResolvedValueOnce({ status: 201, body: { reference: 'HMV-2026-SRC236', test: true } });
  await click(button('Try again'));
  const [first, second] = sendInquiry.mock.calls.map(([inquiry]) => inquiry.idempotencyKey);
  assert.equal(first, second, 'an exact retry keeps its key');
  assert.ok(dialog().querySelector('.desk-sent'));
  assert.equal((window.dataLayer ?? []).some(e => e.event === 'generate_lead'), false);
});
