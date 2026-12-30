// @vitest-environment jsdom
import { afterEach, beforeEach, test } from 'vitest';
import assert from 'node:assert/strict';
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { TestRouter } from '../../../support/TestRouter';
import { insightsPillars } from '@/data/articles/insights';
import { brandPath, corridorPath } from '@/data/ecosystem/architecture';
import { ecosystem } from '@/data/ecosystem/ecosystem';
import { claimsIn } from '@/data/unsupportedClaims.js';
import { listBundledArticles } from '@/features/articles/bundled';
import { localizePath } from '@/i18n/routes';
import { HomeView } from '@/views/home/HomeView.jsx';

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
const render = lang =>
  act(() => root.render(h(TestRouter, { path: localizePath('/', lang) }, h(HomeView, { lang, articles: listBundledArticles(lang, { pageSize: 12 }) }))));
const $$ = selector => [...container.querySelectorAll(selector)];
const hrefs = selector => $$(`${selector} a`).map(a => a.getAttribute('href'));

test('the parent brand first, then the ecosystem, the four brands, how trade runs, the network, the insights and the partnership', async () => {
  for (const [lang, h1] of [['en', 'HMV Global An international B2B trade ecosystem'], ['vi', 'HMV Global Hệ sinh thái thương\u00a0mại B2B quốc\u00a0tế']]) {
    await render(lang);
    assert.deepEqual($$('h1').map(e => e.textContent), [h1]);
    assert.deepEqual($$('section').map(s => s.id || s.getAttribute('aria-labelledby')), ['page-title', 'ecosystem', 'services', 'process', 'network', 'insights', 'initiate-trade'], lang);
    // Every section is named by its own h2, and no level is skipped.
    for (const section of $$('section[aria-labelledby]')) assert.ok(document.getElementById(section.getAttribute('aria-labelledby')), section.id);
    let last = 1;
    for (const heading of $$('h1, h2, h3, h4')) {
      const level = Number(heading.tagName[1]);
      assert.ok(level <= last + 1, `${lang}: ${heading.textContent}`);
      last = level;
    }
  }
});

test('our services: exactly the four brands, each card to its landing page, only HMV Global Commerce Network in development', async () => {
  for (const lang of ['en', 'vi']) {
    await render(lang);
    const { brands, labels } = ecosystem(lang);
    const cards = $$('#services li');
    assert.deepEqual(cards.map(li => [li.querySelector('h3').textContent, li.querySelector('a').getAttribute('href')]),
      brands.map(b => [b.name, localizePath(brandPath(b.id), lang)]), lang);
    assert.deepEqual(cards.map(li => li.querySelector('[data-status="proposed"]')?.textContent), [undefined, undefined, undefined, labels.proposed], lang);
    for (const [i, li] of cards.entries()) assert.ok(li.textContent.includes(brands[i].positioning) && li.querySelector('img').alt, lang);
  }
});

test('a visitor with a shipment finds the freight quotation on the first screen and from the four brands, which stay four', async () => {
  for (const lang of ['en', 'vi']) {
    await render(lang);
    assert.deepEqual(hrefs('#services').slice(4), [`${localizePath('/logistics', lang)}#freight`], lang);
  }
});

test('the parent brand sells no product and carries no form: no catalogue link, Trade Desk or inquiry field', async () => {
  for (const lang of ['en', 'vi']) {
    await render(lang);
    assert.equal($$('form, input, select, textarea, button').length, 0, lang);
    assert.ok(!hrefs('section').some(href => /\/products|\/san-pham/.test(href)), lang);
    // The hero leads to the brands on this page, to the company and to a freight quotation; the closing band to Contact and the partnership model.
    assert.deepEqual(hrefs('section[aria-labelledby="page-title"]'), ['#services', localizePath('/about', lang), `${localizePath('/contact', lang)}?service=logistics&from=home`]);
    assert.deepEqual(hrefs('[data-final-cta]'), [localizePath('/contact', lang), `${localizePath('/ecosystem', lang)}#network`]);
  }
});

test('how HMV connects trade: five steps from the source to the delivery, then the shared capability', async () => {
  await render('en');
  assert.deepEqual($$('#process ol h3').map(e => e.textContent), ['Source', 'Suppliers', 'Production', 'Trade', 'Delivery']);
  assert.deepEqual(hrefs('#process'), ['/supply-chain']);
  await render('vi');
  assert.equal($$('#process ol li').length, 5);
  assert.deepEqual(hrefs('#process'), ['/vi/supply-chain']);
});

test('the network is the three trade corridors; the U.S. one in development; no target market, figure or transit time', async () => {
  for (const lang of ['en', 'vi']) {
    await render(lang);
    const { corridors } = ecosystem(lang);
    assert.deepEqual(hrefs('#network ul'), corridors.map(c => localizePath(corridorPath(c.id), lang)), lang);
    assert.deepEqual($$('#network ul li').map(li => Boolean(li.querySelector('[data-status="proposed"]'))), [true, false, false], lang);
    // The page-scoped procurement pages keep their own language's URL.
    assert.deepEqual($$('#network a[hreflang]').map(a => [a.getAttribute('href'), a.lang]), [['/zh-cn/cassava-chips', 'zh-CN'], ['/ko/tapioca-chips', 'ko']]);
    // The figures of the design mock (50+ countries, 100+ partners, 24/7) are not backed by evidence: no digit but B2B's.
    for (const id of ['ecosystem', 'services', 'process', 'network']) assert.doesNotMatch(container.querySelector(`#${id}`).textContent.replaceAll('B2B', ''), /\d/, `${lang} #${id}`);
    assert.doesNotMatch(container.querySelector('#network').textContent, /Europe|châu Âu|Japan|Nhật|Korea\b|Hàn Quốc|Germany|Đức/, lang);
    const own = $$('section').filter(s => s.id !== 'insights').map(s => s.textContent).join(' ');
    assert.deepEqual(claimsIn(own), [], lang);
  }
});

test('insights: three articles, one of each pillar, labelled by it; then all of them and the activities', async () => {
  for (const lang of ['en', 'vi']) {
    await render(lang);
    assert.deepEqual(new Set($$('#insights .insight-meta span').map(e => e.textContent)), new Set(Object.values(insightsPillars).map(p => p.label[lang])), lang);
    assert.equal($$('#insights .insight-card').length, 3, lang);
    assert.deepEqual(hrefs('#insights').slice(-2), [localizePath('/insights', lang), localizePath('/activities', lang)], lang);
  }
});

test('the hero photograph is the first thing loaded; every other picture waits', async () => {
  await render('en');
  const [hero, ...rest] = $$('img');
  assert.deepEqual([hero.getAttribute('loading'), hero.getAttribute('fetchpriority')], ['eager', 'high']);
  for (const img of rest) assert.equal(img.getAttribute('loading'), 'lazy', img.src);
});
