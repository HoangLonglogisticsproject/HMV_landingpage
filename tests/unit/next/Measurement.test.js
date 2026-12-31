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
});
