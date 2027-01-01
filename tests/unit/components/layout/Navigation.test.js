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
// The wide header row (min-width: 1240px), where the menu is a Dropdown Menu that follows the mouse; below it, the drawer's lists.
let wide;
globalThis.matchMedia = () => ({ matches: wide, addEventListener() {}, removeEventListener() {} });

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
// The full row's lists, drawn outside the header; the drawer's, in its HTML at all times.
const [menu, pages] = [0, 1].map(level => () => document.querySelectorAll('[role=menu]')[level]);
const services = () => $('#services-menu');
const agri = () => $('#agri-trade-menu');
const texts = els => [...els].map(el => el.textContent);
const hrefs = els => [...els].map(a => a.getAttribute('href'));
const toggle = () => $('button.nav-toggle');
const key = name => act(() => { document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true })); });
const escape = () => key('Escape');
/** Radix hands the focus back in a task of its own, after a list has closed. */
const settled = () => act(() => new Promise(done => { setTimeout(done, 0); }));
// A mouse or a finger as the browser reports it. The click of a tap says "mouse", as Safari's does: the menu must not believe it.
const send = (el, type, pointerType, more) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerType, ...more }));
const enter = (el, pointerType) => act(() => { send(el, 'pointerover', pointerType); });
const leave = (el, pointerType) => act(() => { send(el, 'pointerout', pointerType); });
const press = (el, pointerType) => act(() => { send(el, 'pointerdown', pointerType, { button: 0 }); send(el, 'pointerup', pointerType); send(el, 'click', 'mouse', { detail: 1 }); });
const tap = async el => { await enter(el, 'touch'); await press(el, 'touch'); await leave(el, 'touch'); };
const drawerOpen = () => $('.nav-links-wrap').classList.contains('nav-open');

const BRANDS = [
  ['HMV Global AgriTrade', '/ecosystem/agri-trade'],
  ['HMV Global Logistics', '/logistics'],
  ['HMV Global Sourcing', '/trade-solutions'],
  ['HMV Global Commerce Network', '/ecosystem/commerce-network'],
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

test('Our Services lists exactly the four brands, each with its icon, in its tone, and its name (beside the logo, without that of the parent); AgriTrade opens its own pages, the others are links', async () => {
  for (const lang of ['en', 'vi']) {
    const names = BRANDS.map(([name]) => name.replace('HMV Global ', ''));
    names[3] += lang === 'vi' ? 'Đang phát triển' : 'In development'; // what is in development says so in the menu already
    const links = BRANDS.slice(1).map(([, path]) => localizePath(path, lang));
    // The brand's page, its catalogue and the groups by the catalogue's own names.
    const paths = ['/ecosystem/agri-trade', '/ecosystem/agri-trade/products', ...productCategories(lang).map(({ id }) => `/products/${id}`)].map(path => localizePath(path, lang));
    const groups = productCategories(lang).map(({ name }) => name);
    const icons = ['lucide-leaf', 'lucide-ship', 'lucide-package-search', 'lucide-boxes'];

    for (wide of [true, false]) {
      await render(lang);
      await click(toggle());
      if (wide) await press(toggle(), 'touch');
      const list = wide ? menu() : services();
      const entries = wide ? [...list.children] : [...list.querySelector('ul').children].map(li => li.querySelector('.nav-item'));
      assert.deepEqual(texts(entries), names, lang);
      assert.deepEqual(entries.map(el => el.getAttribute('href')), [null, ...links], lang);
      for (const [i, el] of entries.entries()) assert.ok(el.querySelector(`svg.${icons[i]}[data-brand]`), icons[i]);
      await click(entries[0]);
      const own = [...(wide ? pages() : agri()).querySelectorAll('a')];
      assert.deepEqual(hrefs(own), paths, lang);
      assert.deepEqual(texts(own).slice(2), groups, lang);
    }
  }
});

test('the imports are named only where their page may be shown, in the full row and in the drawer', async () => {
  for (wide of [true, false]) {
    for (const [imports, titles] of [[undefined, ['Export from Vietnam']], [['us'], ['Export from Vietnam', 'Import into Vietnam']]]) {
      await act(() => root.render(h(TestRouter, { key: `${wide} ${imports}`, path: '/' }, h(Navigation, { lang: 'en', imports }))));
      if (wide) {
        await press(toggle(), 'touch');
        await click(menu().children[0]);
      }
      const list = wide ? pages() : agri();
      assert.deepEqual(texts(list.querySelectorAll('.nav-group-title')), titles);
      assert.equal(list.querySelectorAll('a[href="/ecosystem/agri-trade/imports/us"]').length, imports ? 1 : 0);
    }
  }
});

test('HMV Global Logistics is a link until the page of personal parcels may be shown; then it opens its own list, one brand at a time', async () => {
  for (wide of [true, false]) {
    for (const lang of ['en', 'vi']) {
      await act(() => root.render(h(TestRouter, { key: `${wide} ${lang}`, path: localizePath('/international-parcels', lang) }, h(Navigation, { lang, parcels: true }))));
      if (wide) await press(toggle(), 'touch');
      else await click(toggle());
      const entries = () => (wide ? [...menu().children] : [...services().querySelectorAll('.nav-brand-toggle')]);
      const [agriTrade, logistics] = entries();
      const list = () => (wide ? pages() : $('#border-trade-menu'));
      await click(agriTrade);
      await click(logistics);
      assert.equal(logistics.getAttribute('aria-expanded'), 'true');
      assert.equal(agriTrade.getAttribute('aria-expanded'), 'false', 'one list at a time');
      assert.deepEqual(hrefs(list().querySelectorAll('a')), [localizePath('/logistics', lang), `${localizePath('/international-parcels', lang)}?from=menu`], lang);
      // The page being read is marked by its address alone, whichever link led to it.
      assert.deepEqual(texts(list().querySelectorAll('[aria-current=page]')), [lang === 'vi' ? 'Gửi hàng quốc tế' : 'International parcels']);
      assert.ok(toggle().classList.contains('nav-active'));
    }
  }
});

test('the full row: Escape closes the pages of AgriTrade, then the brands, and gives the focus back; the page being read is marked; choosing one closes both', async () => {
  await render('en', '/ecosystem/agri-trade/products');
  await act(() => toggle().focus());
  await key('Enter');
  assert.deepEqual([toggle().getAttribute('aria-expanded'), toggle().getAttribute('aria-controls')], ['true', menu().id]);
  const agriTrade = menu().children[0];
  await key('ArrowRight');
  assert.deepEqual([agriTrade.getAttribute('aria-expanded'), agriTrade.getAttribute('aria-controls')], ['true', pages().id]);
  assert.deepEqual(texts(pages().querySelectorAll('[aria-current=page]')), ['Product catalogue']);
  await escape();
  await settled();
  assert.equal(pages(), undefined);
  assert.ok(menu() && document.activeElement === agriTrade);
  await escape();
  await settled();
  assert.equal(menu(), undefined);
  assert.ok(document.activeElement === toggle(), 'the focus is back on the button');

  await key('Enter');
  assert.equal(pages(), undefined, 'closed when the menu opens again');
  await click(menu().children[0]);
  await click(pages().querySelector('a[href="/products/fresh-fruit"]'));
  assert.equal(menu(), undefined);
});

test('the mouse opens the brands on its way in, its click keeps them open, the next one closes them; without a click they close some time after it has left, and what had the focus gets it back', async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  const wait = ms => act(() => vi.advanceTimersByTime(ms));
  try {
    await render('en');
    await enter(toggle(), 'mouse');
    await wait(100);
    await leave(toggle(), 'mouse');
    await wait(1000);
    assert.equal(menu(), undefined, 'it only crossed the header');

    await act(() => $('.nav-cta').focus());
    await enter(toggle(), 'mouse');
    await wait(200);
    assert.ok(menu());
    await leave(toggle(), 'mouse');
    await wait(100);
    assert.ok(menu(), 'time to reach the list');
    await enter(menu(), 'mouse');
    await wait(1000);
    assert.ok(menu(), 'it is over the list, drawn outside the header');
    await leave(menu(), 'mouse');
    await wait(1000);
    assert.equal(menu(), undefined);
    await wait(1); // Radix hands the focus back in a task of its own
    assert.ok(document.activeElement === $('.nav-cta'));

    await enter(toggle(), 'mouse');
    await wait(200);
    await press(toggle(), 'mouse');
    await leave(toggle(), 'mouse');
    await wait(1000);
    assert.ok(menu(), 'a click asked for it');
    await press(toggle(), 'mouse');
    await wait(1000);
    assert.equal(menu(), undefined);
  } finally {
    vi.useRealTimers();
  }
});

test('a wide tablet: a tap opens the brands, a second one closes them, one inside keeps them, one anywhere else closes them', async () => {
  await render('en');
  await tap(toggle());
  assert.ok(menu());
  await tap(menu());
  assert.ok(menu(), 'a tap inside');
  await tap(toggle());
  assert.equal(menu(), undefined, 'a second tap on the button');
  // The page below and the rest of the header are outside. Safari's tap on plain text ends without a click: the press alone closes.
  for (const outside of [document.body, $('.nav-inner'), $('.nav-cta')]) {
    await tap(toggle());
    assert.ok(menu());
    await act(() => { send(outside, 'pointerdown', 'touch'); });
    assert.equal(menu(), undefined, outside.className || 'the page');
  }
});

test('the section of the current page is marked, and only it', async () => {
  for (const [path, active] of [
    ['/', 'Home'],
    ['/ecosystem', 'Our Ecosystems'], ['/corridors', 'Our Ecosystems'], ['/corridors/us-vietnam', 'Our Ecosystems'], ['/supply-chain', 'Our Ecosystems'], ['/packaging-logistics', 'Our Ecosystems'],
    // The brands' pages and what is under them: the catalogue of HMV Global AgriTrade, the consolidation service of HMV Global Logistics.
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

test('the drawer: its links are in the HTML at all times; AgriTrade opens its pages on a press and closes them on another, Escape closes them first, and they are closed when the menu opens again', async () => {
  wide = false;
  await render('en', '/ecosystem/agri-trade/products');
  const button = $('.nav-brand-toggle');
  assert.deepEqual([services().hidden, agri().hidden, services().querySelectorAll('a').length], [true, true, 8]);
  await click($('button.mobile-toggle'));
  await click(toggle());
  assert.deepEqual([toggle().getAttribute('aria-expanded'), toggle().getAttribute('aria-controls'), agri().hidden], ['true', services().id, true]);
  await click(button);
  assert.deepEqual([agri().hidden, button.getAttribute('aria-expanded'), button.getAttribute('aria-controls')], [false, 'true', agri().id]);
  assert.deepEqual(texts(agri().querySelectorAll('[aria-current=page]')), ['Product catalogue']);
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
  assert.deepEqual([drawerOpen(), services().hidden, agri().hidden], [false, true, true], 'choosing a page closes all');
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
