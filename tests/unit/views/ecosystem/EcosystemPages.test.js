// @vitest-environment jsdom
import { afterEach, beforeEach, test } from 'vitest';
import assert from 'node:assert/strict';
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { TestRouter } from '../../../support/TestRouter.jsx';
import { linePath } from '@/data/ecosystem/architecture.js';
import { OPEN_TRADE_DESK } from '@/features/trade-desk/open.js';
import { localizePath } from '@/i18n/routes.js';
import { BusinessLineView } from '@/views/ecosystem/BusinessLineView.jsx';
import { CommerceCargoView } from '@/views/ecosystem/CommerceCargoView.jsx';
import { EcosystemView } from '@/views/ecosystem/EcosystemView.jsx';
import { LogisticsView } from '@/views/logistics/LogisticsView.jsx';
import { SupplyChainView } from '@/views/supply-chain/SupplyChainView.jsx';
import { StrategicProjectsView } from '@/views/about/StrategicProjectsView.jsx';
import { TradeSolutionsView } from '@/views/trade-solutions/TradeSolutionsView.jsx';
import { ecosystemMeta, lineMeta, strategicProjectsMeta, supplyChainMeta, tradeSolutionsMeta } from '@/views/meta.js';

// The business architecture's pages: the overview, the Agricultural Trade line, who does what on the two other lines'
// pages (/trade-solutions, /logistics), the cargo program, the integrated supply chain and the strategic projects.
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
/** What the band's Trade Desk buttons open, in order. */
async function deskOpens(selector) {
  const opened = [];
  const onOpen = e => opened.push(e.detail);
  window.addEventListener(OPEN_TRADE_DESK, onOpen);
  for (const button of $$(`${selector} button`)) await act(() => button.click());
  window.removeEventListener(OPEN_TRADE_DESK, onOpen);
  return opened;
}
const BAND = 'section[aria-labelledby="cta-title"]';

test('/ecosystem: three lines, the supply chain that connects them, the program, the corridor matrix, one action per need', async () => {
  for (const [lang, names] of [['en', ['Agricultural Trade', 'Sourcing & International Trade', 'Logistics Services']], ['vi', ['Thương mại nông sản', 'Tìm nguồn & Thương mại quốc tế', 'Dịch vụ logistics']]]) {
    await render(lang, '/ecosystem', h(EcosystemView, { lang }));
    assert.equal($$('h1').length, 1, lang);
    assert.deepEqual($$('#business-lines h3').map(e => e.textContent), names);
    for (const id of ['agri-trade', 'sourcing-trade', 'logistics', 'commerce-cargo', 'supply-chain']) assert.ok(hrefs().includes(localizePath(linePath(id), lang)), `${lang} ${id}`);
    assert.ok(hrefs().includes(localizePath('/about/strategic-projects', lang)), lang);
    assert.ok(hrefs().includes(localizePath('/corridors/us-vietnam', lang)), lang);
    // The supply chain: five steps, each by who performs it.
    assert.equal($$('#supply-chain ol li').length, 5);
    // The program is in development.
    assert.ok(container.querySelector('#program [data-status="proposed"]'), lang);
    // Corridors × lines: 3 × 3 cells, 7 of them a line working on the corridor; the proposed corridor marked.
    assert.equal($$('#corridors tbody td').length, 9);
    assert.equal($$('#corridors tbody td svg.lucide-check').length, 7);
    assert.deepEqual($$('#corridors tbody th').map(th => Boolean(th.querySelector('[data-status="proposed"]'))), [true, false, false]);
    assert.equal($$('svg.lucide-shopping-cart, svg.lucide-shopping-bag').length, 0);
  }
  // One action per need: the catalogue, a sourcing request (the desk's sourcing mode), a logistics inquiry.
  assert.deepEqual(await deskOpens(BAND), [{ source: 'ecosystem_agri' }, { source: 'ecosystem_sourcing', mode: 'sourcing' }]);
  assert.equal(container.querySelector(`${BAND} a`).getAttribute('href'), '/vi/contact?service=logistics');
});

test('Agricultural Trade: by who performs it, U.S. sourcing in development, the catalogue on the Trade Desk', async () => {
  await render('en', '/ecosystem/agri-trade', h(BusinessLineView, { lang: 'en', id: 'agri-trade' }));
  assert.equal(container.querySelector('h1').textContent, 'Agricultural Trade');
  assert.deepEqual(await deskOpens(BAND), [{ source: 'line_agri-trade' }]);

  await render('vi', '/ecosystem/agri-trade', h(BusinessLineView, { lang: 'vi', id: 'agri-trade' }));
  assert.equal(container.querySelector('h1').textContent, 'Thương mại nông sản');
  assert.ok(container.querySelector('[data-delivery="partner"]').textContent.includes('Cùng đối tác độc lập'));
  // No ecosystem step on this line: no legal-entity note, no service modes. U.S. sourcing is in development, and the page
  // says, in its lead and its item, that no U.S. request is taken through the website.
  assert.equal(container.querySelector('[data-legal-note], #service-modes'), null);
  const us = container.querySelector('[data-delivery="hmv"] [data-status="proposed"]');
  assert.equal(us.textContent, 'Đang phát triển');
  assert.match(us.parentElement.textContent, /^Nguồn nông sản Hoa Kỳ cho Việt Nam.*Nhóm hàng đang nghiên cứu:.*HMV chưa tiếp nhận yêu cầu nguồn hàng Hoa Kỳ qua website này/s);
  assert.match(container.querySelector('h1 + p').textContent, /HMV chưa tiếp nhận yêu cầu nguồn hàng Hoa Kỳ qua website này/);
  const band = container.querySelector(BAND);
  assert.equal(band.querySelector('button').textContent, 'Gửi yêu cầu nguồn nông sản Việt Nam & Campuchia');
  assert.match(band.querySelector('p').textContent, /nguồn nông sản Hoa Kỳ cho nhà sản xuất tại Việt Nam đang trong giai đoạn phát triển/);
});

test('Logistics Services (/logistics): who does what, the four service modes, the cargo program; a logistics inquiry', async () => {
  await render('en', '/logistics', h(LogisticsView, { lang: 'en' }));
  const group = key => container.querySelector(`#who-does-what [data-delivery="${key}"]`);
  assert.deepEqual($$('#who-does-what [data-delivery]').map(e => e.dataset.delivery), ['hmv', 'ecosystem', 'partner']);
  assert.match(group('hmv').querySelector('h3').textContent, /^By HMV$/);
  assert.match(group('ecosystem').querySelector('h3').textContent, /^Through the HMV ecosystem$/);
  assert.match(group('partner').querySelector('h3').textContent, /^With independent partners$/);
  assert.match(group('ecosystem').textContent, /Vietnam–Cambodia consolidation.*HMV arranges road-based LTL consolidation/s);
  assert.doesNotMatch(group('ecosystem').textContent, /CFS/);
  assert.match(group('partner').textContent, /Sea & air freight.*Destination agents/s);
  assert.doesNotMatch(group('hmv').textContent, /consolidation|Warehousing/);
  assert.match(container.querySelector('[data-legal-note]').textContent, /more than one legal entity.*contracting party, the invoicing party and the operating service provider/s);
  assert.deepEqual($$('#service-modes dt').map(e => e.textContent), ['CFS–CFS', 'Port-to-port', 'Warehouse-to-warehouse', 'Door-to-door']);
  // The program card: in development, and its intake is not the logistics inquiry.
  assert.ok(hrefs().includes('/logistics/commerce-cargo'));
  assert.match(container.querySelector('[data-intake-note]').textContent, /^Not taken through the logistics inquiry/);
  assert.ok(hrefs().includes('/contact?service=logistics'));
  assert.doesNotMatch(container.textContent, /same owner|chủ sở hữu|trade house|operated within the HMV ecosystem/i);
});

test('Sourcing & International Trade (/trade-solutions): who does what, and a sourcing request on the Trade Desk', async () => {
  await render('en', '/trade-solutions', h(TradeSolutionsView, { lang: 'en' }));
  assert.deepEqual($$('#who-does-what [data-delivery]').map(e => e.dataset.delivery), ['hmv', 'ecosystem', 'partner']);
  assert.match(container.querySelector('#who-does-what [data-delivery="hmv"]').textContent, /Sourcing on request.*in HMV’s catalogue or outside it/s);
  assert.match(container.querySelector('#who-does-what [data-delivery="partner"]').textContent, /Suppliers & inspection/);
  assert.match(container.querySelector('#who-does-what').textContent, /Nothing is confirmed until HMV makes one/);
  // Every button that invites a sourcing request opens the desk's sourcing mode, never the catalogue-only path.
  const opened = await deskOpens('main, section');
  assert.ok(opened.length >= 2);
  for (const detail of opened.filter(d => /sourcing/.test(d.source))) assert.equal(detail.mode, 'sourcing', detail.source);
  assert.deepEqual(opened.find(d => d.source === 'trade_solutions_hero'), { source: 'trade_solutions_hero', mode: 'sourcing' });
});

test('the cargo program: for fulfillment companies, in development, partner-level data, its own form with no free text', async () => {
  await render('vi', '/logistics/commerce-cargo', h(CommerceCargoView, { lang: 'vi' }));
  assert.match(container.querySelector('h1').textContent, /doanh nghiệp fulfillment/);
  assert.equal(container.querySelector('section[aria-labelledby="page-title"] [data-status="proposed"]').textContent, 'Đang phát triển');
  assert.match(container.querySelector('#scope').textContent, /chưa đi vào khai thác thương mại/);
  assert.match(container.querySelector('#audience').textContent, /HMV không nhận seller trực tiếp/);
  assert.match(container.querySelector('#assessment').textContent, /không lưu danh sách seller/);
  // The program's own assessment request: aggregated volumes as numbers, choices as selects, the partner's own contact; no
  // text area and no other inquiry form reached from the page.
  const form = container.querySelector('#request form');
  assert.deepEqual([...form.querySelectorAll('[name]')].map(e => e.name),
    ['skus', 'monthlyKg', 'monthlyCbm', 'frequency', 'origin', 'destination', 'company', 'name', 'email', 'phone', 'website']);
  assert.deepEqual([...form.querySelectorAll('select')].map(s => s.name), ['frequency', 'origin', 'destination']);
  assert.equal(form.querySelectorAll('textarea').length, 0);
  // CBM alone is optional among the volumes.
  assert.deepEqual(['skus', 'monthlyKg', 'monthlyCbm', 'frequency'].map(f => form.querySelector(`label[for$="-${f}"]`).textContent.includes('(không bắt buộc)')), [false, false, true, false]);
  assert.equal(container.querySelectorAll('form').length, 1);
  assert.match(container.querySelector('#request').textContent, /không nhận tên hay thông tin liên hệ của seller/);
  assert.ok(!hrefs().some(href => href.includes('/contact') || href.endsWith('/logistics')), 'no other inquiry form is reached from the program page');
});

test('the integrated supply chain: a capability across the lines, each step by who performs it, no claim beyond the evidence', async () => {
  for (const [lang, unsupported] of [
    ['en', /guarantee|100%|24\/7|24–35|days|Autonomous|full control|certified|Net Zero|wind|turbine|years|fleet|warehouses? of HMV|end-to-end/i],
    ['vi', /đảm bảo|bảo chứng|tuyệt đối|100%|24\/7|24–35|ngày|chứng nhận|Net Zero|điện gió|tuabin|năm kinh nghiệm|đội xe|khép kín|toàn diện/i],
  ]) {
    await render(lang, '/supply-chain', h(SupplyChainView, { lang }));
    assert.equal($$('h1').length, 1, lang);
    assert.deepEqual($$('#steps li').map(li => li.dataset.delivery), ['hmv', 'hmv', 'hmv', 'ecosystem', 'hmv'], lang);
    assert.ok(container.querySelector('[data-legal-note]'), lang);
    // It leads to the three lines' pages, never presents itself as a line or a service.
    for (const id of ['agri-trade', 'sourcing-trade', 'logistics']) assert.ok(hrefs().includes(localizePath(linePath(id), lang)), `${lang} ${id}`);
    assert.doesNotMatch(container.querySelector('#steps').textContent, unsupported, lang);
    assert.doesNotMatch(container.querySelector('section[aria-labelledby="page-title"]').textContent, unsupported, lang);
  }
  assert.deepEqual(await deskOpens(BAND), [{ source: 'supply_chain_agri' }, { source: 'supply_chain_sourcing', mode: 'sourcing' }]);
});

test('strategic projects: exploratory, within the company profile’s scope, no service, no intake', async () => {
  await render('en', '/about/strategic-projects', h(StrategicProjectsView, { lang: 'en' }));
  assert.equal(container.querySelector('[data-status="proposed"]').textContent, 'Exploratory');
  assert.match(container.textContent, /advice on project opportunities and connections between investors and project developers/i);
  assert.match(container.textContent, /not one of HMV Global’s business lines/);
  assert.doesNotMatch(container.textContent, /Net Zero|turbine (supply|components)|towers, blades|nacelles|we coordinate/i);
  assert.equal(container.querySelectorAll('form, button').length, 0);
  assert.deepEqual(hrefs().filter(href => href !== null), ['/ecosystem']);
});

test('titles and descriptions: each page its own, descriptions within 160 characters', () => {
  for (const lang of ['en', 'vi']) {
    const metas = [ecosystemMeta(lang), lineMeta(lang, 'agri-trade'), lineMeta(lang, 'commerce-cargo'), supplyChainMeta(lang), tradeSolutionsMeta(lang), strategicProjectsMeta(lang)];
    assert.equal(new Set(metas.map(m => m.title)).size, metas.length);
    for (const { title, description } of metas) {
      assert.ok(title && description.length <= 160, `${lang} ${title}: ${description.length}`);
    }
  }
});
