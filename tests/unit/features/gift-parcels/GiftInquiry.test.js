// @vitest-environment jsdom
import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { TestRouter } from '../../../support/TestRouter.jsx';
import { LANES } from '@/data/logistics/giftSeason.js';
import { GiftInquiry } from '@/features/gift-parcels/GiftInquiry.jsx';
import { StatusRequest } from '@/features/parcel-status/StatusRequest.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
Element.prototype.scrollIntoView ??= () => {};
const refresh = vi.hoisted(() => vi.fn());
vi.mock('@/lib/navigation', async importOriginal => ({ ...await importOriginal(), useRefresh: () => refresh }));
const NOW = Date.parse('2027-01-04T09:00:00+07:00');
const NONE = { route: '', role: '', from: '' };

let container, root;
beforeEach(() => {
  container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
  window.dataLayer = [];
});
afterEach(async () => {
  await act(() => root.unmount());
  container.remove();
  sessionStorage.clear();
  delete window.dataLayer;
  vi.unstubAllGlobals();
  refresh.mockClear();
});
const show = (Form, props) => act(() => root.render(h(TestRouter, { path: '/vi/gui-qua-tu-viet-nam' }, h(Form, { lang: 'vi', trial: false, intake: true, ...props }))));
const gift = (hint = {}, over = {}) => show(GiftInquiry, { now: NOW, live: false, lanes: LANES, hint: { ...NONE, ...hint }, ...over });
const $ = selector => container.querySelector(selector);
const type = (id, value) => act(() => {
  const element = $(`#${id}`);
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(element), 'value').set.call(element, value);
  element.dispatchEvent(new Event('input', { bubbles: true }));
});
const press = element => act(() => element.click());
const label = text => [...container.querySelectorAll('label')].find(l => l.textContent.trim().startsWith(text)).querySelector('button');
const send = async () => { await act(async () => { $('button[type=submit]').click(); await new Promise(done => setTimeout(done, 20)); }); };
const events = name => window.dataLayer.filter(({ event }) => event === name);
const accepts = body => vi.fn(async () => Response.json(body, { status: 201 }));

test('a link from the homepage: the country and the role are there already; four answers and it is sent, with its reference and no form left', async () => {
  await gift({ route: 'NZ', role: 'family', from: 'home_destination' });
  assert.equal($('#inquiry-to').value, 'New Zealand');
  assert.equal($('[role=radio][value=family]').getAttribute('aria-checked'), 'true');
  assert.match($('[data-request]').textContent, /HMV kiểm tra khả năng vận chuyển của tuyến này/);
  assert.match($('button[type=submit]').textContent, /Nhờ HMV kiểm tra tuyến/);
  assert.doesNotMatch(container.textContent, /công ty|kịp Tết/i);
  await press(label('Áo dài'));
  await type('inquiry-name', 'Nguyen Van Test');
  await press(label('Zalo'));
  await type('inquiry-reach', '+81 90 1234 5678');
  await press($('#inquiry-consent'));
  const post = accepts({ reference: 'HMV-2027-QWERTY' });
  vi.stubGlobal('fetch', post);
  // Zalo needs its own consent: the first is not taken for it.
  await send();
  assert.equal(post.mock.calls.length, 0);
  assert.equal(document.activeElement.id, 'inquiry-messaging');
  await press($('#inquiry-messaging'));
  await send();
  const [url, { body }] = post.mock.calls[0];
  const sent = JSON.parse(body);
  assert.deepEqual([url, sent.form, sent.to, sent.role, sent.kinds, sent.from, sent.contact.preference, sent.contact.company], ['/api/gift-parcel', 'request', 'NZ', 'family', ['clothes'], 'home_destination', 'zalo', undefined]);
  assert.match($('[data-sent]').textContent, /Yêu cầu đã được gửi[\s\S]*HMV-2027-QWERTY[\s\S]*Đây là mã tư vấn, chưa phải mã vận đơn/);
  assert.equal(container.querySelectorAll('form').length, 0);
  assert.deepEqual(events('generate_lead'), [{ event: 'generate_lead', product: 'gift-parcel-review', locale: 'vi', route: 'gift_route', category: 'route', destination: 'nz', role: 'family', campaign: 'tet_2027' }]);
  assert.equal(events('form_start').length, 1);
  assert.doesNotMatch(JSON.stringify(window.dataLayer), /Nguyen|1234|QWERTY/);
});

test('nothing answered: the first thing missing takes the focus, nothing is sent, nothing is counted as a lead', async () => {
  await gift();
  const post = accepts({ reference: 'HMV-2027-AAAAAA' });
  vi.stubGlobal('fetch', post);
  await send();
  assert.equal(document.activeElement.id, 'inquiry-to');
  for (const said of ['Chọn nơi nhận quà.', 'Chọn vai trò của bạn.', 'Chọn ít nhất một nhóm.', 'Nhập tên của bạn.', 'Chọn một cách liên hệ.', 'Cần có sự đồng ý này.']) assert.ok(container.textContent.includes(said), said);
  assert.deepEqual([post.mock.calls.length, events('generate_lead').length], [0, 0]);
});

test('the U.S. does not take meat, egg, dairy or bird’s nest: said as soon as it is chosen, and not of another country', async () => {
  await gift({ route: 'US' });
  await press(label('Có thịt'));
  assert.match($('#inquiry-kinds-error').textContent, /Tuyến đi Mỹ không nhận/);
  await act(() => root.unmount());
  root = createRoot(container);
  await gift({ route: 'DE' });
  await press(label('Có thịt'));
  assert.equal($('#inquiry-kinds-error'), null);
});

test('no success without the server’s word: refused, unanswered or a TEST record; a lane stopped meanwhile has the page asked for again', async () => {
  await gift({ route: 'US', role: 'sender' });
  await press(label('Thiệp'));
  await type('inquiry-name', 'Nguyen Van Test');
  await press(label('Email'));
  await type('inquiry-reach', 'khach@example.com');
  await press($('#inquiry-consent'));
  vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch'); }));
  await send();
  assert.match(container.textContent, /HMV chưa xác nhận được kết quả/);
  const key = JSON.parse(vi.mocked(fetch).mock.calls[0][1].body).idempotencyKey;
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ error: 'invalid', fields: ['laneNotOpen'] }, { status: 400 })));
  await send();
  assert.match(container.textContent, /tạm ngưng nhận yêu cầu cho điểm đến này/);
  assert.equal(refresh.mock.calls.length, 1);
  assert.equal($('[data-sent]'), null);
  const post = accepts({ reference: 'HMV-2027-TESTED', test: true });
  vi.stubGlobal('fetch', post);
  await send();
  assert.equal(JSON.parse(post.mock.calls[0][1].body).idempotencyKey, key);
  assert.ok($('[data-sent]'));
  assert.equal(events('generate_lead').length, 0);
});

test('a country or a role changed in the form stands in the address, with the campaign’s tags, for who comes back to the page', async () => {
  history.replaceState(null, '', '/vi/gui-qua-tu-viet-nam?from=home_family&to=jp&as=family&utm_source=facebook#request');
  await gift({ route: 'JP', role: 'family', from: 'home_family' });
  assert.equal(location.search, '?from=home_family&to=jp&as=family&utm_source=facebook');
  await type('inquiry-to', 'uc');
  await act(() => $('#inquiry-to').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })));
  assert.equal($('#inquiry-to').value, 'Úc');
  await press($('[role=radio][value=sender]'));
  assert.equal(location.search + location.hash, '?from=home_family&to=au&as=sender&utm_source=facebook#request');
  assert.equal(sessionStorage.getItem('hmv_chosen_country'), 'AU');
  // The same country again is no second choice.
  await type('inquiry-to', 'uc');
  await act(() => $('#inquiry-to').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })));
  assert.deepEqual(events('destination_select').map(({ destination }) => destination), ['au']);
  // What they write of themselves or the gift never goes there.
  await type('inquiry-name', 'Nguyen Van Test');
  assert.doesNotMatch(location.href, /Nguyen/);
  history.replaceState(null, '', '/');
});

test('a review copy simulates and shows how HMV would record it; with the intake off, the way to the Contact page', async () => {
  await gift({ route: 'KR', role: 'sender' }, { intake: false, trial: true });
  await press(label('Thiệp'));
  await type('inquiry-name', 'Nguyen Van Test');
  await press(label('Điện thoại'));
  await type('inquiry-reach', '+84912345678');
  await press($('#inquiry-consent'));
  await send();
  assert.match($('[data-simulated]').textContent, /Chưa có gì gửi tới HMV[\s\S]*Gift Parcel Quotation[\s\S]*South Korea \(KR\)[\s\S]*TET_2027/);
  await gift({}, { intake: false });
  assert.equal($('button[type=submit]'), null);
  assert.ok($('form a[href^="/vi/contact"]'));
});

test('the language changed: the answers go along, the consent is asked for again', async () => {
  await gift({ route: 'JP' });
  await type('inquiry-name', 'Nguyen Van Test');
  await press($('#inquiry-consent'));
  window.dispatchEvent(new Event('hmv:language-switch'));
  await act(() => root.unmount());
  root = createRoot(container);
  await gift();
  assert.deepEqual([$('#inquiry-to').value, $('#inquiry-name').value, $('#inquiry-consent').getAttribute('aria-checked')], ['Nhật Bản', 'Nguyen Van Test', 'false']);
});

test('where is my parcel: an inquiry reference is told apart, no status is ever shown, and it is no lead', async () => {
  await show(StatusRequest);
  await type('status-code', 'HMV-2027-ABCDEF');
  assert.match(container.textContent, /Đây là mã tư vấn, không phải mã vận đơn/);
  await type('status-code', 'AB123456789VN');
  assert.doesNotMatch(container.textContent, /Đây là mã tư vấn, không phải mã vận đơn/);
  await send();
  assert.equal(document.activeElement.id, 'status-name');
  await type('status-name', 'Nguyen Van Test');
  await type('status-phone', '+84912345678');
  await press($('#status-consent'));
  const post = accepts({ reference: 'HMV-2027-STATUS' });
  vi.stubGlobal('fetch', post);
  await send();
  assert.equal(post.mock.calls[0][0], '/api/parcel-status');
  assert.match($('[data-sent]').textContent, /HMV-2027-STATUS[\s\S]*Đây không phải mã vận đơn/);
  assert.deepEqual(window.dataLayer, [{ event: 'parcel_status_request', locale: 'vi' }]);
});
