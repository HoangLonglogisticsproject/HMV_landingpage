// @vitest-environment jsdom
import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { TestRouter } from '../../../support/TestRouter';
import { sendInquiry } from '@/lib/inquiry';
import { contactPage } from '@/data/contactPage';
import { CONSENT_VERSION } from '@/features/inquiries/consentText.js';
import { CommercialInquiry } from '@/features/inquiries/CommercialInquiry.jsx';
import { SERVICES } from '@/features/inquiries/contactServices.js';
import { validateCommerceCargo, validateGeneralLogistics } from '@/features/route-assessment/validation.js';
import { validateInquiry } from '@/features/trade-desk/validation.js';

// The inquiry port is the only I/O: each test decides what the API answers.
vi.mock('@/lib/inquiry', () => ({ sendInquiry: vi.fn(), contactChannels: {} }));
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
vi.setConfig({ testTimeout: 20_000 });

const ACCEPTED = { status: 201, body: { reference: 'HMV-2026-ABC123' } };
const c = contactPage.en.form;
let root, container;
const $ = selector => container.querySelector(selector);
const radio = id => $(`[role="radio"][value="${id}"]`);
const field = name => $(`[data-field="${name}"]`);
const click = el => act(async () => el.click());
const type = (el, value) => act(async () => {
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set.call(el, value);
  el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
});
const answer = async answers => { for (const [name, value] of Object.entries(answers)) await type(field(name), value); };
const send = () => click($('button[type="submit"]'));
const sent = () => sendInquiry.mock.calls.at(-1);
const errors = () => [...container.querySelectorAll('p[id$="-error"]')].map(p => p.textContent);
const country = () => $('[data-slot="phone-country"]');
const search = () => document.querySelector('[role="combobox"]');
const listed = () => [...document.querySelectorAll('[role="option"]')].map(o => o.textContent);
const inZone = timeZone => vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue(/** @type {any} */ ({ timeZone }));
/** Chooses a country as a buyer does: opens the list, types, Enter. */
const pick = async query => {
  await click(country());
  await type(search(), query);
  await act(async () => search().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })));
};

async function render(path = '/contact', lang = 'en') {
  await act(async () => root.render(h(TestRouter, { path }, h(CommercialInquiry, { lang }))));
  // The phone field's code loads on its own.
  await vi.waitFor(async () => { await act(async () => {}); assert.ok(country()); }, { timeout: 15_000 });
}
const again = async (...args) => {
  await act(async () => root.unmount());
  root = createRoot(container);
  await render(...args);
};
const CONTACT = { 'contact.company': 'Factory Co', 'contact.email': 'ops@factory.example' };
const SHIPMENT = { origin: 'Binh Duong, Vietnam', destination: 'Rotterdam, Netherlands', cargo: 'Cartons of machine parts', volume: '3 CBM' };

beforeEach(() => {
  container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
  sendInquiry.mockReset().mockResolvedValue(ACCEPTED);
  window.dataLayer = [];
  Element.prototype.scrollIntoView = () => undefined;
  inZone('Europe/Paris');
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.restoreAllMocks();
});

test('one service per brand, agricultural products by default; one form, no channel chosen and no consent given in advance', async () => {
  await render();
  const services = [...$('[role="radiogroup"]').querySelectorAll('[role="radio"]')];
  assert.deepEqual(services.map(r => [r.value, r.ariaChecked]), [['agriculture', 'true'], ['logistics', 'false'], ['sourcing', 'false'], ['fulfillment', 'false']]);
  for (const r of services) assert.ok(r.closest('label').textContent.startsWith(c.services[r.value].brand));
  assert.equal(container.querySelectorAll('form').length, 1);
  // The default service is the only thing chosen.
  assert.deepEqual([...container.querySelectorAll('[aria-checked="true"]')], [radio('agriculture')]);
  assert.deepEqual(window.dataLayer, []);
});

test('the URL chooses the service and the product: a historical English label or an id; nothing else creates anything', async () => {
  for (const id of ['logistics', 'sourcing', 'fulfillment']) {
    await again(`/contact?service=${id}`);
    assert.equal(radio(id).ariaChecked, 'true');
  }
  for (const [query, id] of [['Cavendish%20bananas', 'bananas'], ['dried-cassava-chips', 'dried-cassava-chips'], ['Wind%20Energy', ''], ['constructor', ''], ['__proto__', ''], ['%3Cscript%3E', '']]) {
    await again(`/contact?product=${query}`);
    assert.equal(radio('agriculture').ariaChecked, 'true', query);
    assert.equal(field('product').value, id, query);
  }
});

const CASES = {
  agriculture: { answers: { product: 'bananas', ...CONTACT }, url: undefined, validate: validateInquiry, sent: { product: 'bananas', destination: '', notes: '' }, lead: { product: 'bananas', route: 'rfq' } },
  logistics: { answers: { ...SHIPMENT, ...CONTACT }, url: '/api/logistics-inquiry', validate: validateGeneralLogistics, sent: { service: 'general-logistics-inquiry', source: 'contact_logistics', ...SHIPMENT }, lead: { product: 'general-logistics-inquiry', route: 'general_logistics_inquiry' } },
  sourcing: { answers: { 'sourcing.category': 'packaging-materials', 'sourcing.description': 'Kraft paper bags', destination: 'Busan', 'volume.amount': '20', ...CONTACT }, url: undefined, validate: validateInquiry, sent: { kind: 'non-catalog', sourcing: { description: 'Kraft paper bags', category: 'packaging-materials' }, volume: { amount: '20', unit: 'mt' } }, lead: { product: 'non-catalog', route: 'rfq', category: 'packaging-materials' } },
  fulfillment: { answers: { skus: '120', monthlyKg: '4000', origin: 'vietnam', destination: 'europe', frequency: 'weekly', ...CONTACT }, url: '/api/commerce-cargo', validate: validateCommerceCargo, sent: { service: 'commerce-cargo-assessment', source: 'contact_fulfillment', skus: '120', frequency: 'weekly' }, lead: { product: 'commerce-cargo-assessment', route: 'commerce_cargo_assessment' } },
};
test.each(Object.keys(CASES))('%s: only what the service needs, sent to its own endpoint in a request it accepts; the lead counted by ids, after acceptance', async id => {
  const { answers, url, validate, sent: expected, lead } = CASES[id];
  let release;
  sendInquiry.mockImplementation(() => new Promise(resolve => { release = () => resolve(ACCEPTED); }));
  await render(`/contact?service=${id}`);
  await send();
  assert.equal(sendInquiry.mock.calls.length, 0, 'an empty form is not sent');
  assert.equal(errors().length, SERVICES[id].questions.filter(q => q.required).length + 2, 'the questions, the email and the consent: never the company');
  assert.equal(document.activeElement, field(Object.keys(answers)[0]), 'the first field to correct has the focus');
  await answer(answers);
  await click(field('consent.contact'));
  assert.deepEqual(errors(), []);
  await send();
  const [request, options] = sent();
  assert.equal(options?.url, url);
  assert.equal(validate(request).ok, true);
  assert.partialDeepStrictEqual(request, expected);
  assert.deepEqual(request.consent, { contact: true, version: CONSENT_VERSION });
  assert.deepEqual(window.dataLayer, [], 'nothing is counted before the API accepted it');
  await act(async () => release());
  assert.ok(container.textContent.includes(c.sent.title) && container.textContent.includes('HMV-2026-ABC123'));
  assert.equal(document.activeElement.textContent, c.sent.title);
  assert.deepEqual(window.dataLayer, [{ event: 'generate_lead', locale: 'en', source: `contact_${id}`, ...lead }]);
});

test('changing the service keeps what was typed, sends only what is on screen, and asks the consent again when its words differ', async () => {
  await render();
  await answer({ product: 'bananas', destination: 'Busan', notes: 'Weekly', ...CONTACT });
  await click(field('consent.contact'));
  await click(radio('logistics'));
  assert.equal(field('destination').value, 'Busan');
  assert.equal(field('consent.contact').ariaChecked, 'true');
  await answer({ origin: 'Hai Phong', cargo: 'Parts', volume: '3 CBM' });
  await click(radio('fulfillment'));
  assert.ok($('form').textContent.includes('HMV may process this request and reply to me.'));
  assert.equal(field('consent.contact').ariaChecked, 'false');
  await click(radio('logistics'));
  await click(field('consent.contact'));
  await send();
  const [request] = sent();
  assert.deepEqual([request.origin, request.product, request.notes], ['Hai Phong', undefined, undefined]);
});

test('the country: none guessed from a language; searched by name, with or without accents, in either language, or by code', async () => {
  await render('/vi/contact', 'vi');
  assert.equal(country().getAttribute('aria-label'), 'Mã vùng quốc gia: Chọn quốc gia');
  await click(country());
  assert.ok(listed().length > 200);
  assert.deepEqual(listed().slice(0, 5), ['Việt Nam+84', 'Campuchia+855', 'Trung Quốc+86', 'Hàn Quốc+82', 'Nhật Bản+81']);
  for (const query of ['han quoc', 'Hàn Quốc', 'south korea', '+82', '0082', '82']) {
    await type(search(), query);
    assert.deepEqual(listed(), ['Hàn Quốc+82'], query);
  }
  await type(search(), 'zzz');
  assert.ok(document.body.textContent.includes('Không tìm thấy quốc gia'));
});

test('the country of the computer\'s time zone, when that zone is one country\'s, is a start the buyer can change', async () => {
  inZone('Asia/Saigon');
  await render('/contact');
  assert.equal(country().textContent, '+84');
  await pick('japan');
  assert.equal(country().textContent, '+81');
});

test('a number with or without its code is the same number; one typed before the country is kept when it is chosen', async () => {
  inZone('Asia/Saigon');
  await render('/contact?product=bananas');
  await answer({ 'contact.email': 'ops@factory.example' });
  await click(field('consent.contact'));
  for (const typed of ['0912345678', '912 345 678', '84912345678', '0084 912 345 678', '+84 912-345-678']) {
    await answer({ 'contact.phone': typed });
    assert.ok(container.textContent.includes('International number: +84 912 345 678'), typed);
    await send();
    assert.equal(sent()[0].contact.phone, '+84912345678', typed);
    sendInquiry.mockClear();
    await click($('button[class*="min-h-11"]'));
    await answer({ product: 'bananas', 'contact.email': 'ops@factory.example' });
    await click(field('consent.contact'));
  }
  inZone('Europe/Paris');
  for (const typed of ['0912345678', '912345678']) {
    await again('/contact?product=bananas');
    await answer({ 'contact.phone': typed });
    await pick('vietnam');
    assert.ok(container.textContent.includes('International number: +84 912 345 678'), typed);
  }
});

test('a number that cannot be complete is said so on leaving it, in words, and is never sent', async () => {
  inZone('Asia/Seoul');
  await render('/contact?product=bananas');
  await answer({ 'contact.phone': '010 12', 'contact.email': 'ops@factory.example' });
  assert.deepEqual(errors(), []);
  await act(async () => field('contact.phone').dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: field('contact.email') })));
  assert.deepEqual(errors(), [c.errors.phone]);
  await click(field('consent.contact'));
  await send();
  assert.equal(sendInquiry.mock.calls.length, 0);
  await answer({ 'contact.phone': '010-1234-5678' });
  assert.deepEqual(errors(), []);
  await send();
  assert.deepEqual([sent()[0].contact.phone, sent()[0].contact.preference], ['+821012345678', undefined]);
});

test('the email alone is enough: the company is optional and said to be missing; Email as the channel asks and sends no phone', async () => {
  inZone('Asia/Saigon');
  await render('/contact?product=bananas');
  await answer({ 'contact.phone': '0912345678', 'contact.email': 'ops@factory.example' });
  await click(radio('email'));
  assert.equal(field('contact.phone'), null);
  await click(field('consent.contact'));
  await send();
  const [request] = sent();
  assert.deepEqual(request.contact, { company: 'Not provided', email: 'ops@factory.example', name: '', phone: '', preference: 'email' });
  assert.equal(validateInquiry(request).ok, true);
});

test('WhatsApp and Zalo need the number, already typed or not, sent once, with a consent of their own', async () => {
  inZone('Asia/Saigon');
  await render('/vi/contact?product=bananas', 'vi');
  await answer(CONTACT);
  await click(field('consent.contact'));
  await click(radio('zalo'));
  await send();
  assert.equal(errors().length, 2);
  assert.equal(document.activeElement, field('contact.messaging'));
  await answer({ 'contact.messaging': '0912 345 678' });
  await click(field('consent.messaging'));
  await click(radio('whatsapp'));
  assert.equal(field('contact.messaging').value, '0912 345 678');
  assert.equal(field('consent.messaging').ariaChecked, 'false');
  await click(field('consent.messaging'));
  await send();
  const { contact, consent } = sent()[0];
  assert.deepEqual([contact.preference, contact.messaging, contact.phone, consent.messaging], ['whatsapp', '+84912345678', '', true]);
});

test('an app with IDs takes one; another channel asks its consent again; clearing it needs no account', async () => {
  await render('/contact?product=bananas');
  await answer(CONTACT);
  await click(field('consent.contact'));
  await click(radio('wechat'));
  assert.equal(country(), null);
  await answer({ 'contact.messaging': 'li_ming-88' });
  await click(field('consent.messaging'));
  await click(radio('telegram'));
  assert.equal(field('consent.messaging').ariaChecked, 'false');
  await click(field('consent.messaging'));
  await send();
  assert.deepEqual([sent()[0].contact.preference, sent()[0].contact.messaging], ['telegram', 'li_ming-88']);
});

test('a failed send keeps the answers and offers the retry, under the same key; a changed inquiry takes a new one', async () => {
  sendInquiry.mockResolvedValue({ status: 503, body: { error: 'unavailable' } });
  await render('/contact?service=logistics');
  await answer({ ...SHIPMENT, ...CONTACT });
  await click(field('consent.contact'));
  await send();
  assert.equal($('[role="alert"]').textContent, c.failed);
  assert.equal(field('cargo').value, SHIPMENT.cargo);
  assert.deepEqual(window.dataLayer, []);
  await send();
  await answer({ cargo: 'Other parts' });
  sendInquiry.mockResolvedValue({ status: 503, body: { error: 'unconfirmed' } });
  await send();
  assert.equal($('[role="alert"]').textContent, c.unconfirmed);
  const keys = sendInquiry.mock.calls.map(([request]) => request.idempotencyKey);
  assert.equal(keys[1], keys[0]);
  assert.notEqual(keys[2], keys[0]);
});

test('no guarantee, price or response time is promised in either language', () => {
  assert.doesNotMatch(JSON.stringify(contactPage), /guarantee|đảm bảo|cam kết|trusted|within \d+|trong \d+ (giờ|ngày)/i);
});
