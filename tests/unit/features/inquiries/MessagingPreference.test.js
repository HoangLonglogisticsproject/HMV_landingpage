// @vitest-environment jsdom
import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { CONSENT_VERSION } from '@/features/inquiries/consentText.js';
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { TestRouter } from '../../../support/TestRouter';
import { sendInquiry } from '@/lib/inquiry';
import { vnCambodiaConsolidation } from '@/data/logistics/vnCambodiaConsolidation.js';
import { QuickRfq } from '@/features/inquiries/QuickRfq.jsx';
import { RouteAssessmentForm } from '@/features/route-assessment/RouteAssessmentForm.jsx';
import { TradeDesk } from '@/features/trade-desk/TradeDesk.jsx';

// The preferred channel in the three forms that send an inquiry: the same section, the same rules, each form's own request.
vi.mock('@/lib/inquiry', () => ({ sendInquiry: vi.fn(), contactChannels: {} }));
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
vi.setConfig({ testTimeout: 20_000 });

let root, container;
const $ = selector => document.body.querySelector(selector);
const field = name => $(`[id$="-${name}"]`);
const button = text => [...document.body.querySelectorAll('button')].find(b => b.textContent.includes(text));
const click = el => act(async () => el.click());
const type = (el, value) => act(async () => {
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set.call(el, value);
  el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
});
const channel = id => $(`[role="radio"][value="${id}"]`);
const errors = () => [...document.body.querySelectorAll('p[id$="-error"]')].map(p => p.textContent);
const send = () => click($('form button[type="submit"]'));
const sent = () => sendInquiry.mock.calls.at(-1)[0];
const render = element => act(async () => root.render(h(TestRouter, null, element)));

beforeEach(() => {
  container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
  sendInquiry.mockReset().mockResolvedValue({ status: 201, body: { reference: 'HMV-2026-ABC123' } });
  sessionStorage.clear();
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

const FORMS = {
  async quick() {
    await render(h(QuickRfq, { lang: 'en', product: 'bananas' }));
    await type(field('destination'), 'Busan');
    await type(field('volume.amount'), '2');
    await send();
    await type(field('contact.company'), 'Example Foods');
    await type(field('contact.email'), 'buyer@example.com');
  },
  async desk() {
    await render(h(TradeDesk, { lang: 'en', request: { product: 'bananas', destination: 'Busan', volume: { amount: '2', unit: 'containers' } } }));
    await click(button('Request Quotation'));
    await type(field('contact.company'), 'Example Foods');
    await type(field('contact.email'), 'buyer@example.com');
  },
  async shipment() {
    await render(h(RouteAssessmentForm, { lang: 'en', copy: vnCambodiaConsolidation.en.form, source: 'en_route_assessment' }));
    for (const [name, value] of Object.entries({ origin: 'Hai Phong', destination: 'Busan', cargo: 'Parts', volume: '3 CBM', company: 'Example Foods', email: 'buyer@example.com' })) await type($(`[name="${name}"]`), value);
  },
};
const consentField = () => field('consent.contact') ?? $('[data-field="consent.contact"]');

test.each(Object.keys(FORMS))('%s: optional; an app asks its account and consent, in words and focused; both are sent', async form => {
  await FORMS[form]();
  await click(consentField());
  assert.equal(document.body.querySelectorAll('[role="radio"]').length, 7);
  assert.equal($('[role="radio"][aria-checked="true"]'), null);
  assert.equal(field('contact.messaging'), null);

  await click(channel('telegram'));
  assert.equal($(`label[for="${field('contact.messaging').id}"]`).textContent, 'Telegram username or phone number');
  await send();
  assert.equal(sendInquiry.mock.calls.length, 0);
  assert.equal(errors().length, 2);
  assert.equal(document.activeElement, field('contact.messaging'));
  await type(field('contact.messaging'), '@hmv_buyer');
  assert.deepEqual(errors(), ['Confirm that HMV may contact you on Telegram, or clear the selection.']);
  await click(field('consent.messaging'));
  assert.deepEqual(errors(), []);
  await send();
  assert.deepEqual([sent().contact.preference, sent().contact.messaging, sent().consent], ['telegram', '@hmv_buyer', { contact: true, version: CONSENT_VERSION, messaging: true }]);
  assert.ok(document.body.textContent.includes('HMV-2026-ABC123'));
});

test.each(Object.keys(FORMS))('%s: no preference, or one cleared, sends the inquiry as before; email adds no second address', async form => {
  await FORMS[form]();
  await click(consentField());
  await click(channel('line'));
  await click(button('Clear selection'));
  assert.equal(field('contact.messaging'), null);
  sendInquiry.mockResolvedValue({ status: 503, body: {} });
  await send();
  assert.deepEqual([Object.keys(sent().contact).sort(), sent().consent], [['company', 'email', 'name', 'phone'], { contact: true, version: CONSENT_VERSION }]);
  await click(channel('email'));
  assert.equal(document.body.querySelectorAll('input[type="email"]').length, 1);
  assert.ok(document.body.textContent.includes('We will use the business email you enter in this form.'));
  await send();
  assert.deepEqual([sent().contact.preference, sent().contact.messaging, sent().contact.email, sent().consent], ['email', undefined, 'buyer@example.com', { contact: true, version: CONSENT_VERSION }]);
});

test('the phone number already given starts WhatsApp; another app asks for its consent again', async () => {
  await FORMS.shipment();
  await type($('[name="phone"]'), '+84 912 345 678');
  await click(channel('whatsapp'));
  assert.equal(field('contact.messaging').value, '+84 912 345 678');
  await click(field('consent.messaging'));
  await click(channel('zalo'));
  assert.deepEqual([field('contact.messaging').value, field('consent.messaging').getAttribute('aria-checked')], ['+84 912 345 678', 'false']);
  await click(channel('kakaotalk'));
  assert.equal(field('contact.messaging').value, '');
});
