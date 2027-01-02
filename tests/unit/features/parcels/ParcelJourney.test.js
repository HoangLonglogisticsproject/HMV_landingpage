// @vitest-environment jsdom
import { test } from 'vitest';
import assert from 'node:assert/strict';
import { resolve } from '@/data/localized.js';
import { HANDOVER } from '@/data/logistics/handover';
import { $, AT, NEXT, PEOPLE, PRIORITY, all, button, describe, events, fillOrder, kept, key, open, pick, press, radio, register, state, step, text, toOrder, toServices, until, write, writeAll } from '../../../support/parcelPage.js';

// The journey up to the registration, as a customer walks it: what the page asks, shows and sends is what the server's own handlers answer.
// Layout, focus on a real screen, Back and the other language are in tests/next/parcels.local-build.spec.js.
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
  // What the page shows of it names nobody, and the address not even the parcel.
  assert.doesNotMatch(text(), /Nguoi Thu|900000001|Example St/);
  assert.equal(location.hash, '#done-1');
  assert.ok(![record.reference, record.viewKey].some(secret => location.href.includes(secret)));
  assert.deepEqual(['way', 'to', 'as', 'from'].map(name => new URL(location.href).searchParams.get(name)), ['out', 'us', 'sender', 'home_destination']);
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

test('to Vietnam: HMV has not confirmed the route, and every step says so; one question, with no more than a way to answer it, and it is a lead', async () => {
  await open('way=in&to=us', { lang: 'en' });
  await pick('parcel-vn', 'da nang');
  await writeAll({ 'parcel-zip': '77036', 'parcel-i0-kind': 'clothes', 'parcel-i0-name': 'Coats', 'parcel-kg': '5' });
  await press($('#parcel-unsized'));
  await press(radio('A gift'));
  await press(button('Check this parcel'));
  await until(() => $('#why-title'));
  assert.equal(all('[data-package]').length, 0);
  assert.equal(step(), 'HMV checks this route first');
  assert.match(text('section[aria-labelledby=why-title]'), /whether HMV can take, carry and deliver.*still missing/);
  // Nothing that sounds like a price on its way, or a route HMV runs.
  assert.doesNotMatch(text(), /quotation, and you decide|HMV quotes each parcel|has no price/);
  await press(radio('A faster delivery'));
  assert.match(text('[data-addon=pickup]'), /checks whether it can collect/);
  await press($('[data-addon=pickup] [role=checkbox]'));
  await press(button('Ask HMV to check this route'));
  assert.equal(step(), 'Ask HMV to check this route');
  // Nobody else's name, no address and no value, for a route that may never be served.
  assert.deepEqual(['recipientName', 'street', 'amount0'].map(field => $(`#order-${field}`)), [null, null, null]);
  await press(radio('I am sending it, in the US'));
  await press(radio('WhatsApp'));
  await writeAll({ 'order-name': 'Nguoi Thu Mot', 'order-phone': '+1 5550100001' });
  await press($('#order-agree'));
  await press(button('Send the request'));
  // A message on an app is asked about first.
  assert.equal(document.activeElement, $('#order-messaging'));
  await press($('#order-messaging'));
  await press(button('Send the request'));
  await until(() => $('[data-code]'));
  assert.equal(state(), 'AWAITING_ROUTE_CHECK');
  assert.match(text('[data-registration]'), /Waiting for HMV to check the route.*A faster delivery.*Nothing is booked/);
  assert.equal($('[data-try]'), null);
  assert.deepEqual([kept()[0].total, kept()[0].parcel.way, kept()[0].declared], [null, 'in', null]);
});

test('from Vietnam to a country HMV quotes: a quotation is asked for, and what may wait stays open once the reader has opened it', async () => {
  await open('to=jp');
  assert.equal($('[data-lane]').dataset.lane, 'quoted');
  await describe({ zip: '' });
  await pick('parcel-region', 'tokyo');
  await press(button('Kiểm tra điều kiện'));
  await until(() => $('#why-title'));
  assert.equal(step(), 'HMV xem kiện này trước khi báo giá');
  assert.match(text('section[aria-labelledby=why-title]'), /chưa có giá trên trang.*Lịch gửi của tuyến này/);
  await press(button('Yêu cầu báo giá'));
  await press(radio('Tôi gửi'));
  assert.equal($('#parcel-order details').open, false);
  $('#parcel-order details').open = true;
  // Also when they take back the only word they wrote there.
  await write('order-recipientName', 'N');
  await write('order-recipientName', '');
  assert.equal($('#parcel-order details').open, true);
  await writeAll({ 'order-name': 'Nguoi Thu Mot', 'order-phone': '+84 900000001' });
  await press($('#order-agree'));
  await press(button('Gửi yêu cầu báo giá'));
  await until(() => $('[data-code]'));
  assert.equal(state(), 'AWAITING_HMV_PRICE');
  assert.match(text('[data-registration]'), /HMV đã nhận yêu cầu báo giá.*Chờ HMV báo giá/);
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
  assert.deepEqual([$('[data-lane]').dataset.lane, new URL(location.href).searchParams.get('to')], ['check', 'nz']);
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
