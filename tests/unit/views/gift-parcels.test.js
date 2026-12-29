// @vitest-environment jsdom
import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { TestRouter } from '../../support/TestRouter.jsx';
import { LANES } from '@/data/logistics/giftSeason.js';
import { GiftParcelsView } from '@/views/gift-parcels/GiftParcelsView.jsx';
import { giftsMeta } from '@/views/meta.js';
import { giftEntry } from '@/data/logistics/giftParcels.js';
import { GIFTS_PATH, delocalizePath, localizePath, switchHref } from '@/i18n/routes.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const refresh = vi.hoisted(() => vi.fn());
vi.mock('@/lib/navigation', async importOriginal => ({ ...await importOriginal(), useRefresh: () => refresh }));

const T = time => Date.parse(`${time}+07:00`);
const TET = /Tết|before Tet/i;
const view = (lang, now, over) => h(TestRouter, { path: localizePath(GIFTS_PATH, lang) }, h(GiftParcelsView, { lang, now, live: false, lanes: LANES, hint: { route: '', role: '' }, trial: false, ...over }));
const OPEN = { status: 'open', cutoff: null, yearRound: true, updatedBy: 'test', updatedAt: '2026-12-29' };
const html = (...args) => renderToStaticMarkup(view(...args));

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); refresh.mockClear(); });

test('from 6 February nothing on the page or in its metadata offers Tết, in either language', () => {
  for (const lang of ['vi', 'en']) {
    assert.match(html(lang, T('2027-02-05T23:59:59')), TET);
    assert.match(JSON.stringify(giftsMeta(lang, true)), TET);
    assert.doesNotMatch(html(lang, T('2027-02-06T00:00:00')), TET);
    assert.doesNotMatch(JSON.stringify([giftsMeta(lang, false), giftEntry(lang)]), TET);
  }
});

test('one lane ends without touching the others; closing the last one ends the season', () => {
  const now = T('2027-01-15T09:00:00');
  const states = markup => [...markup.matchAll(/data-lane="(\w+)" data-state="(\w+)"/g)].map(m => m[2]);
  assert.deepEqual(states(html('vi', now, { lanes: { ...LANES, AU: { ...OPEN, status: 'full' }, US: OPEN } })), ['season', 'full', 'pending']);
  const all = Object.fromEntries(Object.entries(LANES).map(([id, lane]) => [id, { ...lane, status: 'closed' }]));
  assert.doesNotMatch(html('vi', now, { lanes: all }), TET);
});

test('an unconfirmed lane shows no deadline and is not said to take inquiries; the page says that no parcel is taken', () => {
  const cutoff = '2027-01-20T17:00:00+07:00';
  const markup = html('vi', T('2027-01-15T09:00:00'), { lanes: { ...LANES, US: { ...OPEN, cutoff, updatedBy: '' } } });
  assert.doesNotMatch(markup, /Hạn giao kiện|Đang nhận/);
  assert.match(markup, /HMV chưa nhận kiện/);
  const open = html('vi', T('2027-01-15T09:00:00'), { lanes: { ...LANES, US: { ...OPEN, cutoff } } });
  assert.match(open, /Đang nhận tư vấn gửi Tết[\s\S]*Hạn giao kiện trước Tết: 17:00/);
  assert.doesNotMatch(open, /HMV chưa nhận kiện/);
});

test('an open tab asks the server again the minute the season ends', async () => {
  vi.setSystemTime(T('2027-02-05T23:59:00'));
  const container = document.body.appendChild(document.createElement('div'));
  const root = createRoot(container);
  await act(() => root.render(view('vi', Date.now(), { live: true })));
  await act(() => vi.advanceTimersByTime(59_000));
  assert.equal(refresh.mock.calls.length, 0);
  await act(() => vi.advanceTimersByTime(2_000));
  assert.equal(refresh.mock.calls.length, 1);
  await act(() => root.unmount());
  container.remove();
});

test('the intake on: a form to send only for a lane that takes requests; for an unconfirmed one the text to copy, and nothing to send it with', async () => {
  const container = document.body.appendChild(document.createElement('div'));
  for (const [lane, forms] of [[OPEN, 1], [LANES.US, 0]]) {
    const root = createRoot(container);
    await act(() => root.render(view('vi', T('2027-01-15T09:00:00'), { intake: true, lanes: { ...LANES, US: lane } })));
    const field = name => container.querySelector(`#gift-${name}`);
    const set = (element, value) => act(() => {
      Object.getOwnPropertyDescriptor(Object.getPrototypeOf(element), 'value').set.call(element, value);
      element.dispatchEvent(new Event(element.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
    });
    const click = text => act(() => [...container.querySelectorAll('button')].find(b => b.textContent.trim() === text || b.value === text).click());
    await click('US');
    await click('sender');
    for (const [name, value] of [['zip', '02108'], ['address', 'street'], ['p0-i0-kind', 'clothes'], ['p0-i0-name', 'áo dài']]) await set(field(name), value);
    await click('Kiểm tra');
    await set(field('origin'), 'Đà Nẵng');
    await click('Soạn yêu cầu tư vấn');
    assert.match(field('draft').value, /02108/);
    vi.useRealTimers();
    if (forms) await vi.waitFor(() => assert.ok(container.querySelector('[data-intake-form]')), 10_000);
    assert.equal(container.querySelectorAll('[data-intake-form]').length, forms);
    vi.useFakeTimers();
    await act(() => root.unmount());
  }
  container.remove();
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
