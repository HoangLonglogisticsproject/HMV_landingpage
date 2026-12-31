// @vitest-environment jsdom
import { afterEach, beforeEach, test } from 'vitest';
import assert from 'node:assert/strict';
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { TestRouter } from '../../../support/TestRouter.jsx';
import { importNotice, importPath } from '@/data/agriImports.js';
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

test('/corridors: the three corridors, each linking to its page, and the brands that work on them', async () => {
  for (const lang of ['en', 'vi']) {
    await render(lang, '/corridors', h(CorridorsView, { lang }));
    assert.equal(container.querySelectorAll('h1').length, 1);
    // Corridors × brands in operation: 3 × 3 cells, 6 of them a brand working on the corridor; the brand in development has no column.
    assert.deepEqual([...container.querySelectorAll('#brands thead th')].slice(1).map(th => th.dataset.brand), ['agri-trade', 'border-trade', 'sourcing']);
    assert.deepEqual([...container.querySelectorAll('#brands tbody tr')].map(tr => [...tr.querySelectorAll('td')].map(td => Boolean(td.querySelector('svg.lucide-check')))),
      [[true, false, true], [true, false, true], [false, true, true]], lang);
    assert.deepEqual([...container.querySelectorAll('#corridors li a')].map(a => a.getAttribute('href')), CORRIDOR_IDS.map(id => localizePath(corridorPath(id), lang)));
  }
});

test('C1, in development: no action that could not be completed, its notice instead; no tariff rate is stated', async () => {
  for (const lang of ['en', 'vi']) {
    await render(lang, '/corridors/us-vietnam', h(CorridorView, { lang, id: 'us-vietnam' }));
    assert.equal(container.querySelector('h1').textContent, lang === 'en' ? 'U.S. – Vietnam trade corridor' : 'Hành lang thương mại Hoa Kỳ – Việt Nam');
    // Proposed: no U.S. supply source is presented as established.
    assert.ok(container.querySelector('section[aria-labelledby="page-title"] [data-status="proposed"]'));
    assert.doesNotMatch(container.textContent, /\d\s?%/);
    // No Trade Desk, no form, no inquiry link: neither intake on the site takes a product outside the catalog.
    assert.equal(container.querySelectorAll('button, form').length, 0, lang);
    assert.ok(![...container.querySelectorAll('a')].some(a => /contact|trade-desk|#route-assessment/.test(a.getAttribute('href'))), lang);
    assert.equal(cta().querySelector('h2').textContent, lang === 'en' ? 'In development' : 'Đang phát triển');
    assert.match(cta().textContent, lang === 'en'
      ? /HMV does not yet take U\.S\. sourcing requests through this website\. Supply, import conditions, HS codes and duties must be verified before any transaction can be confirmed\./
      : /HMV chưa tiếp nhận yêu cầu nguồn hàng Hoa Kỳ qua website này\. Nguồn cung, điều kiện nhập khẩu, mã HS và thuế cần được xác minh trước khi có thể xác nhận giao dịch\./);
  }
  assert.match(container.querySelector('#goods').textContent, /Chưa có nguồn cung Hoa Kỳ được xác lập/);
  // The goods are product groups under study: nothing "moves on this corridor" yet.
  assert.equal(container.querySelector('#goods h2').textContent, 'Nhóm hàng đang nghiên cứu');
  assert.deepEqual([...container.querySelectorAll('#brands a')].map(a => a.getAttribute('href')), ['/vi/ecosystem/agri-trade', '/vi/trade-solutions']);
});

test('C1 once the page of U.S. imports is open: what it is for now, in the state of the intake, and the way to it', async () => {
  for (const lang of ['en', 'vi']) for (const intake of [true, false]) {
    const imports = importNotice(lang, 'us', intake);
    await render(lang, '/corridors/us-vietnam', h(CorridorView, { lang, id: 'us-vietnam', imports }));
    assert.equal(cta().querySelector('a').getAttribute('href'), localizePath(importPath('us'), lang));
    assert.ok(cta().textContent.includes(imports.text));
    // Said to be taken only when it is.
    assert.equal(/welcomes sourcing inquiries|tiếp nhận nhu cầu/.test(cta().textContent), intake, `${lang} ${intake}`);
    // Still a corridor in development, with no supply established.
    assert.ok(container.querySelector('section[aria-labelledby="page-title"] [data-status="proposed"]'));
  }
});

test('C2, a trade corridor of catalog products, opens the Trade Desk with its code as the source', async () => {
  await render('en', '/corridors/vietnam-cambodia-global', h(CorridorView, { lang: 'en', id: 'vietnam-cambodia-global' }));
  assert.equal(container.querySelector('[data-status]'), null);
  const opened = [];
  const onOpen = e => opened.push(e.detail);
  window.addEventListener(OPEN_TRADE_DESK, onOpen);
  await act(() => cta().querySelector('button').click());
  window.removeEventListener(OPEN_TRADE_DESK, onOpen);
  assert.deepEqual(opened, [{ source: 'corridor_c2' }]);
});

test('Vietnam–Cambodia: the route assessment form is its action, and only the Moc Bai – Bavet crossing is named', async () => {
  await render('vi', '/corridors/vietnam-cambodia', h(CorridorView, { lang: 'vi', id: 'vietnam-cambodia' }));
  assert.equal(cta().querySelector('a').getAttribute('href'), '/vi/logistics/vietnam-cambodia-consolidation#route-assessment');
  assert.match(container.textContent, /Mộc Bài \(Tây Ninh\) – Bavet/);
  // Road LTL operated within the HMV ecosystem, never presented as CFS–CFS; not in development.
  assert.match(container.querySelector('h1 + p').textContent, /^Ghép hàng lẻ bằng đường bộ \(LTL\) giữa Việt Nam và Campuchia cho lô hàng B2B chưa đủ một xe riêng, bố trí theo từng lô hàng\.$/);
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
