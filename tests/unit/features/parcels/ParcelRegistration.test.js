// @vitest-environment jsdom
import { test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { act } from 'react';
import { registrationResponse } from '@/next/parcels/service';
import { $, AT, NEXT, PRIORITY, button, describe, fillOrder, kept, open, press, radio, register, site, state, step, text, toOrder, toServices, until, write, writeAll } from '../../../support/parcelPage.js';

// What comes after the order is filled in, and what goes wrong on the way: an answer that is lost, a price that has moved, HMV's own scale, the link to
// the registration and a page loaded again.
test('no answer about the price: what was filled in stays, and trying again is one press', async () => {
  await open('to=us');
  await describe();
  site.failing = () => { throw new TypeError('Failed to fetch'); };
  await press(button('Xem gói vận chuyển'));
  assert.equal($('[data-quote]').dataset.quote, 'loading');
  await until(() => $('[data-quote=failed]'));
  site.failing = null;
  await press(button('Thử lại'));
  await until(() => $(PRIORITY));
  // A refusal of the server is no price either.
  await press(button('Sửa'));
  await write('parcel-kg', '3');
  site.failing = () => Response.json({ error: 'too_many_requests' }, { status: 429 });
  await press(button('Xem gói vận chuyển'));
  await until(() => $('[data-quote=failed]'));
});

test('the answer to a registration is lost: sent again it is the same one', async () => {
  await toOrder();
  await fillOrder();
  site.failing = async ({ url, method, body }) => {
    if (method !== 'POST') return null;
    site.failing = null;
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
  site.failing = ({ method, url }) => (method === 'POST' && url.includes('registration') ? Response.json({ error: 'invalid', fields: ['quoteChanged'] }, { status: 400 }) : null);
  await press(button('Đăng ký gửi kiện'));
  await until(() => $('[data-notice]'));
  assert.match(text('[data-notice]'), /Giá trước không còn hiệu lực/);
  assert.equal(step(), 'Chọn gói vận chuyển');
  site.failing = null;
  await press(button('Tiếp tục'));
  assert.equal($('#order-name').value, 'Nguoi Thu Mot');
  await register();
  assert.equal(kept().length, 1);
});

test('a field the server sends back is shown at the field', async () => {
  await toOrder();
  await fillOrder();
  site.failing = ({ method }) => (method === 'POST' ? Response.json({ error: 'invalid', fields: ['street', 'amount0', 'idempotencyKey'] }, { status: 400 }) : null);
  await press(button('Đăng ký gửi kiện'));
  await until(() => $('#order-street-error'));
  assert.ok($('#order-amount0-error'));
  await write('order-street', '2 Example St');
  assert.equal($('#order-street-error'), null);
});

const weigh = async (sizes, fee) => {
  await writeAll(Object.fromEntries(Object.entries(sizes).map(([side, value]) => [`try-${side}`, value])));
  if (fee) await write('try-fee', fee);
  await press(button('Cân thử'));
};
test('HMV’s scale says more than was agreed: the parcel waits, and the customer decides; an answer that did not arrive is said', async () => {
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
  site.failing = () => Response.json({ error: 'conflict' }, { status: 409 });
  await press(button('Đồng ý cước mới'));
  await until(() => /Chưa gửi được câu trả lời/.test(text('[data-weighed]')));
  site.failing = null;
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
});

test('HMV’s scale says what was agreed, or what the package does not take: nothing more is asked, or HMV looks for another way', async () => {
  await toOrder('[data-package=economy] [role=radio]');
  await fillOrder();
  await register();
  // As it was agreed, then a size that Economy does not take.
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
  assert.deepEqual([link.search, link.hash], ['?way=out&to=us', `#${reference}.${viewKey}`]);
  assert.match(text('section[aria-labelledby=link-title]'), /Đã chép/);
  // The page's own address is of this tab alone: loaded again it shows the registration, in another one it says which link does.
  await open('way=out&to=us', { hash: '#done-1' });
  await until(() => $('[data-code]'));
  assert.equal(text('[data-code]'), reference);
  sessionStorage.clear();
  await open('way=out&to=us', { hash: '#done-1' });
  await until(() => $('[data-registration=missing]'));
  assert.match(text('#step-title'), /chỉ mở được đơn ở thẻ bạn đã dùng.*liên kết xem lại đơn/);
  assert.equal(site.calls.filter(({ method, url }) => method === 'GET' && url.includes('registration')).length, 2);

  await open('way=out&to=us', { hash: link.hash });
  // Read, it is taken out of the address; the link on the page is the whole one.
  assert.equal(location.hash, '#done-1');
  await until(() => $('[data-code]'));
  assert.equal(text('[data-code]'), reference);
  assert.equal($('section[aria-labelledby=link-title] input').value, link.href);
  // Whoever opened it is not told that the people are filled in: they are not.
  assert.doesNotMatch(text(), /được điền sẵn/);
  await press(button('Đăng ký thêm kiện'));
  assert.deepEqual([$('#parcel-region').value, $('#parcel-i0-name').value], ['California', '']);

  await open('to=us', { hash: `#${reference}.00000000-0000-4000-8000-000000000000` });
  await until(() => $('[data-registration=missing]'));
  site.failing = () => new Response('', { status: 500 });
  await open('way=out&to=us', { hash: link.hash });
  await until(() => $('[data-registration=unread]'));
  assert.match(text(), new RegExp(`${reference}.*Mã của bạn vẫn có giá trị`));
  site.failing = null;
  await press(button('Thử lại'));
  await until(() => $('[data-code]'));
});

test('a reload keeps the parcel and the choice, never the people; storage that holds nonsense is an empty form', async () => {
  await toOrder();
  await fillOrder();
  assert.doesNotMatch(JSON.stringify({ ...sessionStorage }), /Nguoi|900000001|Example/);
  await open('way=out&to=us&as=sender', { hash: '#confirm' });
  await until(() => $('#parcel-order'));
  assert.deepEqual([$('#order-name').value, text('section[aria-labelledby=summary-title]').includes('1.500.000')], ['', true]);
  assert.equal(radio('Tôi gửi').getAttribute('aria-checked') ?? String(radio('Tôi gửi').checked), 'true');
  // Back, as the browser does it.
  await act(() => { history.replaceState(null, '', `${location.pathname}${location.search}#service`); window.dispatchEvent(new Event('popstate')); });
  assert.equal(step(), 'Chọn gói vận chuyển');
  assert.equal(location.search, `?${new URLSearchParams({ at: AT, way: 'out', to: 'us', as: 'sender' })}`);
  // Two steps at once, to the page they came from: its address is left alone.
  await act(() => { history.replaceState(null, '', '/vi'); window.dispatchEvent(new Event('popstate')); });
  assert.equal(location.pathname + location.search + location.hash, '/vi');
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
