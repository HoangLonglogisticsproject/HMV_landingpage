// @vitest-environment jsdom
import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { existsSync, readFileSync } from 'node:fs';
import { seasonAt } from '@/features/gift-parcels/season.js';
import { TestRouter } from '../../support/TestRouter.jsx';
import { LANES } from '@/data/logistics/giftSeason.js';
import { GiftParcelsView } from '@/views/gift-parcels/GiftParcelsView.jsx';
import { giftsMeta } from '@/views/meta.js';
import { giftEntry } from '@/data/logistics/giftParcels.js';
import { GIFTS_PATH, PAGES, delocalizePath, localizePath, switchHref } from '@/i18n/routes.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
Element.prototype.scrollIntoView ??= () => {};
const refresh = vi.hoisted(() => vi.fn());
vi.mock('@/lib/navigation', async importOriginal => ({ ...await importOriginal(), useRefresh: () => refresh }));

const T = time => Date.parse(`${time}+07:00`);
const TET = /Tết|before Tet/i;
const CUTOFF = '2027-01-20T17:00:00+07:00';
const OPEN = { listed: true, status: 'open', cutoff: CUTOFF, yearRound: false, waitlist: false, updatedBy: 'test', updatedAt: '2026-12-29T08:00:00+07:00' };
const ORDINARY = { ...OPEN, yearRound: true };
const ALL = { US: OPEN, AU: OPEN, CA: OPEN };
const view = (lang, now, over) => h(TestRouter, { path: localizePath(GIFTS_PATH, lang) }, h(GiftParcelsView, { lang, now, live: false, lanes: LANES, hint: { route: '', role: '', from: '' }, trial: false, intake: false, photo: null, ...over }));
const html = (...args) => renderToStaticMarkup(view(...args));

/** The page in a document, one at a time, with what a visitor does on it. */
let close = async () => {};
async function mount(now, over) {
  await close();
  const container = document.body.appendChild(document.createElement('div'));
  const root = createRoot(container);
  const show = (at, props) => act(() => root.render(view('vi', at, { ...over, ...props })));
  await show(now);
  // The check of each item has its own block; the short request above it has tests of its own (tests/unit/features/gift-parcels/GiftInquiry.test.js).
  const check = () => container.querySelector('#check');
  const button = text => [...check().querySelectorAll('button')].find(b => b.textContent.trim() === text || b.value === text);
  const set = (id, value) => act(() => {
    const element = container.querySelector(`#${id}`);
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(element), 'value').set.call(element, value);
    element.dispatchEvent(new Event(element.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
  });
  const click = text => act(() => (typeof text === 'string' ? button(text) : text).click());
  const page = {
    container, show, set, click, button,
    find: selector => check().querySelector(selector),
    count: selector => check().querySelectorAll(selector).length,
    check: async (route = 'US', zip = '02108') => {
      await click(route);
      await click('sender');
      for (const [name, value] of [['zip', zip], ['address', 'street'], ['p0-i0-kind', 'clothes']]) await set(`gift-${name}`, value);
      await click('Kiểm tra');
    },
  };
  close = async () => {
    close = async () => {};
    await act(() => root.unmount());
    container.remove();
  };
  return page;
}
/** What GET /api/gift-lanes answers while operations say this of the lanes. */
const answers = (lanes = LANES) => vi.fn(async () => Response.json({ now: Date.now(), ...seasonAt(Date.now(), { lanes }) }));

beforeEach(() => { vi.useFakeTimers(); });
afterEach(async () => {
  await close();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  refresh.mockClear();
});

test('from 6 February nothing on the page or in its metadata offers Tết, in either language', () => {
  const late = { ...OPEN, cutoff: '2027-02-05T23:59:59+07:00' };
  for (const lang of ['vi', 'en']) {
    assert.match(html(lang, T('2027-02-05T23:59:58'), { lanes: { US: late } }), TET);
    assert.match(JSON.stringify(giftsMeta(lang, true)), TET);
    // Whatever was confirmed: nothing, Tết only, or the ordinary service, with the intake on or off.
    for (const lanes of [LANES, { US: late }, { US: ORDINARY, CA: { ...ORDINARY, status: 'full' } }]) for (const intake of [true, false]) assert.doesNotMatch(html(lang, T('2027-02-06T00:00:00'), { lanes, intake }), TET);
    // As the site stands: once it is too late to confirm a lane, the page stops inviting for Tết, weeks before the clock runs out.
    assert.match(html(lang, T('2027-01-22T23:59:59')), TET);
    assert.doesNotMatch(html(lang, T('2027-01-23T00:00:00')), /data-season="tet"|Send Tết gifts|Gửi quà Tết/);
    assert.doesNotMatch(JSON.stringify([giftsMeta(lang, false), giftEntry(lang)]), TET);
  }
});

test('before anything is typed, the page says that a reply needs an email address or a phone number, only while a request can be sent', () => {
  const at = T('2027-01-10T09:00:00');
  for (const [lang, words] of [['vi', 'bạn để lại tên và email hoặc số điện thoại ở bước cuối'], ['en', 'you leave your name and an email address or a phone number at the last step']]) {
    assert.ok(html(lang, at, { lanes: ALL, intake: true }).includes(words));
    assert.ok(!html(lang, at, { lanes: ALL }).includes(words));
    // A question is taken without a schedule too; with every lane closed, nothing is.
    assert.ok(html(lang, at, { intake: true }).includes(words));
    assert.ok(!html(lang, at, { intake: true, lanes: { US: { ...OPEN, status: 'closed' } } }).includes(words));
  }
});

test('one lane ends without touching the others; closing the last one ends the season', () => {
  const now = T('2027-01-15T09:00:00');
  const states = markup => [...markup.matchAll(/data-lane="(\w+)" data-state="(\w+)"/g)].map(m => m[2]);
  assert.deepEqual(states(html('vi', now, { lanes: { ...LANES, CA: { ...OPEN, status: 'full' }, US: OPEN } })), ['season', 'full']);
  // Australia is not offered: a link that names it is answered by the short request, with no rules of a lane.
  assert.deepEqual(states(html('vi', now, { lanes: { ...LANES, US: OPEN }, hint: { route: 'AU', role: '', from: '' } })), ['season', 'pending']);
  const all = Object.fromEntries(Object.entries(LANES).map(([id, lane]) => [id, { ...lane, status: 'closed' }]));
  assert.doesNotMatch(html('vi', now, { lanes: all }), TET);
});

test('what the page says of a lane follows what HMV takes: confirmed or not, the intake on or off, a list for after Tết or none', () => {
  const now = T('2027-01-15T09:00:00');
  const page = (lane, over) => html('vi', now, { lanes: { ...LANES, US: lane }, ...over });
  // Not confirmed by a named person: no deadline and no parcel, a question only.
  const unnamed = page({ ...OPEN, updatedBy: '' }, { intake: true });
  assert.doesNotMatch(unnamed, /Hạn giao kiện|Đang nhận/);
  assert.match(unnamed, /Chờ xác nhận lịch[\s\S]*Nhận tư vấn và báo giá/);
  const waiting = page({ ...OPEN, updatedBy: '' });
  assert.match(waiting, /HMV chưa nhận kiện/);
  assert.doesNotMatch(waiting, /Nhận tư vấn và báo giá/);
  // Confirmed, but the site does not take requests yet: the date is there, and the page does not say that HMV takes any.
  const off = page(OPEN);
  assert.match(off, /Đã có lịch trước Tết\. Chưa mở nhận yêu cầu trực tuyến\.[\s\S]*Hạn giao kiện trước Tết: 17:00 20 thg 1, 2027, giờ Việt Nam/);
  assert.doesNotMatch(off, /Đang nhận tư vấn/);
  const on = page(OPEN, { intake: true });
  assert.match(on, /Đang nhận tư vấn gửi Tết[\s\S]*17:00 20 thg 1, 2027, giờ Việt Nam/);
  assert.doesNotMatch(on, /HMV chưa nhận kiện|HMV chưa nhận yêu cầu/);
  const full = { ...OPEN, status: 'full' };
  assert.doesNotMatch(page(full, { intake: true }), /chờ lịch sau Tết/);
  assert.match(page({ ...full, waitlist: true }, { intake: true }), /Đã hết tải trước Tết[\s\S]*Nhận đăng ký chờ lịch sau Tết/);
  assert.match(page({ ...full, yearRound: true }, { intake: true }), /Đã hết tải trước Tết[\s\S]*Vẫn nhận gửi theo dịch vụ thường/);
  assert.doesNotMatch(page({ ...full, status: 'closed', yearRound: true }, { intake: true }), /dịch vụ thường/);
});

test('a review copy never says “not sent” while its intake is on, and says when its lanes are made up', () => {
  const now = T('2027-01-15T09:00:00');
  assert.match(html('vi', now, { trial: true }), /không được gửi tới HMV/);
  const on = html('vi', now, { trial: true, intake: true, tried: true, lanes: ALL });
  assert.doesNotMatch(on, /không được gửi tới HMV/);
  assert.match(on, /Bản thử đang bật tiếp nhận[\s\S]*ví dụ để duyệt, không phải lịch của HMV/);
  assert.doesNotMatch(html('vi', now, { intake: true }), /Bản xem trước|Bản thử/);
});

// A device whose clock is behind: tests/unit/features/gift-parcels/clock.test.js.
test('an open tab asks for the page again within half a minute of the season’s end, whatever its device’s clock says', async () => {
  vi.stubGlobal('fetch', answers());
  const lanes = { US: { ...OPEN, cutoff: '2027-02-05T23:59:59+07:00' } };
  for (const device of ['2028-05-01T00:00:00', '2027-02-05T23:59:00']) {
    vi.setSystemTime(T(device));
    refresh.mockClear();
    const page = await mount(T('2027-02-05T23:59:00'), { live: true, lanes });
    await act(() => vi.advanceTimersByTimeAsync(59_000));
    assert.equal(refresh.mock.calls.length, 0, device);
    await act(() => vi.advanceTimersByTimeAsync(2_000));
    assert.equal(refresh.mock.calls.length, 1, device);
    // The server answers with the page as it is now, and the tab is quiet again.
    await page.show(T('2027-02-06T00:00:30'));
    await act(() => vi.advanceTimersByTimeAsync(120_000));
    assert.equal(refresh.mock.calls.length, 1, device);
    assert.doesNotMatch(page.container.textContent, TET);
  }
});

test('a tab left open for forty days, or on a computer that slept, finds the end as well', async () => {
  vi.stubGlobal('fetch', answers());
  const start = T('2026-12-28T09:00:00');
  vi.setSystemTime(start);
  await mount(start, { live: true });
  await act(() => vi.advanceTimersByTimeAsync(60_000));
  assert.equal(refresh.mock.calls.length, 0);
  // Asleep: the clock moves on and no timer runs.
  vi.setSystemTime(start + 40 * 86_400_000);
  await act(() => vi.advanceTimersByTimeAsync(30_000));
  assert.equal(refresh.mock.calls.length, 1);
});

test('without a network the page is not asked for again: a failed refresh would leave it', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch'); }));
  vi.setSystemTime(T('2027-02-05T23:59:00'));
  await mount(Date.now(), { live: true });
  await act(() => vi.advanceTimersByTimeAsync(180_000));
  assert.ok(vi.mocked(fetch).mock.calls.length >= 3);
  assert.equal(refresh.mock.calls.length, 0);
});

test('a lane closed while the page is open: its visitor loses the answer and is told, a visitor on another lane keeps theirs', async () => {
  const now = T('2027-01-15T09:00:00');
  vi.setSystemTime(now);
  for (const [route, zip, kept] of [['US', '02108', 0], ['CA', 'V6B 1A1', 1]]) {
    refresh.mockClear();
    vi.stubGlobal('fetch', answers(ALL));
    const page = await mount(now, { live: true, watch: true, intake: true, lanes: ALL });
    await page.check(route, zip);
    assert.equal(page.count('[data-result]'), 1);
    await act(() => vi.advanceTimersByTimeAsync(30_000));
    assert.equal(vi.mocked(fetch).mock.calls.length, 1);
    assert.equal(refresh.mock.calls.length, 0);
    vi.stubGlobal('fetch', answers({ ...ALL, US: { ...OPEN, status: 'closed' } }));
    await act(() => vi.advanceTimersByTimeAsync(30_000));
    assert.equal(refresh.mock.calls.length, 1);
    await page.show(Date.now(), { lanes: { ...ALL, US: { ...OPEN, status: 'closed' } } });
    assert.equal(page.count('[data-result]'), kept, route);
    assert.equal(page.container.textContent.includes('Tình trạng nhận của tuyến này vừa thay đổi'), !kept, route);
    assert.equal(page.find('#gift-zip').value, zip);
  }
});

/** What useRefresh and the language menu say before the page is asked for (next/navigation.jsx); `stays`: the answer came to this same document. */
const leave = () => window.dispatchEvent(new Event('hmv:language-switch'));
for (const [name, route, zip, stays] of [['its lane closed meanwhile', 'US', '02108', false], ['its lane as it was', 'CA', 'V6B 1A1', false], ['its lane closed, the same document', 'US', '02108', true]]) {
  test(`the site was updated, or the language changed, and the page loaded again (${name}): what was typed is still there, the visitor is told, the consents are asked for again`, async () => {
    const now = T('2027-01-15T09:00:00');
    vi.setSystemTime(now);
    vi.stubGlobal('fetch', answers(ALL));
    const first = await toSend({ live: true }, [route, zip]);
    await first.set('gift-p0-i0-name', '1 áo dài đỏ');
    await first.set('request-name', 'Nguyen Van Test');
    await first.set('request-email', 'khach@example.com');
    await first.click(first.find('#request-consent'));
    // Nothing is kept while the visitor types.
    assert.equal(sessionStorage.length, 0);
    leave();
    const held = sessionStorage.getItem('hmv_gift_check');
    assert.match(held, /áo dài[\s\S]*khach@example/);
    const closed = { live: true, intake: true, lanes: { ...ALL, US: { ...OPEN, status: 'closed' } } };
    const page = stays ? first : await mount(now + 1000, closed);
    if (stays) await page.show(now + 1000, closed);
    // Only between the two documents.
    assert.equal(sessionStorage.getItem('hmv_gift_check'), null);
    assert.equal(page.find('#gift-zip').value, zip);
    assert.equal(page.container.textContent.includes('Tình trạng nhận của tuyến này vừa thay đổi'), route === 'US');
    assert.equal(page.count('[data-result]'), 0);
    await page.click('Kiểm tra');
    assert.equal(page.count('[data-result]'), 1);
    if (route !== 'CA') return;
    await loaded(page);
    assert.deepEqual([page.find('#request-name').value, page.find('#request-email').value], ['Nguyen Van Test', 'khach@example.com']);
    assert.equal(page.find('#request-consent').getAttribute('aria-checked'), 'false');
  });
}

test('while the site takes no request: the text to copy, nothing to send it with, and the way to HMV’s contact page', async () => {
  const page = await mount(T('2027-01-15T09:00:00'), { intake: false });
  await page.check();
  assert.match(page.container.textContent, /Bước tiếp theo: soạn sẵn nội dung/);
  await page.set('gift-p0-i0-name', 'áo dài');
  await page.set('gift-origin', 'Đà Nẵng');
  await page.click('Soạn yêu cầu tư vấn');
  assert.match(page.find('#gift-draft').value, /02108/);
  assert.match(page.container.textContent, /Trang này hiện chưa tiếp nhận yêu cầu trực tuyến/);
  assert.ok(page.find('a[href^="/vi/contact?service=logistics"]'));
  assert.deepEqual([...page.container.querySelectorAll('[data-option]')].map(li => li.dataset.option), ['pending']);
  assert.equal(page.count('[data-intake-form], [data-trial]'), 0);
});

/** The request form, which is loaded when it is needed. */
async function loaded(page) {
  const at = Date.now();
  vi.useRealTimers();
  await vi.waitFor(() => assert.ok(page.find('[data-intake-form]')), 10_000);
  vi.useFakeTimers();
  vi.setSystemTime(at);
}
/** A parcel checked, its request form loaded. */
async function toSend(over, parcel = []) {
  const page = await mount(T('2027-01-15T09:00:00'), { intake: true, lanes: ALL, ...over });
  await page.check(...parcel);
  await loaded(page);
  return page;
}

test('HMV takes requests: the form follows the check, sending is the main action and copying the lesser one', async () => {
  const page = await toSend();
  assert.match(page.container.textContent, /Bước tiếp theo: gửi yêu cầu cho HMV/);
  // Said before any mistake; no company, no recipient.
  assert.match(page.find('[data-intake-form]').textContent, /Để lại email hoặc số điện thoại, một trong hai là đủ/);
  assert.equal(page.count('[data-intake-form] [aria-invalid=true]'), 0);
  assert.doesNotMatch(page.find('[data-intake-form]').textContent, /công ty|company/i);
  assert.match(page.button('Gửi yêu cầu').className, /bg-/);
  assert.equal(page.count('#gift-draft'), 0);

  // What is missing is asked for where it is written, and nothing typed is lost.
  await page.set('request-name', 'Nguyen Van Test');
  await page.click('Gửi yêu cầu');
  assert.equal(document.activeElement.id, 'gift-p0-i0-name');
  assert.match(page.find('#request-email-error').textContent, /Nhập email hoặc số điện thoại/);
  await page.set('gift-p0-i0-name', '1 áo dài');
  await page.set('gift-origin', 'Đà Nẵng');
  await page.set('gift-need', '2027-02-01');
  assert.equal(page.count('[data-result]'), 0);
  await page.click('Kiểm tra');
  assert.equal(page.find('#request-name').value, 'Nguyen Van Test');
  await page.click('Gửi yêu cầu');
  assert.equal(document.activeElement.id, 'request-email');

  // To copy instead: the text says that it reaches nobody.
  await page.click('Lấy nội dung để sao chép');
  assert.match(page.find('#gift-draft').value, /1 áo dài/);
  assert.match(page.container.textContent, /Sao chép không phải là gửi/);
});

test('sent: the reference and what happens next, no form left to send twice; refused by the server, the page is asked for again', async () => {
  const page = await toSend({ hint: { route: '', role: 'sender', from: 'home' } });
  await page.set('gift-p0-i0-name', '1 áo dài');
  await page.set('gift-origin', 'Đà Nẵng');
  await page.set('request-name', 'Nguyen Van Test');
  await page.set('request-phone', '+84 912 345 678');
  await page.click(page.find('#request-consent'));

  // No answer: not a success and not a failure; the page is left alone, so that the same request can be tried again.
  vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch'); }));
  await page.click('Gửi yêu cầu');
  await act(() => vi.advanceTimersByTimeAsync(10));
  assert.match(page.container.textContent, /HMV chưa xác nhận được kết quả/);
  assert.equal(refresh.mock.calls.length, 0);
  const [, first] = vi.mocked(fetch).mock.calls[0];

  // The intake went off meanwhile: said, and the page is asked for again.
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ error: 'unavailable' }, { status: 503 })));
  await page.click('Gửi yêu cầu');
  await act(() => vi.advanceTimersByTimeAsync(10));
  assert.match(page.container.textContent, /Hiện HMV chưa nhận được yêu cầu tại đây/);
  assert.equal(refresh.mock.calls.length, 1);

  const sent = vi.fn(async () => Response.json({ reference: 'HMV-2027-ABCDEF' }, { status: 201 }));
  vi.stubGlobal('fetch', sent);
  await page.click('Gửi yêu cầu');
  await act(() => vi.advanceTimersByTimeAsync(10));
  assert.match(page.find('[data-sent]').textContent, /Yêu cầu đã được gửi[\s\S]*HMV-2027-ABCDEF[\s\S]*chưa giao kiện cho đến khi HMV xác nhận/);
  assert.equal(page.count('[data-intake-form], [data-result]'), 0);
  const [url, request] = sent.mock.calls[0];
  const body = JSON.parse(request.body);
  assert.deepEqual([url, body.lane, body.offer, body.from, body.contact.phone, body.contact.company], ['/api/gift-parcel', 'season', 'tet', 'home', '+84 912 345 678', undefined]);
  // The same content kept its key through all three attempts.
  assert.equal(JSON.parse(first.body).idempotencyKey, body.idempotencyKey);
  await page.click('Kiểm tra kiện khác');
  assert.deepEqual([page.count('[data-sent]'), page.find('#gift-zip').value], [0, '']);
});

test('no schedule yet: the visitor sends a question or asks for a quotation, told that nothing is booked', async () => {
  const page = await toSend({ lanes: LANES });
  assert.match(page.find('[data-result]').textContent, /Tuyến Mỹ chưa có lịch nhận kiện[\s\S]*Đây chưa phải là đặt chỗ/);
  await page.set('gift-p0-i0-name', '1 áo dài');
  await page.set('gift-origin', 'Đà Nẵng');
  await page.set('request-ask', 'quote');
  await page.set('request-name', 'Nguyen Van Test');
  await page.set('request-phone', '+84 912 345 678');
  await page.click(page.find('#request-consent'));
  const sent = vi.fn(async () => Response.json({ reference: 'HMV-2027-ABCDEF' }, { status: 201 }));
  vi.stubGlobal('fetch', sent);
  await page.click('Gửi yêu cầu');
  await act(() => vi.advanceTimersByTimeAsync(10));
  const body = JSON.parse(sent.mock.calls[0][1].body);
  assert.deepEqual([body.lane, body.offer, body.ask, body.contact.ask], ['pending', 'advice', 'quote', undefined]);
});

test('a list for after Tết: joined only by the visitor’s own tick, asked again after another check', async () => {
  const page = await toSend({ lanes: { ...ALL, US: { ...OPEN, status: 'full', waitlist: true } } });
  await page.set('gift-p0-i0-name', '1 áo dài');
  await page.set('gift-origin', 'Đà Nẵng');
  await page.click('Gửi yêu cầu');
  assert.match(page.find('#gift-after-error').textContent, /Chỉ đánh dấu nếu bạn muốn đăng ký chờ chuyến sau Tết/);
  await page.click(page.find('#gift-after'));
  await page.click('Lấy nội dung để sao chép');
  assert.match(page.find('#gift-draft').value, /Tôi muốn đăng ký chờ chuyến sau Tết/);
  await page.click('Kiểm tra');
  assert.equal(page.find('#gift-after').getAttribute('aria-checked'), 'false');
});

test('too late for Tết: the answer is about the parcel just entered, says what is left, and an earlier day is one press away', async () => {
  const page = await mount(T('2027-01-15T09:00:00'), { intake: true, lanes: { US: OPEN } });
  await page.set('gift-ready', '2027-01-22');
  await page.check();
  const said = page.find('[data-result]').textContent;
  assert.match(said, /Ngày giao kiện bạn chọn đã quá hạn trước Tết[\s\S]*17:00 20 thg 1, 2027, giờ Việt Nam[\s\S]*kiện này không gửi được trước Tết/);
  assert.deepEqual([...page.container.querySelectorAll('[data-option]')].map(li => li.dataset.option), ['earlier', 'advice']);
  await page.click('Đổi ngày giao kiện');
  assert.equal(document.activeElement.id, 'gift-ready');
  await page.set('gift-ready', '2027-01-19');
  await page.click('Kiểm tra');
  assert.match(page.find('[data-result]').textContent, /Cần HMV kiểm tra kiện này/);
  assert.equal(page.count('[data-option]'), 0);
});

test('no room left before Tết, the ordinary service confirmed: sent only with the visitor’s own tick, and as what it is', async () => {
  const page = await toSend({ lanes: { US: { ...ORDINARY, status: 'full' }, CA: OPEN } });
  assert.match(page.find('[data-result]').textContent, /Tuyến Mỹ đã hết tải trước Tết[\s\S]*Kiện này không gửi được trước Tết[\s\S]*Gửi theo dịch vụ thường/);
  await page.set('gift-p0-i0-name', '1 áo dài');
  await page.set('gift-origin', 'Đà Nẵng');
  await page.set('request-name', 'Nguyen Van Test');
  await page.set('request-email', 'khach@example.com');
  await page.click(page.find('#request-consent'));
  const sent = vi.fn(async () => Response.json({ reference: 'HMV-2027-ABCDEF' }, { status: 201 }));
  vi.stubGlobal('fetch', sent);
  await page.click('Gửi yêu cầu');
  assert.match(page.find('#gift-after-error').textContent, /Chỉ đánh dấu nếu bạn đồng ý gửi theo dịch vụ thường/);
  assert.equal(sent.mock.calls.length, 0);
  await page.click(page.find('#gift-after'));
  await page.click('Gửi yêu cầu');
  await act(() => vi.advanceTimersByTimeAsync(10));
  const body = JSON.parse(sent.mock.calls[0][1].body);
  assert.deepEqual([body.lane, body.offer, body.after], ['full', 'regular', true]);
});

test('a visitor who said on the homepage who they are is not asked again; an advert’s link only marks the choice', async () => {
  const chosen = page => page.find('[role=radio][aria-checked=true]')?.value;
  const home = await mount(T('2027-01-15T09:00:00'), { hint: { route: '', role: 'family', from: 'home' } });
  assert.equal(chosen(home), 'family');
  const advert = await mount(T('2027-01-15T09:00:00'), { hint: { route: 'US', role: 'family', from: '' } });
  assert.equal(chosen(advert), undefined);
  assert.equal(advert.container.textContent.match(/Theo liên kết bạn vừa mở/g).length, 2);
});

test('the page is published only with the season’s picture and that of its shared link: a clean checkout without them fails here', () => {
  for (const file of ['gifts/tet-family.webp', 'gifts/share-tet.jpg']) assert.ok(!PAGES.includes(GIFTS_PATH) || existsSync(`public/media/${file}`), file);
});

test('one address per language, the campaign tags kept by the language menu', () => {
  assert.equal(localizePath(GIFTS_PATH, 'vi'), '/vi/gui-qua-tu-viet-nam');
  assert.deepEqual(delocalizePath('/vi/gui-qua-tu-viet-nam'), { path: GIFTS_PATH, locale: 'vi' });
  assert.equal(switchHref('/vi/gui-qua-tu-viet-nam', '?to=us&utm_campaign=tet_2027_03_us', 'en'), '/send-gifts-from-vietnam?to=us&utm_campaign=tet_2027_03_us');
});

test('its titles fit a result page and take no reserved word of a brand', () => {
  const doc = readFileSync('docs/architecture/SEO_KEYWORD_MAP.md', 'utf8');
  assert.ok(doc.includes('`/send-gifts-from-vietnam`'));
  for (const season of [true, false]) for (const lang of ['en', 'vi']) {
    const { title, description } = giftsMeta(lang, season);
    assert.ok(title.length <= 60, title);
    assert.ok(description.length >= 70 && description.length <= 160, `${description.length} ${description}`);
    assert.doesNotMatch(title, /supplier|agricultural|nông sản|customs|freight|LTL|hải quan|vận tải|ghép hàng|sourcing|tìm nguồn|fulfillment|cargo|ecosystem|hệ sinh thái/i);
  }
});

// Last, on a device a day behind: the page keeps the best of what its visit heard of the server's clock (clock.js), from one test to the next too.
test('a last handover in a few seconds: the page is asked for again at that moment, not at the next half minute', async () => {
  vi.stubGlobal('fetch', answers());
  const start = T('2027-01-20T16:59:55');
  vi.setSystemTime(start - 86_400_000);
  await mount(start, { live: true, lanes: { US: OPEN, CA: { ...OPEN, cutoff: '2027-01-25T17:00:00+07:00' } } });
  await act(() => vi.advanceTimersByTimeAsync(4_900));
  assert.equal(refresh.mock.calls.length, 0);
  await act(() => vi.advanceTimersByTimeAsync(300));
  assert.equal(refresh.mock.calls.length, 1);
});
