// @vitest-environment jsdom
import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { TestRouter } from '../../../support/TestRouter.jsx';
import { resolve } from '@/data/localized.js';
import { HANDOVER, HANDOVER_SAMPLE } from '@/data/logistics/handover';
import { amendResponse, quoteResponse, registrationResponse, viewResponse } from '@/next/parcels/service';
import { situationOf } from '@/next/parcels/situation';

// The whole journey as a customer walks it, with the server's own handlers behind it: what the page asks, shows and sends is what they answer.
// Layout, focus on a real screen, Back and the other language are in tests/next/parcels.local-build.spec.js.
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
Element.prototype.scrollIntoView = () => {};

const AT = '2027-01-10T09:00';
const PAGE = { vi: '/vi/gui-hang-quoc-te', en: '/international-parcels' };
const HANDLERS = { GET: viewResponse, POST: registrationResponse, PATCH: amendResponse };
const kept = () => [...(globalThis.hmvTrialParcels ?? new Map()).values()].map(({ record }) => record);

let container, root, calls, failing;
/** The server: the handlers themselves; `failing(call)` may answer first, or throw as a lost connection does. */
async function server(url, { method = 'GET', headers, body } = {}) {
  const call = { url, method, body: body && JSON.parse(body) };
  calls.push(call);
  const handler = url.startsWith('/api/parcel-quote') ? quoteResponse : HANDLERS[method];
  return await failing?.(call) ?? handler(new Request(`https://example.test${url}`, { method, headers, body }));
}

beforeEach(() => {
  calls = [];
  failing = null;
  vi.stubGlobal('fetch', vi.fn(server));
  window.dataLayer = [];
});
afterEach(async () => {
  await leave();
  sessionStorage.clear();
  localStorage.clear();
  globalThis.hmvTrialParcels?.clear();
  delete window.dataLayer;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.resetModules();
});
async function leave() {
  if (root) await act(() => root.unmount());
  container?.remove();
  root = null;
}

/** Opens the page as a browser does: its address first, then a journey that knows nothing of the one before but what the tab kept. */
async function open(query = '', { lang = 'vi', hash = '', ...over } = {}) {
  await leave();
  vi.resetModules();
  const address = `${PAGE[lang]}?at=${AT}${query && '&'}${query}`;
  history.replaceState(null, '', `${address}${hash}`);
  const { ParcelJourney } = await import('@/features/parcels/ParcelJourney');
  const { now, states } = await situationOf(Object.fromEntries(new URLSearchParams(address.split('?')[1])));
  const handover = { ...resolve(HANDOVER_SAMPLE, lang), now };
  container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
  await act(() => root.render(h(TestRouter, { path: address }, h(ParcelJourney, { lang, states, priced: ['out-US'], trial: true, intake: true, handover, crumbs: null, ...over }))));
}
const $ = selector => container.querySelector(selector);
const all = selector => [...container.querySelectorAll(selector)];
const text = (selector = '#root') => (selector === '#root' ? container : $(selector))?.textContent ?? '';
const step = () => text('#step-title');
/** Waits, as a visitor does, until the page shows it. */
const until = (isThere, what = String(isThere)) => act(() => vi.waitFor(() => assert.ok(isThere(), what), { timeout: 4000, interval: 10 }));
const write = (id, value) => act(() => {
  const element = $(`#${id}`);
  assert.ok(element, `#${id}`);
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(element), 'value').set.call(element, value);
  element.dispatchEvent(new Event(element.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
});
const writeAll = async values => { for (const [id, value] of Object.entries(values)) await write(id, value); };
/** A press, and what it sets off up to the first wait for anything else. */
const press = element => act(async () => { element.click(); await new Promise(done => setTimeout(done)); });
const button = name => all('button').find(({ textContent }) => textContent.trim() === name);
const radio = name => all('label').find(({ textContent }) => textContent.trim().startsWith(name)).querySelector('input, [role=radio]');
const key = (id, name) => act(() => { $(`#${id}`).dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true })); });
/** A place, as it is searched for: where several answer, none is taken until it has been moved to. */
async function pick(id, query) {
  await write(id, query);
  if (!$(`#${id}`).getAttribute('aria-activedescendant')) await key(id, 'ArrowDown');
  await key(id, 'Enter');
}
const events = name => window.dataLayer.filter(({ event }) => event === name);

/** Áo dài as a gift, 2 kg in a box of 30 × 20 × 20 cm, from Ho Chi Minh City to California. */
async function describe({ vn = 'ho chi minh', zip = '92683', purpose = 'Quà tặng', kg = '2', l = '30', w = '20', h: height = '20', kind = 'clothes', name = 'Áo dài lụa' } = {}) {
  await pick('parcel-vn', vn);
  if (zip) await write('parcel-zip', zip);
  await writeAll({ 'parcel-i0-kind': kind, 'parcel-i0-name': name, 'parcel-kg': kg, 'parcel-l': l, 'parcel-w': w, 'parcel-h': height });
  await press(radio(purpose));
}
const toServices = async (name = 'Xem gói vận chuyển') => {
  await press(button(name));
  await until(() => $('[data-package], [data-stopped], #why-title'));
};
const PRIORITY = '[data-package=priority] [role=radio]';
async function toOrder(pkg = PRIORITY) {
  await open('to=us');
  await describe();
  await toServices();
  await press($(pkg));
  await press(button('Tiếp tục'));
  assert.equal(step(), 'Xác nhận đơn gửi');
}
const PEOPLE = { 'order-name': 'Nguoi Thu Mot', 'order-phone': '+84 900000001', 'order-recipientName': 'Nguoi Thu Hai', 'order-recipientPhone': '+1 5550100001', 'order-street': '1 Example St', 'order-town': 'Westminster', 'order-amount0': '1.500.000' };
async function fillOrder(values = PEOPLE, ticks = ['agree', 'people', 'goods']) {
  await press(radio('Tôi gửi'));
  await writeAll(values);
  if ($('#order-origin')) await press($('#order-origin'));
  for (const name of ticks) await press($(`#order-${name}`));
}
const register = async () => {
  await press(button('Đăng ký gửi kiện'));
  await until(() => $('[data-code]'));
};
const state = () => $('[data-registration]').dataset.registration;
const NEXT = 'section[aria-labelledby=next-title]';

test('from Vietnam, to the end: each step says what it still needs, and nobody at HMV is asked for anything', async () => {
  await open('from=home_destination&to=us');
  // Everything that is missing is said at once, and the first of it is where the reader goes on.
  await press(button('Xem gói vận chuyển'));
  assert.equal(document.activeElement, $('#parcel-vn'));
  assert.deepEqual(all('[data-slot=field-error], [id$="-error"]').map(({ id }) => id).filter(Boolean), ['parcel-vn-error', 'parcel-zip-error', 'parcel-region-error', 'parcel-i0-kind-error', 'parcel-i0-name-error', 'parcel-purpose-error', 'parcel-kg-error', 'parcel-l-error']);
  await describe();
  assert.equal($('#parcel-region').value, 'California');
  await toServices();
  // Nothing is chosen for the customer, and the way on says so.
  assert.equal(all('[role=radio][aria-checked=true]').length, 0);
  await press(button('Tiếp tục'));
  assert.match(text('#service-package-error'), /Chọn một gói/);
  assert.match(text('[data-package=economy]'), /Tiết kiệm.*Kiện tới 10 kg, mỗi cạnh tới 60 cm.*1\.000\.000/);
  assert.match(text('[data-package=priority]'), /Đề xuất.*1\.500\.000/);
  assert.match(text('[data-package=premium]'), /HMV báo cước và thời gian giao.*HMV báo giá/);
  assert.match(text(), /chưa công bố thời gian giao/);
  assert.match(text(), /Đóng lại thùng không đủ chắc, chỉ khi phát sinh: 80\.000/);
  await press($(PRIORITY));
  assert.match(text('[data-addon=pickup]'), /HMV đến lấy kiện tại .*50\.000/);
  await press($('[data-addon=pickup] [role=checkbox]'));
  await press($('[data-addon=giftWrap] [role=checkbox]'));
  await press($('[data-addon=packing] [role=checkbox]'));
  await press($('[data-addon=packing] [role=checkbox]'));
  assert.match(text('section[aria-labelledby=summary-title]'), /1\.750\.000/);
  await press(button('Tiếp tục'));

  await press(button('Đăng ký gửi kiện'));
  assert.equal(document.activeElement, $('#order-role'));
  await fillOrder({ ...PEOPLE, 'order-pickupStreet': '12 Duong Thu', 'order-pickupWard': 'Phuong Thu' });
  await register();
  assert.equal(state(), 'REGISTERED_AWAITING_HANDOVER');
  const [record] = kept();
  assert.equal(text('[data-code]'), record.reference);
  assert.match(record.reference, /^HMV-P-\d{4}-[A-Z0-9]{6}$/);
  assert.deepEqual([record.total, record.choice.addOns, record.parcel.purpose, record.declared.origin, record.source.cta], [1_750_000, ['pickup', 'giftWrap'], 'gift', 'here', 'home_event_destination']);
  assert.match(text(), /HMV liên hệ để hẹn giờ lấy hàng/);
  // What the page shows of it names nobody.
  assert.doesNotMatch(text(), /Nguoi Thu|900000001|Example St/);
  assert.equal(location.hash, `#${record.reference}.${record.viewKey}`);
  assert.deepEqual(['form_start', 'parcel_price_view', 'parcel_package_select', 'parcel_service_add', 'parcel_service_remove', 'parcel_registration', 'generate_lead'].map(name => events(name).length), [1, 1, 1, 3, 1, 0, 0]);
});

test('brought to HMV: where and when is on the page before and after, so that nobody has to call; the next parcel keeps the places and the people', async () => {
  await toOrder();
  const points = () => all('[data-point]').map(({ dataset }) => dataset.point);
  // The sender's own area first. 10 January 2027 is a Sunday.
  assert.deepEqual(points(), ['south', 'north']);
  assert.match(text('[data-point=south]'), /Mở cửa lúc 08:00, .*11\/1/);
  assert.match(text('[data-handover]'), /Nghỉ từ 4\/2\/2027 đến 10\/2\/2027.*Địa chỉ ví dụ/);
  await fillOrder();
  await register();
  assert.deepEqual(points(), ['south', 'north']);
  assert.match(text(NEXT), /một trong các điểm dưới đây/);
  await press(button('Đăng ký thêm kiện'));
  assert.equal(step(), 'Thông tin kiện hàng');
  assert.deepEqual(['vn', 'region', 'i0-name', 'kg'].map(name => $(`#parcel-${name}`).value), ['TP. Hồ Chí Minh', 'California', '', '']);
  assert.equal(all('#parcel-purpose[aria-checked=true]').length, 0);
  await describe({ name: 'Khăn lụa' });
  await toServices();
  await press($(PRIORITY));
  await press(button('Tiếp tục'));
  assert.deepEqual(['name', 'recipientName', 'amount0'].map(name => $(`#order-${name}`).value), ['Nguoi Thu Mot', 'Nguoi Thu Hai', '']);
  assert.ok(['agree', 'people', 'goods'].every(name => $(`#order-${name}`).getAttribute('aria-checked') === 'false'));
});

test('without an approved address HMV makes contact, and the page says so', async () => {
  await open('to=us', { handover: { ...resolve(HANDOVER, 'vi'), now: Date.parse(`${AT}:00+07:00`) } });
  await describe();
  await toServices();
  await press($(PRIORITY));
  await press(button('Tiếp tục'));
  assert.equal($('[data-handover]'), null);
  assert.match(text('#parcel-order'), /HMV liên hệ để hẹn nơi và giờ nhận/);
  await fillOrder();
  await register();
  assert.match(text(NEXT), /HMV liên hệ để hẹn nơi và giờ nhận kiện/);
});

test('what customs asks: a value for each line, where it was made, and what the purpose means in the U.S.; never that a parcel is free of duty', async () => {
  await open('to=us');
  await describe();
  await press(button('Thêm món khác'));
  await writeAll({ 'parcel-i1-kind': 'paper', 'parcel-i1-name': 'Thiệp Tết', 'parcel-i1-qty': '3' });
  await toServices();
  await press($(PRIORITY));
  await press(button('Tiếp tục'));
  assert.match(text('label[for=order-amount1]'), /Thiệp Tết \(cả 3 món\)/);
  assert.equal($('[data-duty]').dataset.duty, 'gift');
  await write('order-currency', 'USD');
  await writeAll({ 'order-amount0': '80', 'order-amount1': '20' });
  assert.match(text('#parcel-order'), /Tổng giá trị khai báo: 100 USD/);
  assert.equal($('[data-above]'), null);
  // A hundred is exempt as a true gift; a dollar more, and none of it is.
  await write('order-amount1', '21');
  assert.ok($('[data-above]'));
  await press(radio('Có món ở nước khác'));
  await write('order-madeIn', 'thiệp: Trung Quốc');
  // A line fewer: the values are asked again, because one of them was another line's.
  await press(all('button').find(({ textContent }) => textContent.trim() === 'Sửa'));
  await press($('[aria-label="Bỏ món 1"]'));
  await write('parcel-i0-name', 'Thiệp và bao lì xì');
  await press(radio('Đồ dùng của'));
  await toServices();
  assert.ok($('[data-notice]'));
  await press(button('Tiếp tục'));
  assert.deepEqual([$('#order-amount0').value, $('[data-duty]').dataset.duty, $('#order-madeIn').value], ['', 'own', 'thiệp: Trung Quốc']);
  for (const { textContent } of all('[data-duty]')) assert.match(textContent, /Hải quan (quyết định|xét từng kiện)/);
});

test('to Vietnam: no price of the other direction; one request, with no more than a way to answer it, and it is a lead', async () => {
  await open('way=in&to=us', { lang: 'en' });
  await pick('parcel-vn', 'da nang');
  await writeAll({ 'parcel-zip': '77036', 'parcel-i0-kind': 'clothes', 'parcel-i0-name': 'Coats', 'parcel-kg': '5' });
  await press($('#parcel-unsized'));
  await press(radio('A gift'));
  await press(button('Check this parcel'));
  await until(() => $('#why-title'));
  assert.equal(all('[data-package]').length, 0);
  assert.match(text('section[aria-labelledby=why-title]'), /prices of their own.*still missing/);
  await press(radio('A faster delivery'));
  assert.match(text('[data-addon=pickup]'), /checks whether it can collect/);
  await press($('[data-addon=pickup] [role=checkbox]'));
  await press(button('Request a quotation'));
  assert.equal($('#parcel-order details').open, false);
  await press(radio('I am sending it'));
  // What may wait stays open once the reader has opened it, also when they take back the only word they wrote there.
  $('#parcel-order details').open = true;
  await write('order-recipientName', 'N');
  await write('order-recipientName', '');
  assert.equal($('#parcel-order details').open, true);
  await press(radio('WhatsApp'));
  await writeAll({ 'order-name': 'Nguoi Thu Mot', 'order-phone': '+1 5550100001' });
  await press($('#order-agree'));
  await press(button('Send the request'));
  // A message on an app is asked about first.
  assert.equal(document.activeElement, $('#order-messaging'));
  await press($('#order-messaging'));
  await press(button('Send the request'));
  await until(() => $('[data-code]'));
  assert.equal(state(), 'AWAITING_HMV_PRICE');
  assert.match(text('[data-registration]'), /Waiting for HMV’s quotation.*A faster delivery/);
  assert.equal($('[data-try]'), null);
  assert.deepEqual([kept()[0].total, kept()[0].parcel.way, kept()[0].declared], [null, 'in', null]);
});

test('a way of writing by email asks for an address; somebody who arranges it names both people, and who pays', async () => {
  await toOrder('[data-package=economy] [role=radio]');
  await press(radio('Tôi đặt giúp'));
  await press(radio('Email'));
  await writeAll({ ...PEOPLE, 'order-senderName': 'Nguoi Thu Ba', 'order-senderPhone': '+84 900000002', 'order-note': 'Gọi trước khi giao' });
  await press(radio('Người nhận'));
  await press($('#order-origin'));
  for (const name of ['agree', 'people', 'goods', 'reminders']) await press($(`#order-${name}`));
  await press(button('Đăng ký gửi kiện'));
  assert.equal(document.activeElement, $('#order-email'));
  await write('order-email', 'test@example.test');
  await register();
  const [{ people: { registrant, sender, recipient, payer }, consent }] = kept();
  assert.deepEqual([registrant.role, registrant.email, sender.name, recipient.name, payer, consent.reminders], ['other', 'test@example.test', 'Nguoi Thu Ba', 'Nguoi Thu Hai', 'recipient', 'Yes']);
});

test('goods for sale are cargo: the page says so at the question, and the server stops the parcel with the way to the freight desk', async () => {
  await open('to=us');
  await describe({ purpose: 'Hàng để bán' });
  assert.match(text('form'), /hàng thương mại/);
  await toServices();
  assert.equal(step(), 'Kiện này chưa gửi được');
  assert.ok($('[data-stopped] a[href*="contact"]'));
  await press(button('Sửa thông tin kiện'));
  assert.equal(step(), 'Thông tin kiện hàng');
  await press(radio('Hàng người nhận đã mua'));
  assert.match(text('form'), /cần hóa đơn/);
  await toServices();
  assert.match(text('section[aria-labelledby=why-title]'), /Hồ sơ của hàng mua/);
});

test('the country: nine at a press and every other by its name, each with its own places; a stopped lane goes no further', async () => {
  await open('closed=KR');
  await press(radio('Hàn Quốc'));
  assert.equal($('[data-lane]').dataset.lane, 'closed');
  await describe({ zip: '' });
  await pick('parcel-region', 'busan');
  await press(button('Kiểm tra điều kiện'));
  assert.match(text('#parcel-country-error'), /tạm ngưng/);
  await press(radio('Nước khác'));
  await pick('parcel-other', 'new zealand');
  await write('parcel-city', 'Auckland');
  assert.deepEqual([$('[data-lane]').dataset.lane, new URL(location.href).searchParams.get('to')], ['quoted', 'nz']);
  await press(radio('Mỹ'));
  await write('parcel-zip', '96813');
  assert.match(text('form'), /chưa phục vụ mã ZIP này/);
  // A code of another state than the one chosen: said, and corrected only by the customer.
  await write('parcel-region', 'texas');
  await key('parcel-region', 'Enter');
  await write('parcel-zip', '92683');
  assert.match(text('form'), /Mã 92683 thuộc California/);
  await press(button('Chọn California'));
  assert.equal($('#parcel-region').value, 'California');
  await press(radio('Hộp thư'));
  assert.match(text('form'), /Không giao được tới hộp thư/);
  await write('parcel-i0-kind', 'animal');
  assert.match(text('form'), /không nhận món có thịt/);
});

test('a name that is several places today is never settled for the customer', async () => {
  await open('to=us');
  await write('parcel-vn', 'can tho');
  const options = all('#parcel-vn ~ [role=listbox] [role=option]');
  assert.ok(options.length > 1);
  assert.match(text('#parcel-vn ~ [role=listbox]'), new RegExp(`Có ${options.length} nơi phù hợp`));
  await key('parcel-vn', 'Enter');
  assert.equal($('#parcel-vn').getAttribute('aria-expanded'), 'true');
  assert.equal($('#parcel-vn').getAttribute('aria-activedescendant'), null);
  // Up from nowhere is the last of them; the one moved to is taken.
  await key('parcel-vn', 'ArrowUp');
  const [last] = options.slice(-1);
  assert.equal($('#parcel-vn').getAttribute('aria-activedescendant'), last.id);
  await key('parcel-vn', 'ArrowDown');
  await key('parcel-vn', 'Enter');
  assert.equal($('#parcel-vn').value, options[0].textContent);
  await key('parcel-vn', 'ArrowDown');
  await key('parcel-vn', 'Escape');
  assert.equal($('#parcel-vn').value, options[0].textContent);
  await write('parcel-vn', 'atlantis');
  assert.match(text('#parcel-vn ~ [role=listbox]'), /Không tìm thấy/);
});

test('another size is another price, another direction another tariff: what no longer stands is told, never replaced', async () => {
  await open('to=us');
  await describe();
  await toServices();
  await press($('[data-package=economy] [role=radio]'));
  const edit = () => press(all('button').find(({ textContent }) => textContent.trim() === 'Sửa'));
  await edit();
  // Too long for Economy, and light for its size.
  await writeAll({ 'parcel-l': '61', 'parcel-w': '30', 'parcel-h': '20' });
  await toServices();
  assert.match(text('[data-notice]'), /tính lại cước.*Không còn áp dụng: Economy/);
  assert.match(text('[data-left=economy]'), /không nhận thùng cỡ này/);
  assert.equal(all('[data-package] [role=radio][aria-checked=true]').length, 0);
  await press($(PRIORITY));
  assert.match(text('details'), /Cước tính cho 6,5 kg.*61 × 30 × 20 cm ÷ 6\.000 = 6,1 kg/);
  // Premium has no price here: the order becomes a request, and the page says how to register now, not until when a price holds.
  assert.match(text(), /Giá này giữ đến/);
  await press($('[data-package=premium] [role=radio]'));
  assert.match(text('[data-asks]'), /Premium do HMV báo giá/);
  assert.doesNotMatch(text(), /Giá này giữ đến|Giá đã gồm/);
  assert.ok(button('Yêu cầu báo giá'));
  await press(radio('Gửi về Việt Nam'));
  assert.equal(step(), 'Thông tin kiện hàng');
  assert.equal($('#parcel-i0-name').value, 'Áo dài lụa');
  assert.doesNotMatch(text(), /₫/);
  await press(radio('Gửi từ Việt Nam'));
  await toServices();
  assert.equal(all('[data-package] [role=radio][aria-checked=true]').length, 0);
  // Collecting has a price in one area of the example: anywhere else the page does not say that HMV comes.
  await edit();
  await pick('parcel-vn', 'da nang');
  await toServices();
  assert.match(text('[data-addon=pickup]'), /HMV kiểm tra khả năng lấy hàng.*HMV báo giá/);
});

test('no answer about the price: what was filled in stays, and trying again is one press', async () => {
  await open('to=us');
  await describe();
  failing = () => { throw new TypeError('Failed to fetch'); };
  await press(button('Xem gói vận chuyển'));
  assert.equal($('[data-quote]').dataset.quote, 'loading');
  await until(() => $('[data-quote=failed]'));
  failing = null;
  await press(button('Thử lại'));
  await until(() => $(PRIORITY));
  // A refusal of the server is no price either.
  await press(button('Sửa'));
  await write('parcel-kg', '3');
  failing = () => Response.json({ error: 'too_many_requests' }, { status: 429 });
  await press(button('Xem gói vận chuyển'));
  await until(() => $('[data-quote=failed]'));
});

test('the answer to a registration is lost: sent again it is the same one', async () => {
  await toOrder();
  await fillOrder();
  failing = async ({ url, method, body }) => {
    if (method !== 'POST') return null;
    failing = null;
    // Recorded, but the customer never hears of it.
    await registrationResponse(new Request(`https://example.test${url}`, { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }));
    throw new TypeError('Failed to fetch');
  };
  await press(button('Đăng ký gửi kiện'));
  await until(() => $('[data-intake=unconfirmed]'));
  assert.equal($('#order-street').value, '1 Example St');
  await register();
  assert.equal(kept().length, 1);
  assert.equal(text('[data-code]'), kept()[0].reference);
});

test('the price has moved on while the order was filled in: the new one is shown, and nothing is recorded without another yes', async () => {
  await toOrder();
  await fillOrder();
  failing = ({ method, url }) => (method === 'POST' && url.includes('registration') ? Response.json({ error: 'invalid', fields: ['quoteChanged'] }, { status: 400 }) : null);
  await press(button('Đăng ký gửi kiện'));
  await until(() => $('[data-notice]'));
  assert.match(text('[data-notice]'), /Giá trước không còn hiệu lực/);
  assert.equal(step(), 'Chọn gói vận chuyển');
  failing = null;
  await press(button('Tiếp tục'));
  assert.equal($('#order-name').value, 'Nguoi Thu Mot');
  await register();
  assert.equal(kept().length, 1);
});

test('a field the server sends back is shown at the field', async () => {
  await toOrder();
  await fillOrder();
  failing = ({ method }) => (method === 'POST' ? Response.json({ error: 'invalid', fields: ['street', 'amount0', 'idempotencyKey'] }, { status: 400 }) : null);
  await press(button('Đăng ký gửi kiện'));
  await until(() => $('#order-street-error'));
  assert.ok($('#order-amount0-error'));
  await write('order-street', '2 Example St');
  assert.equal($('#order-street-error'), null);
});

test('HMV’s scale says more than was agreed: the parcel waits, and the customer decides; an answer that did not arrive is said', async () => {
  const weigh = async (sizes, fee) => {
    await writeAll(Object.fromEntries(Object.entries(sizes).map(([side, value]) => [`try-${side}`, value])));
    if (fee) await write('try-fee', fee);
    await press(button('Cân thử'));
  };
  await toOrder();
  await fillOrder();
  await register();
  await weigh({ kg: 'hai', l: '30', w: '20', h: '20' });
  await until(() => /Chưa thực hiện được/.test(text('[data-try]')));
  await weigh({ kg: '2,4' }, 'repack');
  await until(() => $('[data-weighed]'));
  assert.equal(state(), 'AWAITING_CUSTOMER_APPROVAL');
  assert.match(text('#step-title'), /Cước đã tăng/);
  assert.match(text('[data-weighed]'), /2,4 kg.*1\.500\.000.*1\.730\.000.*Đóng lại thùng.*80\.000/);
  assert.match(text('[data-registration]'), /Tổng tạm tính1\.730\.000/);
  failing = () => Response.json({ error: 'conflict' }, { status: 409 });
  await press(button('Đồng ý cước mới'));
  await until(() => /Chưa gửi được câu trả lời/.test(text('[data-weighed]')));
  failing = null;
  await press(button('Đồng ý cước mới'));
  await until(() => state() === 'PRICE_CONFIRMED');
  // Final is no longer "estimated".
  assert.match(text('[data-registration]'), /Tổng cước1\.730\.000/);
  assert.equal($('[data-try]'), null);

  await toOrder();
  await fillOrder();
  await register();
  await weigh({ kg: '5', l: '30', w: '20', h: '20' });
  await until(() => $('[data-weighed]'));
  await press(button('Không gửi nữa'));
  await until(() => state() === 'DECLINED_BY_CUSTOMER');
  assert.match(text(NEXT), /HMV liên hệ để trả lại kiện/);

  await toOrder('[data-package=economy] [role=radio]');
  await fillOrder();
  await register();
  // As it was agreed, then one that Economy does not take.
  await weigh({ kg: '2', l: '30', w: '20', h: '20' });
  await until(() => state() === 'PRICE_CONFIRMED');
  assert.match(text('[data-weighed]'), /giữ nguyên/);

  await toOrder('[data-package=economy] [role=radio]');
  await fillOrder();
  await register();
  await weigh({ kg: '2', l: '90', w: '20', h: '20' });
  await until(() => state() === 'AWAITING_HMV_PRICE');
  assert.match(text('[data-weighed]'), /không phù hợp với cân nặng hoặc kích thước này/);
});

test('the link opens the registration for whoever holds it; one that is unknown, or cannot be read now, says which', async () => {
  const write = vi.fn(async () => {});
  vi.stubGlobal('navigator', Object.assign(Object.create(navigator), { clipboard: { writeText: write } }));
  await toOrder();
  await fillOrder();
  await register();
  const [{ reference, viewKey }] = kept();
  await press(button('Chép liên kết'));
  const link = new URL(write.mock.calls[0][0]);
  assert.deepEqual([link.search, link.hash], ['?to=us', `#${reference}.${viewKey}`]);
  assert.match(text('section[aria-labelledby=link-title]'), /Đã chép/);

  sessionStorage.clear();
  await open('to=us', { hash: link.hash });
  await until(() => $('[data-code]'));
  assert.equal(text('[data-code]'), reference);
  // Whoever opened it is not told that the people are filled in: they are not.
  assert.doesNotMatch(text(), /được điền sẵn/);
  await press(button('Đăng ký thêm kiện'));
  assert.deepEqual([$('#parcel-region').value, $('#parcel-i0-name').value], ['California', '']);

  await open('to=us', { hash: `#${reference}.00000000-0000-4000-8000-000000000000` });
  await until(() => $('[data-registration=missing]'));
  failing = () => new Response('', { status: 500 });
  await open('to=us', { hash: link.hash });
  await until(() => $('[data-registration=unread]'));
  assert.match(text(), new RegExp(`${reference}.*Mã của bạn vẫn có giá trị`));
  failing = null;
  await press(button('Thử lại'));
  await until(() => $('[data-code]'));
});

test('a reload keeps the parcel and the choice, never the people; storage that holds nonsense is an empty form', async () => {
  await toOrder();
  await fillOrder();
  assert.doesNotMatch(JSON.stringify({ ...sessionStorage }), /Nguoi|900000001|Example/);
  await open('to=us', { hash: '#confirm' });
  await until(() => $('#parcel-order'));
  assert.deepEqual([$('#order-name').value, text('section[aria-labelledby=summary-title]').includes('1.500.000')], ['', true]);
  // Back, as the browser does it.
  await act(() => { history.replaceState(null, '', `${location.pathname}${location.search}#service`); window.dispatchEvent(new Event('popstate')); });
  assert.equal(step(), 'Chọn gói vận chuyển');
  sessionStorage.setItem('hmv_parcel', '{"parcel":7');
  await open('', { hash: '#confirm' });
  assert.equal(step(), 'Thông tin kiện hàng');
});

test('the public site, until a registration can be recorded: the price without a way to send, and where to write instead', async () => {
  await open('to=us', { intake: false, trial: false });
  await describe();
  await toServices();
  await press($(PRIORITY));
  await press(button('Tiếp tục'));
  assert.equal(button('Đăng ký gửi kiện'), undefined);
  assert.match(text('section[aria-labelledby=summary-title]'), /Hiện chưa mở đăng ký/);
  assert.equal($('[data-trial]'), null);
});
