// @vitest-environment jsdom
import { afterEach, beforeEach, test } from 'vitest';
import assert from 'node:assert/strict';
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { TestRouter } from '../../../support/TestRouter.jsx';
import { CORRIDOR_IDS, brandPath, corridorPath } from '@/data/ecosystem/architecture.js';
import { FREIGHT_MARKETS } from '@/data/logistics/freight';
import { ecosystem } from '@/data/ecosystem/ecosystem.js';
import { OPEN_TRADE_DESK } from '@/features/trade-desk/open.js';
import { localizePath } from '@/i18n/routes.js';
import { StrategicProjectsView } from '@/views/about/StrategicProjectsView.jsx';
import { EcosystemView } from '@/views/ecosystem/EcosystemView.jsx';
import { SupplyChainView } from '@/views/supply-chain/SupplyChainView.jsx';

// The parent brand's pages around the four brands: Our Ecosystems, the capability they share and the strategic projects.
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const BRAND_IDS = ['agri-trade', 'border-trade', 'sourcing', 'commerce-network'];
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

const render = (lang, path, view) => act(() => root.render(h(TestRouter, { path: localizePath(path, lang) }, view)));
const $$ = selector => [...container.querySelectorAll(selector)];
const hrefs = selector => $$(`${selector} a`).map(a => a.getAttribute('href'));
/** What the closing band's Trade Desk buttons open, in order. */
async function deskOpens() {
  const opened = [];
  const onOpen = e => opened.push(e.detail);
  window.addEventListener(OPEN_TRADE_DESK, onOpen);
  for (const button of $$('[data-final-cta] button')) await act(() => button.click());
  window.removeEventListener(OPEN_TRADE_DESK, onOpen);
  return opened;
}

test('Our Ecosystems: who HMV Global is, how the brands act together, its role, the shared capability, the network', async () => {
  for (const lang of LANGS) {
    await render(lang, '/ecosystem', h(EcosystemView, { lang }));
    const { brands, ecosystemPage, supplyChain } = ecosystem(lang);
    assert.deepEqual($$('h1').map(e => e.textContent), [ecosystemPage.title]);
    assert.deepEqual($$('section[id]').map(s => s.id), ['who', 'together', 'role', 'capability', 'network'], lang);
    // The figure: the official logo in the middle, the four brands around it, each to its page.
    const figure = container.querySelector('figure');
    assert.match(figure.querySelector('img').getAttribute('src'), /logohmv\.webp$/);
    assert.deepEqual([...figure.querySelectorAll('li a')].map(a => a.getAttribute('href')), BRAND_IDS.map(id => localizePath(brandPath(id), lang)));
    assert.deepEqual([...figure.querySelectorAll('li')].map(li => Boolean(li.querySelector('[data-status="proposed"]'))), [false, false, false, true]);
    // Three typical requests, given as examples; the one that needs the network in development says so.
    assert.equal($$('#together > div > ul > li').length, 3);
    assert.deepEqual($$('#together > div > ul > li').map(li => Boolean(li.querySelector('[data-status="proposed"]'))), [false, false, true]);
    // The shared capability in five steps, then its own page; the corridors; the strategic projects kept apart.
    assert.deepEqual($$('#capability li h3').map(e => e.textContent), supplyChain.steps.map(step => step.title));
    assert.deepEqual(hrefs('#capability'), [localizePath('/supply-chain', lang)]);
    assert.deepEqual(hrefs('#network'), [...CORRIDOR_IDS.map(corridorPath), '/about/strategic-projects'].map(path => localizePath(path, lang)));
    assert.match(container.querySelector('[data-legal-note]').textContent, lang === 'en' ? /more than one legal entity/ : /nhiều pháp nhân/);
    // Not a copy of the brand pages: none of their services, problems or reasons is repeated here.
    for (const brand of brands) {
      for (const { text } of [...brand.problems.items, ...brand.why.items, ...brand.audience.items]) assert.ok(!container.textContent.includes(text), `${lang} ${brand.id}: ${text}`);
    }
  }
  // One action per need, in the brands' order: the catalogue, the route assessment, a sourcing request, the partnership.
  assert.deepEqual(await deskOpens(), [{ source: 'ecosystem_agri' }, { source: 'ecosystem_sourcing', mode: 'sourcing' }]);
  assert.deepEqual(hrefs('[data-final-cta]'), ['/vi/logistics/vietnam-cambodia-consolidation#route-assessment', '/vi/ecosystem/commerce-network#request']);
});

test('the shared capability: each step by who performs it and for which brand, the scope, the four service modes, no claim beyond the evidence', async () => {
  for (const [lang, unsupported] of [
    ['en', /guarantee|100%|24\/7|24–35|days|Autonomous|full control|certified|Net Zero|wind|turbine|years|fleet|warehouses? of HMV|end-to-end/i],
    ['vi', /đảm bảo|bảo chứng|tuyệt đối|100%|24\/7|24–35|\bngày\b|chứng nhận|Net Zero|điện gió|tuabin|năm kinh nghiệm|đội xe|khép kín|toàn diện/i],
  ]) {
    await render(lang, '/supply-chain', h(SupplyChainView, { lang }));
    assert.equal($$('h1').length, 1, lang);
    assert.deepEqual($$('section[id]').map(s => s.id), ['freight', 'steps', 'scope', 'service-modes', 'packaging', 'guides'], lang);
    // A quotation by market (the U.S. first) or by handover point: each link opens the form with that choice, each photograph says what it shows.
    const quote = chosen => `${localizePath('/contact', lang)}?service=logistics&${chosen}&from=supply_chain`;
    assert.deepEqual(hrefs('#freight'), [...[...FREIGHT_MARKETS, 'other'].map(id => quote(`market=${id}`)), ...['sea', 'air', 'transit'].map(id => quote(`need=${id}`))], lang);
    assert.ok($$('#freight figure').every(figure => figure.querySelector('img') && figure.querySelector('figcaption').textContent), lang);
    assert.deepEqual($$('#steps ol > li').map(li => li.dataset.delivery), ['hmv', 'hmv', 'hmv', 'ecosystem', 'hmv'], lang);
    assert.deepEqual([...new Set(hrefs('#steps'))].sort(), BRAND_IDS.map(id => localizePath(brandPath(id), lang)).sort(), lang);
    assert.deepEqual($$('#scope [data-delivery]').map(e => e.dataset.delivery), ['hmv', 'ecosystem', 'partner'], lang);
    assert.ok(container.querySelector('[data-legal-note]'), lang);
    assert.equal($$('#service-modes dt').length, 4 + 3, lang);
    assert.doesNotMatch(container.textContent, unsupported, lang);
    // The packing evidence, the three logistics guides at their own language's slug, the general logistics inquiry.
    assert.deepEqual(hrefs('#packaging'), [localizePath('/packaging-logistics', lang)]);
    assert.equal(hrefs('#guides').filter(href => href.startsWith(lang === 'vi' ? '/vi/tin-tuc/' : '/blog/')).length, 3, lang);
    for (const at of ['section[aria-labelledby="page-title"]', '[data-final-cta]']) assert.ok(hrefs(at).includes(`${localizePath('/contact', lang)}?service=logistics&from=supply_chain`), `${lang} ${at}`);
  }
  await render('en', '/supply-chain', h(SupplyChainView, { lang: 'en' }));
  assert.deepEqual($$('#service-modes dt').slice(0, 4).map(e => e.textContent), ['CFS–CFS', 'Port-to-port', 'Warehouse-to-warehouse', 'Door-to-door']);
});

test('the shared capability links only the guides the content mode publishes', async () => {
  await render('en', '/supply-chain', h(SupplyChainView, { lang: 'en', published: new Set(['fob-vs-cif-buyer-guide']) }));
  assert.deepEqual(hrefs('#guides'), ['/blog/fob-vs-cif-buyer-guide']);
});

test('strategic projects: exploratory, within the company profile’s scope, no service of any brand, no intake', async () => {
  await render('en', '/about/strategic-projects', h(StrategicProjectsView, { lang: 'en' }));
  assert.equal(container.querySelector('[data-status="proposed"]').textContent, 'Exploratory');
  assert.match(container.textContent, /advice on project opportunities and connections between investors and project developers/i);
  assert.match(container.textContent, /It is not a service of any HMV brand/);
  assert.doesNotMatch(container.textContent, /Net Zero|turbine (supply|components)|towers, blades|nacelles|we coordinate/i);
  assert.equal(container.querySelectorAll('form, button').length, 0);
  assert.deepEqual(hrefs('section'), ['/', '/about', '/ecosystem']);
});
