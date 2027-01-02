// @vitest-environment jsdom
import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { track } from '@/lib/analytics.js';
import { Measurement } from '@/next/Measurement.tsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const path = vi.hoisted(() => ({ now: '/vi' }));
vi.mock('next/navigation', () => ({ usePathname: () => path.now }));

let container, root;
const mount = () => act(() => root.render(h(Measurement, { lang: 'vi', ga: 'G-ABC1234567', pixel: '123456789012345' })));
const scripts = () => [...document.head.querySelectorAll('script')].map(s => s.src);
const button = text => [...container.querySelectorAll('button')].find(b => b.textContent === text);
const google = name => (window.gaLayer ?? []).map(args => [...args]).filter(([, event]) => event === name);
beforeEach(() => {
  path.now = '/vi';
  localStorage.clear();
  container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
});
afterEach(async () => {
  await act(() => root.unmount());
  container.remove();
  document.head.replaceChildren();
  for (const name of ['gaLayer', 'fbq', '_fbq', 'dataLayer']) delete window[name];
});

test('before an answer and after a no: the question or nothing, no script and no event passed on', async () => {
  await mount();
  assert.match(container.textContent, /Cho phép HMV đo lượt truy cập\?/);
  track('campaign_view', { campaign: 'tet_2027', locale: 'vi' });
  assert.deepEqual([scripts(), window.gaLayer, window.fbq], [[], undefined, undefined]);
  await act(() => button('Từ chối').click());
  track('generate_lead', { product: 'gift-parcel-review' });
  assert.equal(container.textContent, '');
  assert.deepEqual([scripts(), window.gaLayer, window.fbq], [[], undefined, undefined]);
  // The answer can be changed on the privacy page.
  path.now = '/vi/privacy';
  await mount();
  assert.match(container.textContent, /Bạn đã từ chối\./);
});

test('what the providers’ own scripts read is clean before they are loaded and at every event: the address, and the page before', async () => {
  const before = Object.getOwnPropertyDescriptor(Document.prototype, 'referrer');
  Object.defineProperty(document, 'referrer', { configurable: true, get: () => 'https://mail.example.com/u/buyer@example.com' });
  const place = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'request' }));
  sessionStorage.clear();
  const seen = [];
  const append = document.head.append.bind(document.head);
  const read = () => seen.push([location.href, document.referrer]);
  const loads = vi.spyOn(document.head, 'append').mockImplementation((...nodes) => { read(); append(...nodes); });
  const dirty = '/vi?to=jp&utm_source=facebook&utm_campaign=12345678&utm_content=1234567890123456789012&utm_term=buyer%2540example.com&name=Nguyen+Van+Test#request';
  history.replaceState({ kept: true }, '', dirty);
  try {
    await mount();
    assert.ok(location.href.endsWith(dirty), 'nothing is touched before a yes');
    await act(() => button('Đồng ý').click());
    assert.equal(loads.mock.calls.length, 2);
    // A later address with the same mistake, then an accepted request.
    history.replaceState(history.state, '', dirty);
    const fbq = window.fbq;
    window.fbq = Object.assign((...args) => { read(); fbq(...args); }, { queue: fbq.queue });
    track('generate_lead', { product: 'gift-parcel-review', locale: 'vi' });
    assert.deepEqual(seen, Array(3).fill([`${location.origin}/vi?to=jp&utm_source=facebook&utm_campaign=unlisted#request`, 'https://mail.example.com/']));
    assert.deepEqual(history.state, { kept: true });
    assert.ok(!/buyer|12345678(?!9012345)|123456789012345678|Nguyen|mail\.example\.com\/u/.test(JSON.stringify([window.gaLayer.map(args => [...args]), window.fbq.queue])));
    assert.equal(google('generate_lead').length, 1);
    // HMV's own record of the visit still has the link's words.
    assert.equal(JSON.parse(sessionStorage.getItem('hmv_utm')).campaign, '12345678');
  } finally {
    place.remove();
    loads.mockRestore();
    delete document.referrer;
    assert.ok(before);
    history.replaceState(null, '', '/');
  }
});

test('a page that does not exist is not measured, its address is whatever somebody typed; the next page of the visit is', async () => {
  document.head.append(Object.assign(document.createElement('meta'), { name: 'robots', content: 'noindex' }));
  history.replaceState(null, '', '/vi/buyer%40example.com');
  await mount();
  await act(() => button('Đồng ý').click());
  track('generate_lead', { product: 'gift-parcel-review' });
  assert.deepEqual([scripts(), window.gaLayer, window.fbq], [[], undefined, undefined]);
  document.head.replaceChildren();
  history.replaceState(null, '', '/vi/insights');
  path.now = '/vi/insights';
  await mount();
  track('generate_lead', { product: 'gift-parcel-review' });
  assert.deepEqual([scripts().length, google('page_view').length, google('generate_lead').length], [2, 1, 1]);
  assert.ok(!JSON.stringify(window.gaLayer.map(args => [...args])).includes('buyer'));
  history.replaceState(null, '', '/');
});

test('after a yes: one page view a page, every event to GA4, only page views and leads to Meta, nothing twice', async () => {
  await mount();
  await act(() => button('Đồng ý').click());
  assert.deepEqual(scripts().map(src => new URL(src).host), ['www.googletagmanager.com', 'connect.facebook.net']);
  const meta = () => window.fbq.queue.filter(([word]) => word === 'track').map(args => args.slice(1));
  assert.deepEqual([google('page_view').length, meta()], [1, [['PageView']]]);
  track('campaign_click', { campaign: 'tet_2027', source: 'hero', locale: 'vi' });
  track('generate_lead', { product: 'gift-parcel-review', locale: 'vi', destination: 'jp', email: 'a@example.com' });
  assert.deepEqual(google('campaign_click')[0][2], { campaign: 'tet_2027', source: 'hero', locale: 'vi' });
  assert.deepEqual(google('generate_lead').map(args => args[2]), [{ product: 'gift-parcel-review', locale: 'vi', destination: 'jp' }]);
  assert.deepEqual(meta().at(-1), ['Lead', { content_category: 'gift-parcel-review' }]);
  path.now = '/vi/gui-qua-tu-viet-nam';
  await mount();
  assert.deepEqual([google('page_view').length, scripts().length], [2, 2]);
  assert.equal(window.fbq.allowDuplicatePageViews, true, 'else the script drops every page view after the first');
});
