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
    // The proposed corridor is marked in the matrix too, never shown like an operating one.
    assert.deepEqual($$('#corridors tbody th').map(th => Boolean(th.querySelector('[data-status="proposed"]'))), [true, false, false]);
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

test('a business line: what HMV does, what the HMV ecosystem operates, what independent partners do; modes, corridors, action', async () => {
  await render('en', '/ecosystem/supply-chain', h(BusinessLineView, { lang: 'en', id: 'supply-chain' }));
  const group = key => container.querySelector(`[data-delivery="${key}"]`);
  assert.deepEqual($$('[data-delivery]').map(e => e.dataset.delivery), ['hmv', 'ecosystem', 'partner']);
  assert.match(group('hmv').querySelector('h3').textContent, /^By HMV$/);
  assert.match(group('ecosystem').querySelector('h3').textContent, /^Operated within the HMV ecosystem$/);
  assert.match(group('partner').querySelector('h3').textContent, /^With independent partners$/);
  // Consolidation, warehousing and road transport are the ecosystem's; carriers and destination agents are partners.
  assert.match(group('ecosystem').textContent, /Vietnam–Cambodia consolidation.*HMV arranges road-based LTL consolidation/s);
  assert.doesNotMatch(group('ecosystem').textContent, /CFS/);
  assert.match(group('ecosystem').textContent, /Warehousing & road transport/);
  assert.match(group('partner').textContent, /Sea & air freight.*Destination agents/s);
  assert.doesNotMatch(group('hmv').textContent, /consolidation|Warehousing/);
  // Wherever the ecosystem's work is shown: more than one legal entity can take part, three roles told apart.
  assert.match(container.querySelector('[data-legal-note]').textContent, /more than one legal entity.*contracting party, the invoicing party and the operating service provider/s);
  // The page publishes no ownership structure and no "trade house" position.
  assert.doesNotMatch(container.textContent, /same owner|chủ sở hữu|trade house/i);
  assert.deepEqual($$('#service-modes dt').map(e => e.textContent), ['CFS–CFS', 'Port-to-port', 'Warehouse-to-warehouse', 'Door-to-door']);
  // The program, the corridors it works on, and a logistics inquiry rather than the (agricultural) Trade Desk.
  assert.ok(hrefs().includes('/ecosystem/supply-chain/commerce-cargo'));
  // The page's logistics inquiry is not Commerce Cargo's intake: the program card says so.
  assert.match(container.querySelector('[data-intake-note]').textContent, /^Not taken through the logistics inquiry/);
  assert.deepEqual($$('#corridors a').map(a => a.getAttribute('href')), ['/corridors/vietnam-cambodia-global', '/corridors/vietnam-cambodia']);
  assert.equal(container.querySelector('section[aria-labelledby="cta-title"] a').getAttribute('href'), '/contact?service=logistics');
  assert.equal(container.querySelector('section[aria-labelledby="cta-title"] button'), null);

  await render('vi', '/ecosystem/agri-trade', h(BusinessLineView, { lang: 'vi', id: 'agri-trade' }));
  assert.equal(container.querySelector('h1').textContent, 'HMV Agri Trade');
  assert.ok(container.querySelector('[data-delivery="partner"]').textContent.includes('Cùng đối tác độc lập'));
  // No ecosystem step on this line: no legal-entity note, no service modes. U.S. sourcing is in development, and the page
  // says, in its lead and its item, that no U.S. request is taken through the website.
  assert.equal(container.querySelector('[data-legal-note], #service-modes'), null);
  const us = container.querySelector('[data-delivery="hmv"] [data-status="proposed"]');
  assert.equal(us.textContent, 'Đang phát triển');
  assert.match(us.parentElement.textContent, /^Nguồn nông sản Hoa Kỳ cho Việt Nam.*Nhóm hàng đang nghiên cứu:.*HMV chưa tiếp nhận yêu cầu nguồn hàng Hoa Kỳ qua website này/s);
  assert.match(container.querySelector('h1 + p').textContent, /HMV chưa tiếp nhận yêu cầu nguồn hàng Hoa Kỳ qua website này/);
  assert.doesNotMatch(container.textContent, /xem xét theo từng yêu cầu/);
  // The button names the supply the Trade Desk takes, beside the line's summary (U.S. sourcing in development).
  const band = container.querySelector('section[aria-labelledby="cta-title"]');
  assert.equal(band.querySelector('button').textContent, 'Gửi yêu cầu nguồn nông sản Việt Nam & Campuchia');
  assert.match(band.querySelector('p').textContent, /nguồn nông sản Hoa Kỳ cho nhà sản xuất tại Việt Nam đang trong giai đoạn phát triển/);
  assert.ok(!hrefs().includes('/vi/ecosystem/supply-chain/commerce-cargo'));
  assert.ok(container.querySelector('section[aria-labelledby="cta-title"] button'));
});

test('Commerce Cargo: for fulfillment companies, partner-level data, no intake form (it leads back to HMV Supply Chain)', async () => {
  await render('vi', '/ecosystem/supply-chain/commerce-cargo', h(CommerceCargoView, { lang: 'vi' }));
  assert.match(container.querySelector('h1').textContent, /doanh nghiệp fulfillment/);
  // Still proposed: the ecosystem's logistics capability does not make the program a commercial operation.
  assert.equal(container.querySelector('section[aria-labelledby="page-title"] [data-status="proposed"]').textContent, 'Đang phát triển');
  assert.match(container.querySelector('#scope').textContent, /chưa đi vào khai thác thương mại/);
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
