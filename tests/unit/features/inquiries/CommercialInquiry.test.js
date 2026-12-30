// @vitest-environment jsdom
import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { TestRouter } from '../../../support/TestRouter';
import { contactChannels, sendInquiry } from '@/lib/inquiry';
import { contactPage } from '@/data/contactPage';
import { brandName } from '@/data/ecosystem/architecture';
import { CONSENT_VERSION } from '@/features/inquiries/consentText.js';
import { CommercialInquiry } from '@/features/inquiries/CommercialInquiry.jsx';
import { SERVICES, sourceOf } from '@/features/inquiries/contactServices.js';
import { validateCommerceCargo, validateGeneralLogistics } from '@/features/route-assessment/validation.js';
import { validateInquiry } from '@/features/trade-desk/validation.js';
import { LANGUAGE_SWITCH } from '@/lib/useLanguageHandoff.js';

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
  contactChannels.email = undefined;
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
  for (const r of services) assert.ok(r.closest('label').textContent.startsWith(brandName(SERVICES[r.value].brand)));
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
  agriculture: { answers: { product: 'bananas', destination: 'Busan', ...CONTACT }, url: undefined, validate: validateInquiry, sent: { product: 'bananas', destination: 'Busan', notes: '' }, lead: { product: 'bananas', route: 'rfq' } },
  logistics: { answers: { need: 'sea', market: 'us', ...SHIPMENT, ...CONTACT }, url: '/api/logistics-inquiry', validate: validateGeneralLogistics, sent: { service: 'general-logistics-inquiry', source: 'contact_logistics', need: 'sea', market: 'us', ...SHIPMENT }, lead: { product: 'general-logistics-inquiry', route: 'general_logistics_inquiry' } },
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

test('a freight link opens the form with its choice; the customer changes it without typing anything again', async () => {
  await render('/contact?service=logistics&need=transit&market=cambodia');
  assert.deepEqual([field('need').value, field('market').value], ['transit', 'cambodia']);
  await answer({ ...SHIPMENT, ...CONTACT, need: 'unsure', market: '' });
  assert.equal(field('cargo').value, SHIPMENT.cargo);
  await click(field('consent.contact'));
  await send();
  assert.partialDeepStrictEqual(sent()[0], { service: 'general-logistics-inquiry', need: 'unsure', ...SHIPMENT });
  await again('/contact?service=logistics&need=constructor&market=vietnam');
  assert.deepEqual([field('need').value, field('market').value], ['', ''], 'an unknown word chooses nothing');
});

test('a freight quotation is counted under the page that asked for it; another service of the form is not', async () => {
  for (const [query, source] of [['service=logistics&from=home', 'home_freight'], ['service=logistics&need=sea&from=supply_chain', 'supply_chain_freight'], ['service=logistics&from=logistics', 'logistics_freight'], ['service=logistics&from=x', 'contact_logistics']]) {
    await again(`/contact?${query}`);
    sendInquiry.mockReset().mockResolvedValue(ACCEPTED);
    window.dataLayer = [];
    await answer({ ...SHIPMENT, ...CONTACT, need: 'sea' });
    await click(field('consent.contact'));
    await send();
    assert.equal(sent()[0].source, source, query);
    assert.equal(window.dataLayer[0].source, source, query);
  }
  assert.equal(sourceOf('fulfillment', 'home'), 'contact_fulfillment');
});

test('the other language: the service, the choices and what was typed go with the visitor, once and without a consent', async () => {
  await render('/contact?service=logistics&need=transit&market=cambodia');
  await answer({ ...SHIPMENT, ...CONTACT, need: 'sea', market: 'us' });
  await click(field('consent.contact'));
  window.dispatchEvent(new Event(LANGUAGE_SWITCH));
  await again('/contact?service=logistics&need=transit&market=cambodia');
  assert.deepEqual([field('need').value, field('market').value, field('cargo').value, field('contact.email').value], ['sea', 'us', SHIPMENT.cargo, CONTACT['contact.email']]);
  assert.equal(field('consent.contact').ariaChecked, 'false');
  assert.equal(sessionStorage.length, 0, 'nothing stays on the device');
  await again('/contact?service=logistics&need=transit&market=cambodia');
  assert.equal(field('need').value, 'transit');
  // What is not this form's own is not taken.
  sessionStorage.setItem('hmv:contact', JSON.stringify({ service: 'constructor', values: { need: 'air' } }));
  await again('/contact?service=logistics');
  assert.deepEqual([radio('logistics').ariaChecked, field('need').value], ['true', '']);
});

test('a product or a brand page left by a plain link opens the form there, and says so of the product until another is chosen', async () => {
  const from = `(${c.fromPage})`;
  vi.stubGlobal('navigation', { currentEntry: { index: 1 }, entries: () => ['/products/bananas', '/contact'].map(path => ({ url: location.origin + path })) });
  try {
    await render();
    assert.equal(field('product').value, 'bananas');
    assert.ok(container.textContent.includes(from));
    await answer({ product: 'dried-cassava-chips' });
    assert.ok(!container.textContent.includes(from));
    await again('/contact?service=fulfillment');
    assert.equal(radio('fulfillment').ariaChecked, 'true', 'the link\'s own word comes first');
    assert.deepEqual([$('h2').textContent, $('button[type="submit"]').textContent], [c.services.fulfillment.title, c.services.fulfillment.submit]);
  } finally {
    vi.unstubAllGlobals();
  }
});

test('changing the service keeps what was typed, sends only what is on screen, and asks the consent again when its words differ', async () => {
  await render();
  await answer({ product: 'bananas', destination: 'Busan', notes: 'Weekly', ...CONTACT });
  await click(field('consent.contact'));
  await click(radio('logistics'));
  assert.equal(field('destination').value, 'Busan');
  assert.equal(field('consent.contact').ariaChecked, 'true');
  await answer({ need: 'sea', origin: 'Hai Phong', cargo: 'Parts', volume: '3 CBM' });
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
  await answer({ destination: 'Busan', 'contact.email': 'ops@factory.example' });
  await click(field('consent.contact'));
  for (const typed of ['0912345678', '912 345 678', '84912345678', '0084 912 345 678', '+84 912-345-678']) {
    await answer({ 'contact.phone': typed });
    assert.ok(container.textContent.includes('International number: +84 912 345 678'), typed);
    await send();
    assert.equal(sent()[0].contact.phone, '+84912345678', typed);
    sendInquiry.mockClear();
    await click($('button[class*="min-h-11"]'));
    await answer({ product: 'bananas', destination: 'Busan', 'contact.email': 'ops@factory.example' });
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

test('a number that cannot be complete is said so in words on sending, and is never sent', async () => {
  inZone('Asia/Seoul');
  await render('/contact?product=bananas');
  await answer({ destination: 'Busan', 'contact.phone': '010 12', 'contact.email': 'ops@factory.example' });
  await click(field('consent.contact'));
  // Not on leaving the field: a message above the button moves it from under the press that caused it.
  await act(async () => field('contact.phone').dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: field('contact.email') })));
  assert.deepEqual(errors(), []);
  await send();
  assert.deepEqual(errors(), [c.errors.phone]);
  assert.equal(document.activeElement, field('contact.phone'));
  assert.equal(sendInquiry.mock.calls.length, 0);
  await answer({ 'contact.phone': '010-1234-5678' });
  assert.deepEqual(errors(), []);
  await send();
  assert.deepEqual([sent()[0].contact.phone, sent()[0].contact.preference], ['+821012345678', undefined]);
});

test('the email alone is enough: the company is optional and said to be missing; Email as the channel asks and sends no phone', async () => {
  inZone('Asia/Saigon');
  await render('/contact?product=bananas');
  await answer({ destination: 'Busan', 'contact.phone': '0912345678', 'contact.email': 'ops@factory.example' });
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
  await answer({ destination: 'Busan', ...CONTACT });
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

test('an ID belongs to the app it was typed for: never another\'s, there again on coming back; the consent is asked each time', async () => {
  await render('/contact?product=bananas');
  await answer({ destination: 'Busan', ...CONTACT, 'contact.phone': '+84912345678' });
  await click(field('consent.contact'));
  await click(radio('wechat'));
  assert.equal(country(), null);
  await answer({ 'contact.messaging': 'li_ming-88' });
  await click(field('consent.messaging'));
  for (const app of ['telegram', 'line', 'kakaotalk']) {
    await click(radio(app));
    assert.equal(field('contact.messaging').value, '', app);
    assert.equal(field('consent.messaging').ariaChecked, 'false', app);
    await click(field('consent.messaging'));
    await send();
    assert.equal(sendInquiry.mock.calls.length, 0, 'the account of this app is asked');
  }
  // A phone number is the buyer's own, whichever app uses it.
  for (const app of ['whatsapp', 'zalo']) {
    await click(radio(app));
    assert.ok(container.textContent.includes('+84 912 345 678'), app);
    assert.equal(field('consent.messaging').ariaChecked, 'false', app);
  }
  await click(radio('wechat'));
  assert.equal(field('contact.messaging').value, 'li_ming-88');
  assert.equal(field('consent.messaging').ariaChecked, 'false');
  await click(field('consent.messaging'));
  await send();
  assert.deepEqual([sent()[0].contact.preference, sent()[0].contact.messaging, sent()[0].contact.phone], ['wechat', 'li_ming-88', '']);
});

test('the consent to an app is for one inquiry: another service asks it again; the email draft names the app and the account', async () => {
  const assign = vi.fn();
  const { href, origin, pathname, search, hostname, protocol } = window.location;
  contactChannels.email = 'sales@hmv-sales.com';
  sendInquiry.mockResolvedValue({ status: 503, body: { error: 'unavailable' } });
  await render('/contact?service=logistics');
  await answer({ need: 'sea', ...SHIPMENT, ...CONTACT });
  await click(field('consent.contact'));
  await click(radio('wechat'));
  await answer({ 'contact.messaging': 'li_ming-88' });
  await click(field('consent.messaging'));
  await click(radio('agriculture'));
  assert.deepEqual([field('contact.messaging').value, field('consent.messaging').ariaChecked], ['li_ming-88', 'false']);
  await answer({ product: 'bananas' });
  await send();
  assert.equal(sendInquiry.mock.calls.length, 0);
  await click(field('consent.messaging'));
  await send();
  vi.stubGlobal('location', { href, origin, pathname, search, hostname, protocol, assign });
  try {
    await click($('[role="alert"] button'));
    assert.ok(decodeURIComponent(assign.mock.calls[0][0]).includes('Preferred contact: WeChat: li_ming-88'));
  } finally {
    vi.unstubAllGlobals();
  }
});

test('national digits typed before the country are read in the country chosen, even when they look like another country\'s', async () => {
  // Read as international numbers these are +1 380…, +20 2 555… (Egypt) and +91 2345… (India).
  for (const [typed, query, number] of [['13800138000', 'china', '+8613800138000'], ['2025550123', 'united states', '+12025550123'], ['912345678', 'vietnam', '+84912345678'], ['8613800138000', 'china', '+8613800138000'], ['008613800138000', 'china', '+8613800138000']]) {
    await again('/contact?product=bananas');
    await answer({ destination: 'Busan', 'contact.email': 'ops@factory.example' });
    // One key after the other, as on a keyboard: the field formats what is there each time.
    for (const digit of typed) await type(field('contact.phone'), field('contact.phone').value + digit);
    await click(field('consent.contact'));
    await send();
    assert.equal(sendInquiry.mock.calls.length, 0, `${typed}: not sent as a guess`);
    assert.deepEqual(errors(), [c.errors.phone]);
    assert.ok(!container.textContent.includes('International number'));
    await pick(query);
    await send();
    assert.equal(sent()[0].contact.phone, number, typed);
    sendInquiry.mockClear();
  }
});

test('digits without a country stay without one while the field is away, and after an edit', async () => {
  await render('/contact?product=bananas');
  await answer({ destination: 'Busan', 'contact.email': 'ops@factory.example', 'contact.phone': '13800138000' });
  await click(field('consent.contact'));
  await click(radio('email'));
  await click(radio('whatsapp'));
  await click(radio('email'));
  await click([...container.querySelectorAll('button')].find(b => b.textContent === 'Clear selection'));
  await answer({ 'contact.phone': field('contact.phone').value.slice(0, -1) + '1' });
  await send();
  assert.equal(sendInquiry.mock.calls.length, 0);
  assert.deepEqual(errors(), [c.errors.phone]);
  await pick('china');
  await send();
  assert.equal(sent()[0].contact.phone, '+8613800138001');
});

test('an international number keeps its own code; a later change of country is the buyer\'s, not a first choice', async () => {
  await render('/contact?product=bananas');
  await answer({ destination: 'Busan', 'contact.email': 'ops@factory.example' });
  await click(field('consent.contact'));
  for (const digit of '+8613800138000') await type(field('contact.phone'), field('contact.phone').value + digit);
  assert.equal(country().textContent, '+86');
  assert.ok(container.textContent.includes('International number: +86 138 0013 8000'));
  await pick('china');
  assert.ok(container.textContent.includes('International number: +86 138 0013 8000'));
  // Another country's code: the digits typed with the Chinese one are never presented as that country's number.
  await pick('vietnam');
  assert.ok(!container.textContent.includes('International number'));
  await answer({ 'contact.phone': '0912345678' });
  await send();
  assert.equal(sent()[0].contact.phone, '+84912345678');
  // Pasted over digits that had no country yet: the "+" is the buyer's, so nothing is left to ask.
  await again('/contact');
  await answer({ 'contact.phone': '138' });
  await act(async () => field('contact.phone').dispatchEvent(Object.assign(new Event('paste', { bubbles: true }), { clipboardData: { getData: () => '+8613800138000' } })));
  await answer({ 'contact.phone': '+8613800138000' });
  assert.ok(container.textContent.includes('International number: +86 138 0013 8000'));
});

test('the first country chosen, then another: the national digits stay and are read in the new one', async () => {
  await render('/contact?product=bananas');
  await answer({ 'contact.phone': '2025550123' });
  await pick('united states');
  assert.ok(container.textContent.includes('+1 202 555 0123'));
  await pick('canada');
  assert.equal(field('contact.phone').value.replace(/\D/g, ''), '2025550123');
  assert.ok(container.textContent.includes('+1 202 555 0123'));
});

test('the country is an option that can be pressed, and an empty search is announced where a screen reader already listens', async () => {
  await render();
  await click(country());
  const live = document.querySelector('[aria-live="polite"]');
  assert.equal(live.textContent, '');
  await type(search(), 'zzz');
  assert.equal(document.querySelector('[aria-live="polite"]'), live);
  assert.equal(live.textContent, 'No country found');
  await type(search(), 'japan');
  const option = document.querySelector('[role="option"]');
  assert.deepEqual([option.tagName, option.tabIndex, search().getAttribute('aria-activedescendant')], ['BUTTON', -1, option.id]);
  await click(option);
  assert.equal(country().textContent, '+81');
});

test('an inquiry not confirmed keeps its key and its answers while another service is used, even after that one was sent', async () => {
  const unconfirmed = { status: 502, body: { error: 'unconfirmed' } };
  sendInquiry.mockResolvedValue(unconfirmed);
  await render('/contact?product=bananas');
  await answer({ destination: 'Busan', 'volume.amount': '2', ...CONTACT });
  await click(field('consent.contact'));
  await send();
  const [first] = sent();
  await click(radio('sourcing'));
  assert.equal($('[role="alert"]'), null, 'the failure was the other service\'s');
  await answer({ 'sourcing.category': 'packaging-materials', 'sourcing.description': 'Kraft paper bags', destination: 'Tokyo', 'volume.amount': '20' });
  await send();
  const [second] = sent();
  assert.notEqual(second.idempotencyKey, first.idempotencyKey);
  await click(radio('agriculture'));
  assert.equal($('[role="alert"]').textContent, c.unconfirmed);
  await send();
  assert.deepEqual(sent()[0], first, 'an exact retry, under the same key');
  await click(radio('sourcing'));
  await send();
  assert.deepEqual(sent()[0], second);
  // The second one is accepted and a new form started: the first can still be retried as it was.
  sendInquiry.mockResolvedValue(ACCEPTED);
  await send();
  await click($('button[class*="min-h-11"]'));
  sendInquiry.mockResolvedValue(unconfirmed);
  await click(radio('agriculture'));
  await answer(CONTACT);
  await click(field('consent.contact'));
  await send();
  assert.deepEqual(sent()[0], first);
  assert.equal($('[role="alert"]').textContent, c.unconfirmed);
  // Other content is another inquiry; the first content again is the first one.
  await answer({ destination: 'Incheon' });
  await send();
  assert.notEqual(sent()[0].idempotencyKey, first.idempotencyKey);
  await answer({ destination: 'Busan' });
  await send();
  assert.equal(sent()[0].idempotencyKey, first.idempotencyKey);
});

test('the retry says which request it sends: changed contact details make a new one, and the ones sent can be put back', async () => {
  sendInquiry.mockResolvedValue({ status: 502, body: { error: 'unconfirmed' } });
  await render('/contact?product=bananas');
  await answer({ destination: 'Busan', ...CONTACT, 'contact.phone': '+84912345678' });
  await click(field('consent.contact'));
  await send();
  const [first] = sent();
  await click(radio('logistics'));
  await answer({ 'contact.email': 'other@factory.example', 'contact.phone': '+81312345678' });
  await click(radio('agriculture'));
  assert.ok($('[role="alert"]').textContent.startsWith(c.changed));
  assert.equal($('button[type="submit"]').textContent, c.submit, 'not a retry');
  await click($('[role="alert"] button'));
  assert.equal(field('contact.email').value, 'ops@factory.example');
  assert.ok(container.textContent.includes('+84 912 345 678'));
  assert.equal($('[role="alert"]').textContent, c.unconfirmed);
  assert.equal($('button[type="submit"]').textContent, c.retry);
  await send();
  assert.deepEqual(sent()[0], first);
});

test('while an earlier inquiry may be stored it can be put back, and no email draft is offered, whatever became of a later one', async () => {
  contactChannels.email = 'sales@hmv-sales.com';
  sendInquiry.mockResolvedValue({ status: 502, body: { error: 'unconfirmed' } });
  await render('/contact?product=bananas');
  await answer({ destination: 'Busan', ...CONTACT });
  await click(field('consent.contact'));
  await send();
  await answer({ destination: 'Incheon' });
  sendInquiry.mockResolvedValue({ status: 502, body: { error: 'failed' } });
  await send();
  assert.equal($('[role="alert"]').textContent, c.failed + c.changed + c.restore);
  await answer({ destination: 'Busan' });
  assert.equal($('[role="alert"]').textContent, c.unconfirmed);
  // Another version is accepted: the first one is still not confirmed.
  await answer({ destination: 'Incheon' });
  sendInquiry.mockResolvedValue(ACCEPTED);
  await send();
  await click($('button[class*="min-h-11"]'));
  assert.equal($('[role="alert"]').textContent, c.changed + c.restore);
  await click($('[role="alert"] button'));
  await click(field('consent.contact'));
  sendInquiry.mockResolvedValue({ status: 503, body: { error: 'unavailable' } });
  await send();
  assert.equal(sent()[0].idempotencyKey, sendInquiry.mock.calls[0][0].idempotencyKey);
  assert.equal($('[role="alert"]').textContent, c.unconfirmed);
  // Accepted itself, it leaves nothing to warn of.
  sendInquiry.mockResolvedValue(ACCEPTED);
  await send();
  await click($('button[class*="min-h-11"]'));
  assert.equal($('[role="alert"]'), null);
});

test('an accepted inquiry gives its key up, and a key refused as used (409) is replaced', async () => {
  await render('/contact?product=bananas');
  const once = async () => {
    await answer({ product: 'bananas', destination: 'Busan', ...CONTACT });
    await click(field('consent.contact'));
    await send();
    return sent()[0].idempotencyKey;
  };
  const accepted = await once();
  await click($('button[class*="min-h-11"]'));
  sendInquiry.mockResolvedValue({ status: 409, body: { error: 'conflict' } });
  const refused = await once();
  assert.notEqual(refused, accepted, 'the same content on purpose is a new inquiry');
  await send();
  assert.notEqual(sent()[0].idempotencyKey, refused);
});

test('an amount goes with its unit: never into another unit when the service or the product changes', async () => {
  await render('/contact?service=sourcing');
  const unit = () => $(`[aria-label="${c.unit}"]`);
  await answer({ 'volume.amount': '50', ...CONTACT });
  await type(unit(), 'kg');
  await click(radio('agriculture'));
  assert.deepEqual([field('volume.amount').value, unit().value], ['', 'containers']);
  assert.equal($('[role="alert"]').textContent, c.quantityAgain.replace('{quantity}', '50 kg'));
  // Optional here: left empty, no amount is sent.
  await answer({ product: 'bananas', destination: 'Busan' });
  await click(field('consent.contact'));
  sendInquiry.mockResolvedValue({ status: 503, body: { error: 'unavailable' } });
  await send();
  assert.equal(sent()[0].volume?.amount || '', '');
  await answer({ 'volume.amount': '2' });
  assert.equal(container.textContent.includes('50 kg'), false);
  await send();
  assert.deepEqual(sent()[0].volume, { amount: '2', unit: 'containers' });
  // Back: Sourcing still has what was typed there.
  await click(radio('sourcing'));
  assert.deepEqual([field('volume.amount').value, unit().value], ['50', 'kg']);
});

test('the unit on screen is the unit of what is typed: AgriTrade to Sourcing and one product to another keep the pair', async () => {
  await render();
  const pair = () => [field('volume.amount').value, $(`[aria-label="${c.unit}"]`).value];
  await answer({ 'volume.amount': '3' });
  // Dried cassava chips start in tonnes a month: 3 containers never become 3 tonnes.
  await answer({ product: 'dried-cassava-chips' });
  assert.deepEqual(pair(), ['3', 'containers']);
  await click(radio('sourcing'));
  assert.deepEqual(pair(), ['3', 'containers']);
  assert.equal($('[role="alert"]'), null);
});

test('a service without a quantity keeps no unit: passing through it never gives an amount an older unit', async () => {
  for (const between of ['logistics', 'fulfillment']) {
    await again('/contact?service=sourcing');
    await answer({ 'volume.amount': '50' });
    await type($(`[aria-label="${c.unit}"]`), 'mt');
    await click(radio(between));
    await click(radio('sourcing'));
    await answer({ 'volume.amount': '3' });
    await type($(`[aria-label="${c.unit}"]`), 'containers');
    await click(radio(between));
    await click(radio('agriculture'));
    await answer({ product: 'dried-cassava-chips' });
    assert.deepEqual([field('volume.amount').value, $(`[aria-label="${c.unit}"]`).value], ['3', 'containers'], between);
  }
});

test('an email draft only after a definite failure and with a commercial mailbox; never for one that may be stored, never a lead', async () => {
  const assign = vi.fn();
  const { href, origin, pathname, search, hostname, protocol } = window.location;
  vi.stubGlobal('location', { href, origin, pathname, search, hostname, protocol, assign });
  const offered = () => [...container.querySelectorAll('[role="alert"] button')];
  const failed = { status: 502, body: { error: 'failed' } };
  try {
    for (const mailbox of [undefined, 'not an address', 'sales@example.com']) {
      contactChannels.email = mailbox;
      sendInquiry.mockResolvedValue(failed);
      await again('/contact?service=sourcing');
      await answer(CASES.sourcing.answers);
      await click(field('consent.contact'));
      await send();
      assert.equal($('[role="alert"]').textContent, c.failed);
      assert.equal(offered().length, 0, String(mailbox));
    }
    contactChannels.email = 'sales@hmv-sales.com';
    for (const [id, product, wanted] of [['agriculture', 'Product: Cavendish bananas', []], ['logistics', 'Product: General Logistics Inquiry', ['Service needed: Ocean freight', 'Market: United States', 'Origin: Binh Duong, Vietnam', 'Cargo: Cartons of machine parts', 'Estimated volume: 3 CBM']], ['sourcing', 'Product: Kraft paper bags', ['Estimated volume: 20 MT', 'Destination: Busan']]]) {
      sendInquiry.mockResolvedValue(failed);
      await again(`/contact?service=${id}`);
      await answer(CASES[id].answers);
      await click(field('consent.contact'));
      await send();
      assert.equal(offered().length, 1, id);
      await click(offered()[0]);
      const url = decodeURIComponent(assign.mock.calls.at(-1)[0]);
      assert.ok(url.startsWith('mailto:sales@hmv-sales.com?'), url);
      for (const line of [product, 'Company: Factory Co', 'Business email: ops@factory.example', ...wanted]) assert.ok(url.includes(line), `${id}: ${line} in ${url}`);
      assert.ok(!container.textContent.includes(c.sent.title));
      // It may be stored now: no draft, also when a later attempt fails outright.
      for (const answered of [{ status: 502, body: { error: 'unconfirmed' } }, { status: 503, body: { error: 'unavailable' } }]) {
        sendInquiry.mockResolvedValue(answered);
        await send();
        assert.equal($('[role="alert"]').textContent, c.unconfirmed);
        assert.equal(offered().length, 0);
      }
    }
    // No answer at all, or a server error that is not the endpoint's own word (an empty, HTML or malformed body is read as {}): it may
    // be stored as well.
    const silent = [500, 502, 503, 504].flatMap(status => [{}, { error: { code: status, message: 'gateway' } }].map(body => async () => ({ status, body })));
    for (const outcome of [() => Promise.reject(new TypeError('Failed to fetch')), ...silent]) {
      sendInquiry.mockImplementation(outcome);
      await again('/contact');
      await answer(CASES.agriculture.answers);
      await click(field('consent.contact'));
      await send();
      assert.equal($('[role="alert"]').textContent, c.unconfirmed);
      assert.equal(offered().length, 0);
    }
    // HMV Global Commerce Network has no draft, as before.
    sendInquiry.mockReset().mockResolvedValue(failed);
    await again('/contact?service=fulfillment');
    await answer(CASES.fulfillment.answers);
    await click(field('consent.contact'));
    await send();
    assert.equal($('[role="alert"]').textContent, c.failed);
    assert.equal(offered().length, 0);
    assert.deepEqual(window.dataLayer, []);
  } finally {
    vi.unstubAllGlobals();
  }
});

test('a failed send keeps the answers and offers the retry, under the same key; a changed inquiry takes a new one', async () => {
  sendInquiry.mockResolvedValue({ status: 503, body: { error: 'unavailable' } });
  await render('/contact?service=logistics');
  await answer({ need: 'sea', ...SHIPMENT, ...CONTACT });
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
