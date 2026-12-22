// @vitest-environment jsdom
import { afterEach, beforeEach, test } from 'vitest';
import assert from 'node:assert/strict';
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { TestRouter } from '../../../support/TestRouter.jsx';
import { CORRIDOR_IDS, corridorPath } from '@/data/ecosystem/architecture.js';
import { OPEN_TRADE_DESK } from '@/features/trade-desk/open.js';
import { localizePath } from '@/i18n/routes.js';
import { CorridorView } from '@/views/corridors/CorridorView.jsx';
import { CorridorsView } from '@/views/corridors/CorridorsView.jsx';
import { corridorMeta, corridorsMeta } from '@/views/meta.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let root, container;
beforeEach(() => {
  container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
});
afterEach(async () => {
  await act(() => root.unmount());
  container.remove();
});

const render = (lang, path, view) => act(() => root.render(h(TestRouter, { path: localizePath(path, lang) }, view)));
const cta = () => container.querySelector('section[aria-labelledby="cta-title"]');

test('/corridors: the three corridors, each linking to its page', async () => {
  for (const lang of ['en', 'vi']) {
    await render(lang, '/corridors', h(CorridorsView, { lang }));
    assert.equal(container.querySelectorAll('h1').length, 1);
    assert.deepEqual([...container.querySelectorAll('#corridors li a')].map(a => a.getAttribute('href')), CORRIDOR_IDS.map(id => localizePath(corridorPath(id), lang)));
  }
});

test('a trade corridor opens the Trade Desk with its code as the source; no tariff rate is stated', async () => {
  await render('en', '/corridors/us-vietnam', h(CorridorView, { lang: 'en', id: 'us-vietnam' }));
  assert.equal(container.querySelector('h1').textContent, 'U.S. – Vietnam');
  // Proposed: no U.S. supply source is presented as established.
  assert.equal(container.querySelector('[data-status="proposed"]').textContent, 'In development');
  assert.match(container.querySelector('#goods').textContent, /no U\.S\. supply source is established yet/);
  assert.match(container.querySelector('#goods').textContent, /this page states no tariff rate/);
  assert.doesNotMatch(container.textContent, /\d\s?%/);
  assert.deepEqual([...container.querySelectorAll('#lines a')].map(a => a.getAttribute('href')), ['/ecosystem/agri-trade', '/ecosystem/trade-services']);
  const opened = [];
  const onOpen = e => opened.push(e.detail);
  window.addEventListener(OPEN_TRADE_DESK, onOpen);
  await act(() => cta().querySelector('button').click());
  window.removeEventListener(OPEN_TRADE_DESK, onOpen);
  assert.deepEqual(opened, [{ source: 'corridor_c1' }]);
});

test('Vietnam–Cambodia: the route assessment form is its action, and only the Moc Bai – Bavet crossing is named', async () => {
  await render('vi', '/corridors/vietnam-cambodia', h(CorridorView, { lang: 'vi', id: 'vietnam-cambodia' }));
  assert.equal(cta().querySelector('a').getAttribute('href'), '/vi/logistics/vietnam-cambodia-consolidation#route-assessment');
  assert.match(container.textContent, /Mộc Bài \(Tây Ninh\) – Bavet/);
  // Road LTL operated within the HMV ecosystem, never presented as CFS–CFS; not in development.
  assert.match(container.querySelector('h1 + p').textContent, /^Ghép hàng lẻ bằng đường bộ \(LTL\) giữa Việt Nam và Campuchia cho lô hàng B2B chưa đủ một xe riêng, do hệ sinh thái HMV tổ chức\.$/);
  assert.doesNotMatch(container.textContent, /CFS/);
  assert.equal(container.querySelector('[data-status]'), null);
  // The other gates are a claim of the claim registry until verified.
  assert.doesNotMatch(container.textContent, /Bình Hiệp|Tân Nam|ba cửa khẩu|3 cửa khẩu/);
});

test('titles and descriptions: each corridor page its own, descriptions within 160 characters', () => {
  for (const lang of ['en', 'vi']) {
    const metas = [corridorsMeta(lang), ...CORRIDOR_IDS.map(id => corridorMeta(lang, id))];
    assert.equal(new Set(metas.map(m => m.title)).size, metas.length);
    for (const { description } of metas) assert.ok(description.length <= 160, `${lang}: ${description}`);
  }
});
