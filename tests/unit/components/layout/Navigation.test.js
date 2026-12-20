// @vitest-environment jsdom
import { afterEach, beforeEach, test } from 'vitest';
import assert from 'node:assert/strict';
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { TestRouter } from '../../../support/TestRouter.jsx';
import { localizePath } from '@/i18n/routes.js';
import { copy, products } from '@/data/hmv.js';
import { OPEN_TRADE_DESK } from '@/features/trade-desk/open.js';
import { Navigation } from '@/components/layout/Navigation.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
// Radix measures the language menu with ResizeObserver, which jsdom lacks.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

let root, container;
beforeEach(() => {
  container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
});
afterEach(async () => {
  await act(() => root.unmount());
  container.remove();
});

const render = (lang, path = '/') =>
  act(() => root.render(h(TestRouter, { key: path, path: localizePath(path, lang) }, h(Navigation, { lang }))));
const $ = selector => container.querySelector(selector);
const button = label => container.querySelector(`button[aria-label="${label}"]`);
const click = el => act(() => el.click());
const panel = () => $('.dropdown-panel');
const linksOf = el => [...el.querySelectorAll(':scope > a')].map(a => [a.textContent, a.getAttribute('href'), a.classList.contains('dropdown-sub')]);
const openMenu = label => click(button(`${label} submenu`));

test('the section of the current page is marked active, and only it', async () => {
  for (const [path, active] of [
    ['/ecosystem', '/ecosystem'], ['/ecosystem/supply-chain/commerce-cargo', '/ecosystem'], ['/logistics', '/ecosystem'], ['/supply-chain', '/ecosystem'],
    ['/products/bananas', '/trade-solutions'], ['/trade-solutions', '/trade-solutions'], ['/corridors/us-vietnam', '/corridors'],
    ['/blog/x', '/insights'], ['/activities', '/about'], ['/', '/'],
  ]) {
    await render('en', path);
    const marked = [...container.querySelectorAll('.nav-center a.nav-active')].map(a => a.getAttribute('href'));
    assert.deepEqual(marked, [active], path);
  }
  // Regulations left the header (its page is in the footer and on HMV Trade Services): nothing is marked.
  await render('en', '/regulations');
  assert.equal(container.querySelectorAll('.nav-center a.nav-active').length, 0);
});

test('the header follows the brand architecture: Home, Ecosystem, Products, Markets, Insights, About, then the Trade Desk', async () => {
  await render('en');
  const top = [...container.querySelectorAll('.nav-center > a, .nav-center .nav-group > a')].map(a => [a.textContent, a.getAttribute('href')]);
  assert.deepEqual(top, [['Home', '/'], ['Ecosystem', '/ecosystem'], ['Products', '/trade-solutions'], ['Markets', '/corridors'], ['HMV Insights', '/insights'], ['About HMV', '/about']]);
  assert.equal($('.nav-center a[href="/regulations"]'), null);
  assert.equal(panel(), null);

  // Three business lines; Commerce Cargo is a program under HMV Supply Chain, right below it.
  await openMenu('Ecosystem');
  assert.deepEqual(linksOf(panel()), [
    ['HMV Agri Trade', '/ecosystem/agri-trade', false],
    ['HMV Trade Services', '/ecosystem/trade-services', false],
    ['HMV Supply Chain', '/ecosystem/supply-chain', false],
    ['Commerce Cargo', '/ecosystem/supply-chain/commerce-cargo', true],
  ]);
  // One menu at a time.
  await openMenu('Products');
  assert.equal(container.querySelectorAll('.dropdown-panel').length, 1);
  assert.deepEqual(linksOf(panel()).map(([label, href]) => [label, href]), [...products.map(p => [p.en, `/products/${p.id}`]), ['All products', '/trade-solutions']]);
  await openMenu('Markets');
  assert.deepEqual(linksOf(panel()).map(([label, href]) => [label, href]), [
    ['U.S. → Vietnam', '/corridors/us-vietnam'],
    ['Vietnam & Cambodia → Global', '/corridors/vietnam-cambodia-global'],
    ['Vietnam ↔ Cambodia', '/corridors/vietnam-cambodia'],
  ]);
  await openMenu(copy.en.about);
  assert.deepEqual(linksOf(panel()).map(([label, href]) => [label, href]), [[copy.en.storyLabel, '/about'], [copy.en.activities, '/activities']]);

  // Strategic Ventures is in no menu, and no menu is a cart.
  for (const label of ['Ecosystem', 'Products', 'Markets']) {
    await openMenu(label);
    assert.doesNotMatch(container.textContent, /wind|strategic|venture|cart/i, label);
  }

  // Escape closes the menu; a link closes it too.
  await act(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })));
  assert.equal(panel(), null);
  await openMenu('Ecosystem');
  await click(panel().querySelector('a[href="/ecosystem/supply-chain"]'));
  assert.equal(panel(), null);
});

test('Vietnamese: the entries, the menus and their links in Vietnamese, at the Vietnamese URLs', async () => {
  await render('vi');
  const top = [...container.querySelectorAll('.nav-center > a, .nav-center .nav-group > a')].map(a => a.textContent);
  assert.deepEqual(top, ['Trang chủ', 'Hệ sinh thái HMV', 'Sản phẩm', 'Thị trường', 'Góc nhìn HMV', 'Về HMV']);
  await openMenu('Hệ sinh thái HMV');
  assert.deepEqual(linksOf(panel()).map(([, href]) => href), ['/vi/ecosystem/agri-trade', '/vi/ecosystem/trade-services', '/vi/ecosystem/supply-chain', '/vi/ecosystem/supply-chain/commerce-cargo']);
  await openMenu('Thị trường');
  assert.deepEqual(linksOf(panel()).map(([label]) => label), ['Hoa Kỳ → Việt Nam', 'Việt Nam & Campuchia → Toàn cầu', 'Việt Nam ↔ Campuchia']);
  await openMenu('Sản phẩm');
  assert.deepEqual(linksOf(panel()).at(-1).slice(0, 2), ['Tất cả sản phẩm', '/vi/trade-solutions']);
});

test('the phone drawer opens and closes; the Trade Desk button closes it and opens the desk', async () => {
  await render('en');
  const toggle = $('button.mobile-toggle');
  assert.equal(toggle.getAttribute('aria-label'), copy.en.menu);
  await click(toggle);
  assert.ok($('.nav-links-wrap').classList.contains('nav-open'));
  assert.equal(toggle.getAttribute('aria-label'), 'Close navigation');
  const opened = [];
  const onOpen = e => opened.push(e.detail);
  window.addEventListener(OPEN_TRADE_DESK, onOpen);
  await click($('button.nav-support-btn'));
  window.removeEventListener(OPEN_TRADE_DESK, onOpen);
  assert.deepEqual(opened, [{ source: 'nav' }]);
  assert.ok(!$('.nav-links-wrap').classList.contains('nav-open'));
});
