// @vitest-environment jsdom
import { afterEach, beforeEach, test } from 'vitest';
import assert from 'node:assert/strict';
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { TestRouter } from '../../../support/TestRouter.jsx';
import { LINE_IDS, linePath } from '@/data/ecosystem/architecture.js';
import { OPEN_TRADE_DESK } from '@/features/trade-desk/open.js';
import { localizePath } from '@/i18n/routes.js';
import { BusinessLineView } from '@/views/ecosystem/BusinessLineView.jsx';
import { CommerceCargoView } from '@/views/ecosystem/CommerceCargoView.jsx';
import { EcosystemView } from '@/views/ecosystem/EcosystemView.jsx';
import { ecosystemMeta, lineMeta } from '@/views/meta.js';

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
const $$ = selector => [...container.querySelectorAll(selector)];
const hrefs = () => $$('a').map(a => a.getAttribute('href'));

test('/ecosystem: one heading, the three lines with Commerce Cargo under Supply Chain, the corridor matrix, the Trade Desk', async () => {
  for (const lang of ['en', 'vi']) {
    await render(lang, '/ecosystem', h(EcosystemView, { lang }));
    assert.equal($$('h1').length, 1, lang);
    assert.deepEqual($$('#business-lines h3').map(e => e.textContent), ['HMV Agri Trade', 'HMV Trade Services', 'HMV Supply Chain']);
    for (const path of [...LINE_IDS.map(linePath), linePath('commerce-cargo'), '/corridors/us-vietnam']) assert.ok(hrefs().includes(localizePath(path, lang)), `${lang} ${path}`);
    // Corridors × lines: 3 × 3 cells, 7 of them a line working on the corridor.
    assert.equal($$('#corridors tbody td').length, 9);
    assert.equal($$('#corridors tbody td svg.lucide-check').length, 7);
    // No cart anywhere: the supply chain line's icon is a package.
    assert.equal($$('svg.lucide-shopping-cart, svg.lucide-shopping-bag').length, 0);
  }
  const opened = [];
  const onOpen = e => opened.push(e.detail);
  window.addEventListener(OPEN_TRADE_DESK, onOpen);
  await act(() => $$('section[aria-labelledby="cta-title"] button')[0].click());
  window.removeEventListener(OPEN_TRADE_DESK, onOpen);
  assert.deepEqual(opened, [{ source: 'ecosystem' }]);
});

test('a business line: what HMV does apart from what runs through its partner network, its corridors and its action', async () => {
  await render('en', '/ecosystem/supply-chain', h(BusinessLineView, { lang: 'en', id: 'supply-chain' }));
  const group = key => container.querySelector(`[data-delivery="${key}"]`);
  assert.match(group('hmv').querySelector('h3').textContent, /^By HMV$/);
  assert.match(group('partner').querySelector('h3').textContent, /^Through HMV’s partner network$/);
  assert.match(group('partner').textContent, /Vietnam–Cambodia consolidation/);
  assert.doesNotMatch(group('hmv').textContent, /consolidation|Warehousing/);
  // The program, the corridors it works on, and a logistics inquiry rather than the (agricultural) Trade Desk.
  assert.ok(hrefs().includes('/ecosystem/supply-chain/commerce-cargo'));
  assert.deepEqual($$('#corridors a').map(a => a.getAttribute('href')), ['/corridors/vietnam-cambodia-global', '/corridors/vietnam-cambodia']);
  assert.equal(container.querySelector('section[aria-labelledby="cta-title"] a').getAttribute('href'), '/contact?service=logistics');
  assert.equal(container.querySelector('section[aria-labelledby="cta-title"] button'), null);

  await render('vi', '/ecosystem/agri-trade', h(BusinessLineView, { lang: 'vi', id: 'agri-trade' }));
  assert.equal(container.querySelector('h1').textContent, 'HMV Agri Trade');
  assert.ok(container.querySelector('[data-delivery="partner"]').textContent.includes('Qua mạng lưới đối tác của HMV'));
  assert.ok(!hrefs().includes('/vi/ecosystem/supply-chain/commerce-cargo'));
  assert.ok(container.querySelector('section[aria-labelledby="cta-title"] button'));
});

test('Commerce Cargo: for fulfillment companies, partner-level data, no intake form (it leads back to HMV Supply Chain)', async () => {
  await render('vi', '/ecosystem/supply-chain/commerce-cargo', h(CommerceCargoView, { lang: 'vi' }));
  assert.match(container.querySelector('h1').textContent, /doanh nghiệp fulfillment/);
  assert.match(container.querySelector('#audience').textContent, /HMV không nhận seller trực tiếp/);
  assert.match(container.querySelector('#assessment').textContent, /không lưu danh sách seller/);
  assert.equal(container.querySelector('section[aria-labelledby="cta-title"] a').getAttribute('href'), '/vi/ecosystem/supply-chain');
  assert.ok(!hrefs().some(href => href.includes('/contact')), 'no inquiry form is reached from the program page');
  assert.equal(container.querySelectorAll('form, button').length, 0);
});

test('titles and descriptions: each page its own, descriptions within 160 characters', () => {
  for (const lang of ['en', 'vi']) {
    const metas = [ecosystemMeta(lang), ...[...LINE_IDS, 'commerce-cargo'].map(id => lineMeta(lang, id))];
    assert.equal(new Set(metas.map(m => m.title)).size, metas.length);
    for (const { title, description } of metas) {
      assert.ok(title && description.length <= 160, `${lang} ${title}: ${description.length}`);
    }
  }
});
