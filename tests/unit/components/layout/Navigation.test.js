// @vitest-environment jsdom
import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { TestRouter } from '../../../support/TestRouter.jsx';
import { localizePath } from '@/i18n/routes.js';
import { productCategories } from '@/data/productCategories.js';
import { Navigation } from '@/components/layout/Navigation.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
// Radix measures the language menu with ResizeObserver, which jsdom lacks.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
// The wide header row (min-width: 1240px), where the menu follows the mouse and closes when the focus leaves it.
let wide;
globalThis.matchMedia = () => ({ matches: wide });

let root, container;
beforeEach(() => {
  wide = true;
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
const click = el => act(() => el.click());
const services = () => $('#services-menu');
const agri = () => $('#brand-menu');
const toggle = () => $('button.nav-toggle');
const escape = () => act(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); });
// A mouse or a finger as the browser reports it. The click of a tap says "mouse", as Safari's does: the menu must not believe it.
const send = (el, type, pointerType, more) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerType, ...more }));
const enter = (el, pointerType) => act(() => { send(el, 'pointerover', pointerType); });
const leave = (el, pointerType) => act(() => { send(el, 'pointerout', pointerType); });
const press = (el, pointerType) => act(() => { send(el, 'pointerdown', pointerType); send(el, 'pointerup', pointerType); send(el, 'click', 'mouse', { detail: 1 }); });
const tap = async el => { await enter(el, 'touch'); await press(el, 'touch'); await leave(el, 'touch'); };
const drawerOpen = () => $('.nav-links-wrap').classList.contains('nav-open');

const BRANDS = [
  ['HMV AgriTrade', '/ecosystem/agri-trade'],
  ['HMV Border Trade', '/logistics'],
  ['HMV Sourcing', '/trade-solutions'],
  ['HMV Commerce Network', '/ecosystem/commerce-network'],
];

test('the entries follow the approved architecture, in both languages; no Products and no Our Brands entry', async () => {
  for (const [lang, labels, menu, cta] of [
    ['en', ['Home', 'Our Ecosystems', 'About Us', 'Insights', 'Contact'], 'Our Services', 'Partner with us'],
    ['vi', ['Trang chủ', 'Hệ sinh thái', 'Về HMV', 'Góc nhìn', 'Liên hệ'], 'Dịch vụ', 'Hợp tác với HMV'],
  ]) {
    await render(lang);
    const entries = [...container.querySelectorAll('.nav-center > a')];
    assert.deepEqual(entries.map(a => a.textContent), labels, lang);
    assert.deepEqual(entries.map(a => a.getAttribute('href')), ['/', '/ecosystem', '/about', '/insights', '/contact'].map(path => localizePath(path, lang)), lang);
    // "Our Services" comes right after "Our Ecosystems" and is a button: it opens the brands, it is no page of its own.
    assert.equal(toggle().textContent, menu, lang);
    assert.equal(entries[1].nextElementSibling, toggle().parentElement, lang);
    assert.deepEqual([$('.nav-cta').textContent, $('.nav-cta').getAttribute('href')], [cta, localizePath('/contact', lang)], lang);
    assert.equal($('.wordmark').getAttribute('href'), localizePath('/', lang), lang);
    assert.ok($('.wordmark img'), 'the official logo');
  }
});

test('Our Services lists exactly the four brands, each with its name (beside the logo, without that of the parent) and what it does; AgriTrade opens its own pages, the others are links', async () => {
  for (const lang of ['en', 'vi']) {
    await render(lang);
    const items = [...services().querySelector('ul').children];
    assert.deepEqual(items.map(li => li.querySelector('.nav-item-name').firstChild.textContent), BRANDS.map(([name]) => name.replace('HMV ', '')), lang);
    for (const li of items) {
      assert.ok(li.querySelector('.nav-item-text').textContent.length > 20, 'its short description');
      assert.ok(li.dataset.brand && li.querySelector('.nav-brand [aria-hidden] svg'), 'its icon, in its tone');
    }
    assert.deepEqual(items.slice(1).map(li => li.querySelector('a').getAttribute('href')), BRANDS.slice(1).map(([, path]) => localizePath(path, lang)), lang);
    // What is in development says so in the menu already.
    assert.deepEqual(items.map(li => li.querySelector('[data-status]')?.textContent), [undefined, undefined, undefined, lang === 'vi' ? 'Đang phát triển' : 'In development']);
    // The brand's page, its catalogue and the groups by the catalogue's own names.
    const pages = [...agri().querySelectorAll('a')].map(a => [a.textContent, a.getAttribute('href')]);
    assert.deepEqual(pages.map(([, href]) => href), ['/ecosystem/agri-trade', '/ecosystem/agri-trade/products', ...productCategories(lang).map(({ id }) => `/products/${id}`)].map(path => localizePath(path, lang)), lang);
    assert.deepEqual(pages.slice(2).map(([name]) => name), productCategories(lang).map(({ name }) => name), lang);
  }
});

test('the imports are named only where their page may be shown', async () => {
  for (const [imports, titles] of [[undefined, ['Export from Vietnam']], [['us'], ['Export from Vietnam', 'Import into Vietnam']]]) {
    await act(() => root.render(h(TestRouter, { key: String(imports), path: '/' }, h(Navigation, { lang: 'en', imports }))));
    assert.deepEqual([...agri().querySelectorAll('.nav-group-title')].map(p => p.textContent), titles);
    assert.equal(agri().querySelectorAll('a[href="/ecosystem/agri-trade/imports/us"]').length, imports ? 1 : 0);
  }
});

test('AgriTrade opens its pages on a press and closes them on another; Escape closes them first; they are closed when the menu opens again; the page being read is marked', async () => {
  for (wide of [true, false]) {
    await render('en', '/ecosystem/agri-trade/products');
    const button = $('.nav-brand-toggle');
    await click(toggle());
    assert.equal(agri().hidden, true);
    await click(button);
    assert.deepEqual([agri().hidden, button.getAttribute('aria-expanded'), button.getAttribute('aria-controls')], [false, 'true', agri().id]);
    assert.deepEqual([...agri().querySelectorAll('[aria-current=page]')].map(a => a.textContent), ['Product catalogue']);
    await click(button);
    assert.equal(agri().hidden, true);
    await click(button);
    await escape();
    assert.deepEqual([agri().hidden, services().hidden], [true, false]);
    assert.ok(document.activeElement === button);
    await click(button);
    await click(toggle());
    await click(toggle());
    assert.deepEqual([services().hidden, agri().hidden], [false, true]);
    await click(button);
    await click(agri().querySelector('a[href="/products/fresh-fruit"]'));
    assert.deepEqual([services().hidden, agri().hidden], [true, true], 'choosing a page closes both');
  }
});

test('the menu is closed at first with its links in the HTML; the button, Escape, a brand and leaving it with the keyboard close it', async () => {
  await render('en');
  assert.equal(toggle().getAttribute('aria-controls'), services().id);
  assert.deepEqual([services().hidden, toggle().getAttribute('aria-expanded')], [true, 'false']);
  await click(toggle());
  assert.deepEqual([services().hidden, toggle().getAttribute('aria-expanded')], [false, 'true']);
  await click(toggle());
  assert.equal(services().hidden, true);

  await click(toggle());
  await escape();
  assert.equal(services().hidden, true);
  assert.ok(document.activeElement === toggle(), 'the focus is back on the button');

  await click(toggle());
  await click(services().querySelector('a[href="/logistics"]'));
  assert.equal(services().hidden, true);

  await click(toggle());
  await act(() => toggle().focus());
  await act(() => services().querySelector('a').focus());
  assert.equal(services().hidden, false, 'the focus moved into the menu');
  await act(() => $('.nav-cta').focus());
  assert.equal(services().hidden, true);
});

test('the mouse opens the brands on its way in, its click keeps them open, and they close some time after it has left', async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  try {
    await render('en');
    await enter(toggle(), 'mouse');
    assert.equal(services().hidden, false);
    await press(toggle(), 'mouse');
    await press(services(), 'mouse');
    assert.equal(services().hidden, false, 'a click on the button or in the list');
    await leave(toggle(), 'mouse');
    await act(() => vi.advanceTimersByTime(100));
    assert.equal(services().hidden, false, 'time to come back');
    await enter(services(), 'mouse');
    await act(() => vi.advanceTimersByTime(1000));
    assert.equal(services().hidden, false, 'it came back');
    await leave(services(), 'mouse');
    await act(() => vi.advanceTimersByTime(1000));
    assert.equal(services().hidden, true);
  } finally {
    vi.useRealTimers();
  }
});

test('a wide tablet: a tap opens the brands, a second one closes them, one inside keeps them, one anywhere else closes them', async () => {
  await render('en');
  await tap(toggle());
  assert.equal(services().hidden, false);
  await tap(services());
  assert.equal(services().hidden, false, 'a tap inside');
  await tap(toggle());
  assert.equal(services().hidden, true, 'a second tap on the button');
  // The page below and the rest of the header are outside; a press there does not take the focus back to the button.
  for (const outside of [document.body, $('.nav-inner'), $('.hmv-lang-trigger')]) {
    await tap(toggle());
    assert.equal(services().hidden, false);
    await tap(outside);
    assert.equal(services().hidden, true, outside.className || 'the page');
    assert.ok(document.activeElement !== toggle());
  }
  // The mouse too, when a key has opened them.
  await click(toggle());
  await press(document.body, 'mouse');
  assert.equal(services().hidden, true);
  // A mouse came by before the finger: the tap still closes.
  await enter(toggle(), 'mouse');
  await tap(toggle());
  assert.equal(services().hidden, true);
});

test('the section of the current page is marked, and only it', async () => {
  for (const [path, active] of [
    ['/', 'Home'],
    ['/ecosystem', 'Our Ecosystems'], ['/corridors', 'Our Ecosystems'], ['/corridors/us-vietnam', 'Our Ecosystems'], ['/supply-chain', 'Our Ecosystems'], ['/packaging-logistics', 'Our Ecosystems'],
    // The brands' pages and what is under them: the catalogue of HMV AgriTrade, the consolidation service of HMV Border Trade.
    ['/ecosystem/agri-trade', 'Our Services'], ['/ecosystem/agri-trade/products', 'Our Services'], ['/products/fresh-fruit', 'Our Services'], ['/products/bananas', 'Our Services'],
    ['/logistics', 'Our Services'], ['/logistics/vietnam-cambodia-consolidation', 'Our Services'], ['/trade-solutions', 'Our Services'], ['/ecosystem/commerce-network', 'Our Services'],
    ['/about', 'About Us'], ['/about/strategic-projects', 'About Us'], ['/activities', 'About Us'],
    ['/insights', 'Insights'], ['/blog/x', 'Insights'], ['/contact', 'Contact'],
    // In the footer only.
    ['/regulations', undefined], ['/privacy', undefined],
  ]) {
    for (const lang of ['en', 'vi']) {
      await render(lang, path);
      const marked = [...container.querySelectorAll('.nav-center .nav-active')];
      if (lang === 'en') assert.deepEqual(marked.map(el => el.textContent), active ? [active] : [], path);
      else assert.equal(marked.length, active ? 1 : 0, `vi ${path}`);
    }
  }
});

test('the drawer of tablets and phones opens and closes; there the brands open on a tap and stay until it is closed', async () => {
  wide = false;
  await render('en');
  const drawer = $('button.mobile-toggle');
  assert.deepEqual([drawer.getAttribute('aria-label'), drawer.getAttribute('aria-expanded')], ['Open navigation', 'false']);
  await click(drawer);
  assert.ok($('.nav-links-wrap').classList.contains('nav-open'));
  assert.deepEqual([drawer.getAttribute('aria-label'), drawer.getAttribute('aria-expanded')], ['Close navigation', 'true']);
  await click(toggle());
  await act(() => toggle().focus());
  await act(() => $('.nav-cta').focus());
  assert.equal(services().hidden, false);
  // Choosing a page closes both.
  await click(services().querySelector('a'));
  assert.equal(services().hidden, true);
  assert.ok(!drawerOpen());
});

test('the drawer: a press outside closes it with the brands, one inside does not; Escape closes the brands, then the drawer', async () => {
  wide = false;
  await render('en');
  const drawer = $('button.mobile-toggle');
  await tap(drawer);
  await tap(toggle());
  await tap($('.nav-center'));
  assert.deepEqual([drawerOpen(), services().hidden], [true, false], 'a press on the drawer itself');
  await tap(document.body);
  assert.deepEqual([drawerOpen(), services().hidden], [false, true]);
  await tap(drawer);
  await tap(drawer);
  assert.equal(drawerOpen(), false, 'its button closes it, and does not open it again');

  await tap(drawer);
  await tap(toggle());
  await escape();
  assert.deepEqual([drawerOpen(), services().hidden], [true, true]);
  assert.ok(document.activeElement === toggle(), 'the focus is on Our Services');
  await escape();
  assert.equal(drawerOpen(), false);
  assert.ok(document.activeElement === drawer, 'the focus is on the button of the drawer');
});

test('the language menu, drawn outside the drawer, belongs to it: a press there keeps the drawer, and Escape closes only that menu', async () => {
  wide = false;
  await render('en');
  await tap($('button.mobile-toggle'));
  const options = () => document.querySelector('.hmv-lang-menu-content');
  await act(() => { send($('.hmv-lang-trigger'), 'pointerdown', 'mouse', { button: 0 }); });
  assert.ok(options() && !container.contains(options()));
  await act(() => { send(options().querySelector('a'), 'pointerdown', 'touch'); });
  assert.ok(drawerOpen(), 'still there for the click that follows');
  await act(() => { options().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); });
  assert.equal(options(), null);
  assert.ok(drawerOpen());
});
