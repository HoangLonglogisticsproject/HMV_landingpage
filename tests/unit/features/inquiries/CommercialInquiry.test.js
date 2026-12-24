// @vitest-environment jsdom
import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { CONSENT_VERSION } from '@/features/inquiries/consentText.js';
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { TestRouter } from '../../../support/TestRouter';
import { sendInquiry } from '@/lib/inquiry';
import { contactPage, generalLogisticsForm } from '@/data/contactPage';
import { CommercialInquiry } from '@/features/inquiries/CommercialInquiry.jsx';
import { OPEN_TRADE_DESK } from '@/features/trade-desk/open.js';

// The inquiry port is the only I/O: each test decides what the API answers. No commercial mailbox is configured.
vi.mock('@/lib/inquiry', () => ({ sendInquiry: vi.fn(), contactChannels: {} }));
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const ACCEPTED = { status: 201, body: { reference: 'HMV-2026-ABC123' } };
let root, container;
const lane = id => container.querySelector(`section[aria-label="${contactPage.en.lanes[id].name}"]`);
const radio = id => container.querySelector(`[role="radio"][value="${id}"]`);
const inLane = (id, selector) => lane(id).querySelector(selector);
const click = el => act(async () => el.click());
const setValue = (el, value, event) => act(async () => {
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set.call(el, value);
  el.dispatchEvent(new Event(event, { bubbles: true }));
});
const type = (el, value) => setValue(el, value, 'input');
const events = () => (window.dataLayer ?? []).map(e => e.event);

async function render(path = '/contact', lang = 'en') {
  await act(async () => root.render(h(TestRouter, { path }, h(CommercialInquiry, { lang }))));
}
const typeShipment = async (values = {}) => {
  const all = { origin: 'Binh Duong, Vietnam', destination: 'Rotterdam, Netherlands', cargo: 'Cartons of machine parts', volume: '3 CBM', company: 'Factory Co', email: 'ops@factory.example', ...values };
  for (const [name, value] of Object.entries(all)) await type(inLane('logistics', `[name="${name}"]`), value);
  await click(inLane('logistics', '[role="checkbox"]'));
};

beforeEach(() => {
  container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
  sendInquiry.mockReset();
  window.dataLayer = [];
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

test('one business need per brand as one group of radios, agricultural products by default; only its form is shown', async () => {
  await render();
  const group = container.querySelector('[role="radiogroup"]');
  const radios = [...group.querySelectorAll('[role="radio"]')];
  assert.deepEqual(radios.map(r => r.value), ['agriculture', 'logistics', 'sourcing', 'fulfillment']);
  assert.deepEqual(radios.map(r => r.ariaChecked), ['true', 'false', 'false', 'false']);
  assert.equal(document.getElementById(group.getAttribute('aria-labelledby')).textContent, 'What do you need?');
  assert.deepEqual(radios.map(r => r.closest('label').textContent), [
    'Agricultural productsHMV AgriTrade', 'Shipments & customsHMV Border Trade', 'A product to sourceHMV Sourcing', 'A fulfillment partnershipHMV Commerce Network',
  ]);
  assert.deepEqual(['agriculture', 'logistics', 'sourcing', 'fulfillment'].map(id => lane(id).hidden), [false, true, true, true]);
  assert.equal(container.querySelectorAll('form form').length, 0);
  assert.deepEqual(window.dataLayer, []);
});

test('sourcing opens the Trade Desk on a sourcing request; a fulfillment partnership leads to its own form, never to a form here', async () => {
  await render('/contact?service=sourcing');
  assert.equal(radio('sourcing').ariaChecked, 'true');
  assert.equal(lane('sourcing').hidden, false);
  const opened = [];
  const onOpen = event => opened.push(event.detail);
  window.addEventListener(OPEN_TRADE_DESK, onOpen);
  await click(inLane('sourcing', 'button'));
  window.removeEventListener(OPEN_TRADE_DESK, onOpen);
  assert.deepEqual(opened, [{ source: 'contact_sourcing', mode: 'sourcing' }]);

  await click(radio('fulfillment'));
  assert.equal(inLane('fulfillment', 'a').getAttribute('href'), '/ecosystem/commerce-network#request');
  assert.match(lane('fulfillment').textContent, /The network is in development.*never seller names or contact details/s);
  for (const id of ['sourcing', 'fulfillment']) assert.equal(lane(id).querySelectorAll('form, input, textarea').length, 0, id);
});

test('the URL chooses the lane and the product: a historical English label or an id, a supported service; nothing else creates anything', async () => {
  await render('/contact?service=logistics');
  assert.equal(radio('logistics').ariaChecked, 'true');
  assert.equal(lane('logistics').hidden, false);
  await act(async () => root.unmount());
  root = createRoot(container);

  await render('/contact?product=Cavendish%20bananas');
  assert.equal(radio('agriculture').ariaChecked, 'true');
  assert.equal(inLane('agriculture', 'select').value, 'bananas');
  await render('/contact?product=dried-cassava-chips');
  assert.equal(inLane('agriculture', 'select').value, 'dried-cassava-chips');

  for (const query of ['product=Wind%20Energy', 'product=constructor', 'product=%3Cscript%3E', 'product=__proto__', 'service=unknown']) {
    await act(async () => root.unmount());
    root = createRoot(container);
    await render(`/contact?${query}`);
    assert.equal(radio('agriculture').ariaChecked, 'true', query);
    assert.equal(inLane('agriculture', 'select').value, '', query);
  }
});

test('switching the inquiry type keeps what was typed in each form and sends nothing', async () => {
  await render();
  await type(inLane('agriculture', '[id$="-destination"]'), 'Busan, South Korea');
  await click(radio('logistics'));
  assert.equal(radio('logistics').ariaChecked, 'true');
  assert.equal(lane('agriculture').hidden, true);
  assert.equal(lane('logistics').hidden, false);
  await type(inLane('logistics', '[name="origin"]'), 'Hai Phong, Vietnam');
  await click(radio('agriculture'));
  assert.equal(inLane('agriculture', '[id$="-destination"]').value, 'Busan, South Korea');
  await click(radio('logistics'));
  assert.equal(inLane('logistics', '[name="origin"]').value, 'Hai Phong, Vietnam');
  assert.equal(sendInquiry.mock.calls.length, 0);
  assert.ok(!events().includes('generate_lead'));
});

test('the logistics lane: neutral wording, no country assumed, the secondary link to the consolidation service, no guarantee', async () => {
  await render();
  const form = generalLogisticsForm.en;
  const text = lane('logistics').textContent;
  assert.ok(text.includes(form.lead));
  assert.ok(text.includes('Shipping between Vietnam and Cambodia? Request a route assessment instead.'));
  assert.ok(lane('logistics').querySelector('a[href="/logistics/vietnam-cambodia-consolidation#route-assessment"]'));
  assert.equal(inLane('logistics', 'button[type="submit"]').textContent, 'Request Shipment Assessment');
  for (const hint of ['origin', 'destination']) assert.ok(!/cambodia/i.test(inLane('logistics', `[name="${hint}"]`).placeholder));
  assert.doesNotMatch(text, /guarantee|dangerous|hazardous|we accept|within \d+ ?(hours|days)/i);
});

test('a general logistics inquiry: posted to its own endpoint with its controlled service, a non-Cambodia destination, the lane as its source; the lead counted after acceptance only', async () => {
  let release;
  sendInquiry.mockImplementation(() => new Promise(resolve => { release = () => resolve(ACCEPTED); }));
  await render('/contact?service=logistics');
  await typeShipment();
  await click(inLane('logistics', 'button[type="submit"]'));
  assert.equal(sendInquiry.mock.calls.length, 1);
  const [request, options] = sendInquiry.mock.calls[0];
  assert.equal(options.url, '/api/logistics-inquiry');
  assert.deepEqual([request.service, request.source, request.destination, request.consent], ['general-logistics-inquiry', 'contact_logistics', 'Rotterdam, Netherlands', { contact: true, version: CONSENT_VERSION }]);
  assert.ok(!events().includes('generate_lead'), 'nothing is counted before the API accepted it');
  assert.ok(!lane('logistics').textContent.includes('has been received'));
  await act(async () => release());
  assert.ok(lane('logistics').textContent.includes('Your inquiry has been received.'));
  assert.ok(lane('logistics').textContent.includes('HMV-2026-ABC123'));
  assert.deepEqual(window.dataLayer, [{ event: 'generate_lead', product: 'general-logistics-inquiry', locale: 'en', route: 'general_logistics_inquiry', source: 'contact_logistics' }]);
  // Categorical values only: no company, email, cargo or destination reaches analytics.
  const tracked = JSON.stringify(window.dataLayer);
  for (const private_ of ['Factory Co', 'ops@factory.example', 'machine parts', 'Rotterdam']) assert.ok(!tracked.includes(private_), private_);
});

test('a failed logistics send keeps the answers, shows the retry and, with no commercial mailbox, no email draft; the exact retry keeps its key', async () => {
  sendInquiry.mockResolvedValueOnce({ status: 503, body: { error: 'unavailable' } }).mockResolvedValueOnce(ACCEPTED);
  await render('/contact?service=logistics');
  await typeShipment();
  await click(inLane('logistics', 'button[type="submit"]'));
  const alert = inLane('logistics', '[role="alert"]');
  assert.equal(alert.querySelector('p').textContent, 'Your inquiry could not be sent. Your information has been retained. Please try again.');
  assert.deepEqual([...alert.querySelectorAll('button')].map(b => b.textContent), ['Try again']);
  assert.equal(inLane('logistics', '[name="cargo"]').value, 'Cartons of machine parts');
  assert.ok(!events().includes('generate_lead'));
  await click(alert.querySelector('button[type="submit"]'));
  const keys = sendInquiry.mock.calls.map(([r]) => r.idempotencyKey);
  assert.equal(keys[1], keys[0]);
  assert.deepEqual(events(), ['generate_lead']);
});

test('the logistics form is validated before sending: each missing field is named and nothing is posted', async () => {
  await render('/contact?service=logistics');
  await click(inLane('logistics', 'button[type="submit"]'));
  assert.equal(sendInquiry.mock.calls.length, 0);
  const errors = [...lane('logistics').querySelectorAll('p[id$="-error"]')].map(p => p.textContent);
  assert.deepEqual(errors, [
    generalLogisticsForm.en.errors.origin, generalLogisticsForm.en.errors.destination, generalLogisticsForm.en.errors.cargo, generalLogisticsForm.en.errors.volume,
    generalLogisticsForm.en.errors['contact.company'], generalLogisticsForm.en.errors['contact.email'], generalLogisticsForm.en.errors['consent.contact'],
  ]);
});

test('an agricultural inquiry is the Quick RFQ: its own call to action and received text, posted to /api/inquiry, counted as contact_agriculture', async () => {
  sendInquiry.mockResolvedValue(ACCEPTED);
  await render('/vi/contact?product=bananas', 'vi');
  const section = container.querySelector(`section[aria-label="${contactPage.vi.lanes.agriculture.name}"]`);
  assert.equal(section.hidden, false);
  await type(section.querySelector('[id$="-destination"]'), 'Rotterdam, Hà Lan');
  await type(section.querySelector('[id$="-volume.amount"]'), '20');
  await click(section.querySelector('button[type="submit"]'));
  await type(section.querySelector('[id$="-contact.company"]'), 'Công ty A');
  await type(section.querySelector('[id$="-contact.email"]'), 'a@congty.example');
  await click(section.querySelector('[id$="-consent.contact"]'));
  assert.equal(section.querySelector('button[type="submit"]').textContent, contactPage.vi.rfq.submit);
  await click(section.querySelector('button[type="submit"]'));
  const [request, options] = sendInquiry.mock.calls[0];
  assert.equal(options, undefined);
  assert.equal(request.product, 'bananas');
  assert.ok(section.textContent.includes(contactPage.vi.rfq.sentTitle));
  assert.deepEqual(window.dataLayer.at(-1), { event: 'generate_lead', product: 'bananas', locale: 'vi', route: 'rfq', source: 'contact_agriculture' });
});
