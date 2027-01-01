// @vitest-environment jsdom
import { afterEach, beforeEach, test } from 'vitest';
import assert from 'node:assert/strict';
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { TestRouter } from '../../../support/TestRouter.jsx';
import { importNotice, importPath } from '@/data/agriImports.js';
import { brandPath } from '@/data/ecosystem/architecture.js';
import { ecosystem } from '@/data/ecosystem/ecosystem.js';
import { products, stages } from '@/data/hmv.js';
import { CATEGORY_IDS } from '@/data/productCategories.js';
import { claimsIn } from '@/data/unsupportedClaims.js';
import { FOCUS_QUICK_RFQ } from '@/features/inquiries/focus.js';
import { OPEN_TRADE_DESK } from '@/features/trade-desk/open.js';
import { SOURCING_CATEGORIES } from '@/features/trade-desk/rules.js';
import { localizePath } from '@/i18n/routes.js';
import { AgriTradeView } from '@/views/brands/AgriTradeView.jsx';
import { BorderTradeView } from '@/views/brands/BorderTradeView.jsx';
import { CommerceNetworkView } from '@/views/brands/CommerceNetworkView.jsx';
import { SourcingView } from '@/views/brands/SourcingView.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

// The landing pages of the four brands: each answers what it offers, to whom, which problems, which services, how the work
// runs, why HMV and how to ask, with its own copy, photograph and call to action on one page system.
const VIEWS = { 'agri-trade': AgriTradeView, 'border-trade': BorderTradeView, sourcing: SourcingView, 'commerce-network': CommerceNetworkView };
const LANGS = ['en', 'vi'];

let root, container;
beforeEach(() => {
  container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
});
afterEach(async () => {
  await act(() => root.unmount());
  container.remove();
});

const render = (id, lang) => act(() => root.render(h(TestRouter, { key: `${id}-${lang}`, path: localizePath(brandPath(id), lang) }, h(VIEWS[id], { lang }))));
const brandOf = (id, lang) => ecosystem(lang).brands.find(brand => brand.id === id);
const $ = selector => container.querySelector(selector);
const $$ = selector => [...container.querySelectorAll(selector)];
const hrefs = selector => $$(`${selector} a`).map(a => a.getAttribute('href'));
const jsonLd = type => $$('script[type="application/ld+json"]').map(s => JSON.parse(s.textContent)).find(data => data['@type'] === type);
/** What the page's Trade Desk buttons open, in order. */
async function deskOpens(selector) {
  const opened = [];
  const onOpen = e => opened.push(e.detail);
  window.addEventListener(OPEN_TRADE_DESK, onOpen);
  for (const button of $$(`${selector} button`)) await act(() => button.click());
  window.removeEventListener(OPEN_TRADE_DESK, onOpen);
  return opened;
}
const HERO = 'section[aria-labelledby="page-title"]';

test('one h1 that opens with the brand, its breadcrumb under the home page, its own photograph loaded first', async () => {
  for (const lang of LANGS) {
    const photographs = new Set();
    for (const id of Object.keys(VIEWS)) {
      await render(id, lang);
      const brand = brandOf(id, lang);
      assert.deepEqual($$('h1').map(e => e.textContent), [`${brand.name} ${brand.statement}`], `${lang} ${id}`);
      assert.equal(container.firstElementChild.dataset.brand, id);
      const crumbs = jsonLd('BreadcrumbList').itemListElement;
      assert.deepEqual(crumbs.map(({ position, name, item }) => [position, name, new URL(item).pathname]),
        [[1, lang === 'vi' ? 'Trang chủ' : 'Home', localizePath('/', lang)], [2, brand.name, localizePath(brand.path, lang)]], `${lang} ${id}`);
      const [hero, ...rest] = $$('img');
      assert.deepEqual([hero.getAttribute('loading'), hero.getAttribute('fetchpriority'), Boolean(hero.alt)], ['eager', 'high', true], id);
      for (const img of rest) assert.equal(img.getAttribute('loading'), 'lazy', `${id} ${img.src}`);
      photographs.add(hero.getAttribute('src'));
    }
    assert.equal(photographs.size, 4);
  }
});

test('every page answers the seven questions, in its own order; every section is named by its heading', async () => {
  const ORDER = {
    'agri-trade': ['page-title', 'initiate-trade', 'products', 'problems', 'customers', 'scope', 'process', 'why-hmv', 'cta-title'],
    'border-trade': ['page-title', 'services', 'freight', 'cross-border', 'problems', 'scope', 'process', 'documents', 'customers', 'why-hmv', 'cta-title'],
    sourcing: ['page-title', 'customers', 'product-groups', 'problems', 'chinese', 'process', 'scope', 'why-hmv', 'guides', 'cta-title'],
    'commerce-network': ['page-title', 'customers', 'roles', 'problems', 'scope', 'process', 'why-hmv', 'request'],
  };
  for (const lang of LANGS) {
    for (const [id, order] of Object.entries(ORDER)) {
      await render(id, lang);
      assert.deepEqual($$('section').map(s => s.id || s.getAttribute('aria-labelledby')), order, `${lang} ${id}`);
      for (const section of $$('section[aria-labelledby]')) assert.ok(document.getElementById(section.getAttribute('aria-labelledby')), `${id} ${section.id}`);
      const ids = $$('[id]').map(e => e.id);
      assert.deepEqual(ids, [...new Set(ids)], `${lang} ${id}`);
    }
  }
});

test('no unsupported claim, internal code, licence, fleet, warehouse ownership, transit time or guarantee on any brand page', async () => {
  const UNSUPPORTED = [
    /\bP0[1-5]\b|24\/7|JC ?Trans|GCP|Net Zero/i,
    /guarantee|certified|accredit|\bfleet\b|end-to-end/i,
    /đội xe|bảo đảm tuyệt đối|chứng nhận bởi|khép kín/i,
    /\d\s?[-–]\s?\d+\s?(h|hours|days|giờ|ngày)/i,
  ];
  for (const lang of LANGS) {
    for (const id of Object.keys(VIEWS)) {
      await render(id, lang);
      const text = `${container.textContent} ${$$('img').map(img => img.alt).join(' ')}`;
      assert.deepEqual(claimsIn(text), [], `${lang} ${id}`);
      assert.deepEqual(UNSUPPORTED.filter(claim => claim.test(text)), [], `${lang} ${id}`);
      assert.equal($$('a[href^="mailto:"], a[href^="tel:"]').length, 0, `${lang} ${id}`);
    }
  }
});

test('Service structured data: what the page says, provided by HMV Global; none for the brand in development', async () => {
  for (const lang of LANGS) {
    for (const id of ['agri-trade', 'border-trade', 'sourcing']) {
      await render(id, lang);
      const brand = brandOf(id, lang);
      const service = jsonLd('Service');
      assert.deepEqual([service.name, service.serviceType, service.description, new URL(service.url).pathname], [brand.name, brand.positioning, brand.lead, localizePath(brand.path, lang)]);
      assert.equal(service.provider['@id'], 'https://www.hmv-global.com/#organization');
      for (const text of [service.name, service.description]) assert.ok(container.textContent.includes(text), `${lang} ${id}: ${text}`);
      assert.deepEqual(service.areaServed?.map(a => a.name), id === 'border-trade' ? ['Vietnam', 'Cambodia', 'United States', 'Indonesia', 'Singapore', 'Malaysia', 'Taiwan', 'South Korea', 'Canada'] : undefined);
      assert.deepEqual(Object.keys(service).filter(k => /offer|price|rating|review/i.test(k)), []);
    }
    await render('commerce-network', lang);
    assert.equal(jsonLd('Service'), undefined);
  }
});

test('who does what: three columns by who performs the work, with the note on the legal entities', async () => {
  for (const id of ['agri-trade', 'border-trade', 'sourcing', 'commerce-network']) {
    await render(id, 'en');
    assert.deepEqual($$('#scope [data-delivery]').map(e => [e.dataset.delivery, e.querySelector('h3').textContent]),
      [['hmv', 'By HMV'], ['ecosystem', 'Through the HMV ecosystem'], ['partner', 'With independent partners']], id);
    assert.match($('[data-legal-note]').textContent, /more than one legal entity.*contracting party, the invoicing party and the operating service provider/s, id);
  }
  await render('border-trade', 'en');
  const group = key => $(`#scope [data-delivery="${key}"]`).textContent;
  assert.match(group('ecosystem'), /Vietnam–Cambodia consolidation.*HMV arranges road-based LTL consolidation/s);
  assert.doesNotMatch(group('ecosystem'), /CFS/);
  assert.doesNotMatch(group('hmv'), /consolidation|Warehousing/);
});

test('HMV Global AgriTrade: the Quick RFQ right after the hero, the whole catalogue in its groups, the order stages at their anchors', async () => {
  for (const lang of LANGS) {
    await render('agri-trade', lang);
    // The catalogue: every product and every group, each to its page.
    const links = hrefs('#products');
    for (const id of [...products.map(p => p.id), ...CATEGORY_IDS]) assert.ok(links.includes(localizePath(`/products/${id}`, lang)), `${lang} ${id}`);
    assert.ok(links.includes(localizePath('/ecosystem/agri-trade/products', lang)));
    // The product pages link to the stages by id.
    assert.deepEqual($$('#process ol > li').map(li => li.id), stages.map(stage => stage.id));
    assert.equal($$('form').length, 1);
    assert.ok($('#initiate-trade form') && $('[data-sticky-supply-cta]'));
  }
  // The quotation buttons lead to the form on the page; the closing band also offers the Trade Desk.
  let focused = 0;
  const onFocus = () => { focused += 1; };
  window.addEventListener(FOCUS_QUICK_RFQ, onFocus);
  assert.deepEqual(await deskOpens(HERO), []);
  assert.equal(focused, 1);
  assert.deepEqual(await deskOpens('[data-final-cta]'), [{ source: 'agri_trade_final' }]);
  assert.equal(focused, 2);
  window.removeEventListener(FOCUS_QUICK_RFQ, onFocus);
  // U.S. sourcing is in development, and the page says no request for it is taken through the website.
  const us = $('#scope [data-delivery="hmv"] [data-status="proposed"]');
  assert.match(us.closest('li').textContent, /Nguồn nông sản Hoa Kỳ cho Việt Nam.*Nhóm hàng đang nghiên cứu:.*HMV chưa tiếp nhận yêu cầu nguồn hàng Hoa Kỳ qua website này/s);
});

test('HMV Global AgriTrade once the page of U.S. imports is open: its state in place of “not taken”, with the way to it', async () => {
  for (const lang of LANGS) for (const intake of [true, false]) {
    const usImports = importNotice(lang, 'us', intake);
    await act(() => root.render(h(TestRouter, { key: `${lang}-${intake}`, path: localizePath(brandPath('agri-trade'), lang) }, h(AgriTradeView, { lang, imports: ['us'], usImports }))));
    const entry = $(`#scope a[href="${localizePath(importPath('us'), lang)}"]`).closest('li');
    assert.ok(entry.textContent.includes(usImports.text) && entry.querySelector('[data-status="proposed"]'));
    assert.doesNotMatch($('#scope').textContent, /does not (yet )?take U\.S\.|chưa tiếp nhận/);
    assert.equal(/welcomes sourcing inquiries|tiếp nhận nhu cầu/.test($('#scope').textContent), intake, `${lang} ${intake}`);
  }
});

test('HMV Global Logistics: a freight quotation first, then the crossing in four places, six steps and the consolidation page; no form of its own', async () => {
  for (const [lang, places] of [['en', ['Ho Chi Minh City', 'Moc Bai', 'Bavet', 'Phnom Penh']], ['vi', ['TP. Hồ Chí Minh', 'Mộc Bài', 'Bavet', 'Phnom Penh']]]) {
    await render('border-trade', lang);
    assert.match($(HERO).textContent, lang === 'en' ? /HMV Global Logistics.*International freight with a focus on the U\.S\. market/ : /HMV Global Logistics.*Vận tải quốc tế chuyên tuyến Mỹ/);
    assert.deepEqual($$('section[id]').map(s => s.id).slice(0, 3), ['services', 'freight', 'cross-border']);
    assert.match($('#cross-border').textContent, /Complex Customs\. Connected Trade\./);
    assert.deepEqual($$('#cross-border ol .font-display').map(e => e.textContent), places);
    assert.equal($$('#process li').length, 6);
    const consolidation = localizePath('/logistics/vietnam-cambodia-consolidation', lang);
    const logistics = `${localizePath('/contact', lang)}?service=logistics`;
    for (const at of [HERO, '[data-final-cta]']) assert.deepEqual(hrefs(at).filter(href => !/^\/(vi)?$/.test(href)), [`${logistics}&from=logistics`, `${logistics}&need=customs&from=logistics`], `${lang} ${at}`);
    assert.deepEqual(hrefs('#cross-border'), [consolidation, `${logistics}&need=transit&from=logistics`]);
    assert.equal($$('form, button').length, 0, lang);
  }
});

test('HMV Global Sourcing: any product group, seven steps with who does what, the Chinese page; every request opens the sourcing desk', async () => {
  for (const lang of LANGS) {
    await render('sourcing', lang);
    assert.deepEqual($$('#product-groups li').map(li => li.textContent), Object.values(SOURCING_CATEGORIES).map(name => name[lang]));
    // Agricultural buyers go to the HMV Global AgriTrade catalogue.
    assert.deepEqual(hrefs('#product-groups'), [localizePath('/ecosystem/agri-trade/products', lang)]);
    const { labels, steps } = brandOf('sourcing', lang).process;
    const rows = $$('#process [role="row"]').slice(1);
    assert.equal(rows.length, 7);
    rows.forEach((row, i) => {
      for (const key of ['hmv', 'buyer', 'output']) assert.ok(row.textContent.includes(`${labels[key]}${steps[i][key]}`), `${lang} step ${i + 1} ${key}`);
    });
    // A page-scoped locale: never localized into /vi. No unreviewed Chinese text on the page.
    assert.deepEqual($$('#chinese a').map(a => [a.getAttribute('href'), a.hreflang]), [['/zh-cn/cassava-chips', 'zh-CN']]);
    assert.doesNotMatch(container.textContent, /[㐀-鿿]/, lang);
    assert.doesNotMatch(container.textContent, /our (clients|customers) in China|office in China|khách hàng của chúng tôi/i);
    assert.deepEqual(await deskOpens('section'), [{ source: 'sourcing_hero', mode: 'sourcing' }, { source: 'sourcing_final', mode: 'sourcing' }], lang);
  }
});

test('HMV Global Commerce Network: in development, for service companies only, its own form of totals and choices, no other inquiry form', async () => {
  await render('commerce-network', 'vi');
  assert.equal($(`${HERO} [data-status="proposed"]`).textContent, 'Đang phát triển');
  assert.match($(HERO).textContent, /chưa đi vào khai thác thương mại/);
  assert.match($('#customers').textContent, /HMV không bán, không báo giá và không liên hệ seller cá nhân/);
  // Who holds which role: the partner's sellers and data, HMV's coordination, the participating companies' facilities.
  assert.equal($$('#roles h3').length, 3);
  const form = $('#request form');
  assert.deepEqual([...form.querySelectorAll('[name]')].map(e => e.name),
    ['skus', 'monthlyKg', 'monthlyCbm', 'frequency', 'origin', 'destination', 'company', 'name', 'email', 'phone', 'website']);
  assert.deepEqual([...form.querySelectorAll('select')].map(s => s.name), ['frequency', 'origin', 'destination']);
  assert.equal(form.querySelectorAll('textarea').length, 0);
  // CBM alone is optional among the volumes.
  assert.deepEqual(['skus', 'monthlyKg', 'monthlyCbm', 'frequency'].map(f => form.querySelector(`label[for$="-${f}"]`).textContent.includes('(không bắt buộc)')), [false, false, true, false]);
  assert.equal($$('form').length, 1);
  assert.deepEqual(hrefs(HERO).filter(href => href !== '/vi'), ['/vi/ecosystem/commerce-network#request']);
  // The general logistics inquiry takes free text, where a seller's details could be kept: nothing on the page leads to it.
  assert.ok(!hrefs('section').some(href => href.includes('service=logistics') || href.includes('#route-assessment')));
  assert.deepEqual(await deskOpens('section:not(#request)'), []);
});
