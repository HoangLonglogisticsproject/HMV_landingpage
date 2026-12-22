// @vitest-environment jsdom
import { afterEach, beforeEach, test } from 'vitest';
import assert from 'node:assert/strict';
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { TestRouter } from '../../../support/TestRouter';
import { tradeSolutions } from '@/data/tradeSolutions';
import { TradeSolutionsView } from '@/views/trade-solutions/TradeSolutionsView.jsx';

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
const render = lang => act(() => root.render(h(TestRouter, { path: lang === 'vi' ? '/vi/trade-solutions' : '/trade-solutions' }, h(TradeSolutionsView, { lang }))));
const links = () => [...container.querySelectorAll('a')].map(a => [a.getAttribute('href'), a.textContent.trim()]);

test('one h1, the approved headline; the calls to action: a sourcing request on the Trade Desk, the catalogue, the logistics lane', async () => {
  for (const [lang, prefix] of [['en', ''], ['vi', '/vi']]) {
    await render(lang);
    const h1s = container.querySelectorAll('h1');
    assert.equal(h1s.length, 1, lang);
    assert.equal(h1s[0].textContent, tradeSolutions.hero.title[lang].join(' '), lang);
    const hrefsOf = label => links().filter(([, text]) => text === label).map(([href]) => href);
    // A sourcing request is a Trade Desk button (hero and closing), never a link to the catalogue's Contact lane; the
    // logistics inquiry is the closing's link; no form or Trade Desk band.
    const buttons = [...container.querySelectorAll('button')].map(b => b.textContent.trim());
    assert.equal(buttons.filter(text => text === tradeSolutions.hero.primary[lang]).length, 2, lang);
    assert.deepEqual(hrefsOf(tradeSolutions.hero.primary[lang]), [], lang);
    assert.deepEqual(links().filter(([href]) => href?.includes('/contact')).map(([href]) => href), [`${prefix}/contact?service=logistics`], lang);
    assert.equal(container.querySelectorAll('form, .contact-section').length, 0, lang);
    // The in-page link reaches the steps.
    assert.equal(hrefsOf(tradeSolutions.hero.secondary[lang])[0], '#how-we-organise', lang);
    assert.ok(container.querySelector('section#how-we-organise'), lang);
  }
});

test('the five capabilities, then the seven steps with HMV / Buyer / Expected output, step 4 emphasized as the core capability', async () => {
  await render('en');
  assert.deepEqual([...container.querySelectorAll('#capabilities h3')].map(e => e.textContent), tradeSolutions.capabilities.items.map(c => c.name.en));
  const steps = [...container.querySelectorAll('#how-we-organise ol > li')];
  assert.equal(steps.length, 7);
  for (const step of steps) assert.deepEqual([...step.querySelectorAll('dt')].map(e => e.textContent), ['HMV', 'Buyer', 'Expected output']);
  const core = steps.filter(li => li.textContent.includes('Core capability'));
  assert.deepEqual(core, [steps[3]]);
  assert.ok(steps[3].className.includes('bg-navy'));
  assert.match(steps[3].textContent, /Proposed commercial terms for mutual agreement\./);
  assert.match(steps[4].textContent, /A commercial proposal and draft agreement for review\./);
});

test('direct negotiation in Chinese, with the existing Chinese procurement page and no unreviewed Chinese text', async () => {
  for (const lang of ['en', 'vi']) {
    await render(lang);
    const heading = container.querySelector('#chinese-negotiation-title');
    assert.equal(heading.textContent, tradeSolutions.chinese.title[lang], lang);
    const link = heading.parentElement.querySelector('a');
    // A page-scoped locale: never localized into /vi.
    assert.deepEqual([link.getAttribute('href'), link.getAttribute('hreflang')], ['/zh-cn/cassava-chips', 'zh-CN'], lang);
    assert.doesNotMatch(container.textContent, /[㐀-鿿]/, lang);
  }
});

test('localized destinations: buyer groups, the evidence links and the quality anchor', async () => {
  await render('vi');
  const hrefs = links().map(([href]) => href);
  for (const href of ['/vi/san-pham/san-lat-kho', '/vi/san-pham/chanh-day', '/vi/san-pham/chanh-day/khach-san-nha-hang', '/vi/logistics', '/vi/about', '/vi/san-pham/san-lat-kho#quality', '/vi/tin-tuc/thi-truong-san-lat-trung-quoc-2026', '/vi/activities']) {
    assert.ok(hrefs.includes(href), href);
  }
  // The portfolio below keeps every product.
  assert.ok(container.querySelector('#products .product-grid'));
});

test('the hero photograph is HMV\'s own documentary photograph, with its caption, loaded first', async () => {
  await render('en');
  const img = container.querySelector('section img');
  assert.match(img.getAttribute('src'), /material-discussion/);
  assert.equal(img.getAttribute('alt'), tradeSolutions.hero.photoAlt.en);
  assert.equal(img.getAttribute('loading'), 'eager');
  assert.equal(container.querySelector('section figcaption').textContent, 'On-site discussion · Photo supplied by HMV');
});
