// @vitest-environment jsdom
import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { existsSync, readFileSync } from 'node:fs';
import { TestRouter } from '../../support/TestRouter.jsx';
import { LANES } from '@/data/logistics/giftSeason.js';
import { GIFT_PHOTO, GiftParcelsView } from '@/views/gift-parcels/GiftParcelsView.jsx';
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
const OPEN = { status: 'open', cutoff: CUTOFF, yearRound: true, waitlist: false, updatedBy: 'test', updatedAt: '2026-12-29T08:00:00+07:00' };
const ALL = { US: OPEN, AU: OPEN, CA: OPEN };
const view = (lang, now, over) => h(TestRouter, { path: localizePath(GIFTS_PATH, lang) }, h(GiftParcelsView, { lang, now, live: false, lanes: LANES, hint: { route: '', role: '' }, trial: false, intake: false, ...over }));
const html = (...args) => renderToStaticMarkup(view(...args));

/** The page in a document, one at a time, with what a visitor does on it. */
let close = async () => {};
async function mount(now, over) {
  await close();
  const container = document.body.appendChild(document.createElement('div'));
  const root = createRoot(container);
  const show = (at, props) => act(() => root.render(view('vi', at, { ...over, ...props })));
  await show(now);
  const button = text => [...container.querySelectorAll('button')].find(b => b.textContent.trim() === text || b.value === text);
  const set = (id, value) => act(() => {
    const element = container.querySelector(`#${id}`);
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(element), 'value').set.call(element, value);
    element.dispatchEvent(new Event(element.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
  });
  const click = text => act(() => (typeof text === 'string' ? button(text) : text).click());
  const page = {
    container, show, set, click, button,
    find: selector => container.querySelector(selector),
    count: selector => container.querySelectorAll(selector).length,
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
const answers = lanes => vi.fn(async () => Response.json({ lanes }));

beforeEach(() => { vi.useFakeTimers(); });
afterEach(async () => {
  await close();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  refresh.mockClear();
});

test('from 6 February nothing on the page or in its metadata offers Tết, in either language', () => {
  for (const lang of ['vi', 'en']) {
    assert.match(html(lang, T('2027-02-05T23:59:59')), TET);
    assert.match(JSON.stringify(giftsMeta(lang, true)), TET);
    assert.doesNotMatch(html(lang, T('2027-02-06T00:00:00')), TET);
    assert.doesNotMatch(JSON.stringify([giftsMeta(lang, false), giftEntry(lang)]), TET);
  }
});

test('before anything is typed, the page says that a reply needs an email address or a phone number, only while a request can be sent', () => {
  const at = T('2027-01-10T09:00:00');
  for (const [lang, words] of [['vi', 'bạn để lại tên và email hoặc số điện thoại ở bước cuối'], ['en', 'you leave your name and an email address or a phone number at the last step']]) {
    assert.ok(html(lang, at, { lanes: ALL, intake: true }).includes(words));
    assert.ok(!html(lang, at, { lanes: ALL }).includes(words));
    assert.ok(!html(lang, at, { intake: true }).includes(words));
  }
});

test('one lane ends without touching the others; closing the last one ends the season', () => {
  const now = T('2027-01-15T09:00:00');
  const states = markup => [...markup.matchAll(/data-lane="(\w+)" data-state="(\w+)"/g)].map(m => m[2]);
  assert.deepEqual(states(html('vi', now, { lanes: { ...LANES, AU: { ...OPEN, status: 'full' }, US: OPEN } })), ['season', 'full', 'pending']);
  const all = Object.fromEntries(Object.entries(LANES).map(([id, lane]) => [id, { ...lane, status: 'closed' }]));
  assert.doesNotMatch(html('vi', now, { lanes: all }), TET);
});

test('what the page says of a lane follows what HMV takes: confirmed or not, the intake on or off, a list for after Tết or none', () => {
  const now = T('2027-01-15T09:00:00');
  const page = (lane, over) => html('vi', now, { lanes: { ...LANES, US: lane }, ...over });
  // Not confirmed by a named person: no deadline, and nothing is taken.
  const unnamed = page({ ...OPEN, updatedBy: '' }, { intake: true });
  assert.doesNotMatch(unnamed, /Hạn giao kiện|Đang nhận/);
  assert.match(unnamed, /HMV chưa nhận kiện/);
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
  vi.stubGlobal('fetch', answers({ US: 'pending', AU: 'pending', CA: 'pending' }));
  for (const device of ['2028-05-01T00:00:00', '2027-02-05T23:59:00']) {
    vi.setSystemTime(T(device));
    refresh.mockClear();
    const page = await mount(T('2027-02-05T23:59:00'), { live: true });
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
  vi.stubGlobal('fetch', answers({ US: 'pending', AU: 'pending', CA: 'pending' }));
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
  for (const [route, zip, kept] of [['US', '02108', 0], ['AU', '3000', 1]]) {
    refresh.mockClear();
    vi.stubGlobal('fetch', answers({ US: 'season', AU: 'season', CA: 'season' }));
    const page = await mount(now, { live: true, watch: true, intake: true, lanes: ALL });
    await page.check(route, zip);
    assert.equal(page.count('[data-result]'), 1);
    await act(() => vi.advanceTimersByTimeAsync(30_000));
    assert.equal(vi.mocked(fetch).mock.calls.length, 1);
    assert.equal(refresh.mock.calls.length, 0);
    vi.stubGlobal('fetch', answers({ US: 'closed', AU: 'season', CA: 'season' }));
    await act(() => vi.advanceTimersByTimeAsync(30_000));
    assert.equal(refresh.mock.calls.length, 1);
    await page.show(Date.now(), { lanes: { ...ALL, US: { ...OPEN, status: 'closed' } } });
    assert.equal(page.count('[data-result]'), kept, route);
    assert.equal(page.container.textContent.includes('Tình trạng nhận của tuyến này vừa thay đổi'), !kept, route);
    assert.equal(page.find('#gift-zip').value, zip);
  }
});

test('the site was updated and the page had to load again: the parcel is still there, the visitor is told, nobody’s contact details were kept', async () => {
  const now = T('2027-01-15T09:00:00');
  vi.setSystemTime(now);
  vi.stubGlobal('fetch', answers({ US: 'season', AU: 'season', CA: 'season' }));
  /** What useRefresh says before it asks for the page (next/navigation.jsx); `stays`: the answer came to this same document. */
  const leave = () => window.dispatchEvent(new Event('hmv:language-switch'));
  for (const [route, zip, stays] of [['US', '02108', false], ['AU', '3000', false], ['US', '02108', true]]) {
    const first = await mount(now, { live: true, intake: true, lanes: ALL });
    await first.check(route, zip);
    await first.set('gift-p0-i0-name', '1 áo dài đỏ');
    await first.set('request-email', 'khach@example.com');
    leave();
    assert.match(sessionStorage.getItem('hmv_gift_check'), /áo dài/);
    assert.doesNotMatch(sessionStorage.getItem('hmv_gift_check'), /khach@example/);
    const closed = { live: true, intake: true, lanes: { ...ALL, US: { ...OPEN, status: 'closed' } } };
    const page = stays ? first : await mount(now + 1000, closed);
    if (stays) await page.show(now + 1000, closed);
    assert.equal(sessionStorage.getItem('hmv_gift_check'), null);
    assert.equal(page.find('#gift-zip').value, zip);
    assert.equal(page.container.textContent.includes('Tình trạng nhận của tuyến này vừa thay đổi'), route === 'US', `${route} ${stays}`);
    assert.equal(page.count('[data-result]'), 0);
    await page.click('Kiểm tra');
    assert.equal(page.count('[data-result]'), 1);
  }
});

test('a lane that takes nothing: the text to copy, and nothing to send it with', async () => {
  const page = await mount(T('2027-01-15T09:00:00'), { intake: true });
  await page.check();
  assert.match(page.container.textContent, /Bước tiếp theo: soạn sẵn nội dung/);
  await page.set('gift-p0-i0-name', 'áo dài');
  await page.set('gift-origin', 'Đà Nẵng');
  await page.click('Soạn yêu cầu tư vấn');
  assert.match(page.find('#gift-draft').value, /02108/);
  assert.match(page.container.textContent, /Trang này chưa tiếp nhận yêu cầu trực tuyến/);
  assert.equal(page.count('[data-intake-form], [data-trial]'), 0);
});

/** The US parcel checked and named, its request form loaded. */
async function toSend(over) {
  const page = await mount(T('2027-01-15T09:00:00'), { intake: true, lanes: ALL, ...over });
  await page.check();
  vi.useRealTimers();
  await vi.waitFor(() => assert.ok(page.find('[data-intake-form]')), 10_000);
  vi.useFakeTimers();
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
  const page = await toSend();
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
  assert.deepEqual([url, body.lane, body.contact.phone, body.contact.company], ['/api/gift-parcel', 'season', '+84 912 345 678', undefined]);
  // The same content kept its key through all three attempts.
  assert.equal(JSON.parse(first.body).idempotencyKey, body.idempotencyKey);
  await page.click('Kiểm tra kiện khác');
  assert.deepEqual([page.count('[data-sent]'), page.find('#gift-zip').value], [0, '']);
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

test('the page is published only with its photograph: a clean checkout without it fails here', () => {
  assert.ok(!PAGES.includes(GIFTS_PATH) || existsSync(`public/media/${GIFT_PHOTO}`));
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
