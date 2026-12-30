// @vitest-environment jsdom
import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { existsSync } from 'node:fs';
import { TestRouter } from '../../support/TestRouter.jsx';
import { importPhotos } from '@/data/agriImportPhotos.js';
import { MARKET_IDS, importCopy, importPath } from '@/data/agriImports.js';
import { brandName } from '@/data/ecosystem/architecture.js';
import { PAGES, localizePath } from '@/i18n/routes.js';
import { AgriImportView } from '@/views/agri-imports/AgriImportView.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
Element.prototype.scrollIntoView ??= () => {};
Element.prototype.scrollTo ??= () => {};
globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };

const ALL = Object.keys(importPhotos);
const PATH = importPath('us');
const SEND = `Gửi tới ${brandName('agri-trade')}`;
const view = (lang, over) => h(TestRouter, { path: localizePath(PATH, lang) }, h(AgriImportView, { lang, id: 'us', menu: null, trial: false, intake: false, photos: ALL, ...over }));
const html = (lang, over) => renderToStaticMarkup(view(lang, over));
const NOT_SENT = { en: 'Nothing you enter is sent to HMV', vi: 'không được gửi tới HMV' };

let root, container;
async function mount(lang, over) {
  container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
  await act(() => root.render(view(lang, over)));
}
const panel = () => document.querySelector('[data-import-dialog]');
const button = (text, within = document) => [...within.querySelectorAll('button')].find(b => b.textContent.trim() === text || b.value === text);
const click = element => act(async () => element.click());
const type = (id, value) => act(() => {
  const field = document.getElementById(id);
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), 'value').set.call(field, value);
  field.dispatchEvent(new Event('input', { bubbles: true }));
});
const settle = check => vi.waitFor(async () => {
  await act(async () => {});
  return check();
});
const events = () => (window.dataLayer ?? []).map(({ event }) => event);

beforeEach(() => {
  window.dataLayer = [];
  window.history.replaceState(null, '', localizePath(PATH, 'vi'));
});
afterEach(async () => {
  if (root) await act(() => root.unmount());
  container?.remove();
  root = undefined;
  vi.unstubAllGlobals();
});

test('what the page says and offers follows what HMV takes: its specifications only, a simulation, or requests', () => {
  for (const lang of ['en', 'vi']) {
    const { market, desk, preview, previewSends } = importCopy(lang, 'us');
    const closed = html(lang);
    assert.ok(closed.includes(market.action.closed.supplier) && closed.includes(market.lead) && closed.includes(desk.closed) && closed.includes(market.open.text));
    // Nothing invites to send, and nothing says what HMV does with a request it cannot be sent.
    for (const words of [market.action.open.buyer, market.action.open.supplier, market.notice.open.text, market.taking.text, ...market.partners.sides.map(({ next }) => next), preview, previewSends]) assert.ok(!closed.includes(words), `${lang}: ${words}`);
    const open = html(lang, { intake: true });
    assert.ok(open.includes(market.action.open.supplier) && open.includes(market.notice.open.text) && open.includes(market.taking.text) && open.includes(market.partners.sides[1].next));
    assert.ok(!open.includes(desk.closed) && !open.includes(market.open.text));
    assert.ok(html(lang, { trial: true }).includes(NOT_SENT[lang]));
    // A review copy whose intake is on does send: it never says the contrary.
    const both = html(lang, { trial: true, intake: true });
    assert.ok(both.includes(previewSends) && !both.includes(NOT_SENT[lang]));
  }
});

test('every photograph stands alone: one that is missing hides itself and its credit, never the others', () => {
  const shown = photos => ALL.filter(id => html('en', { photos }).includes(importPhotos[id].src));
  assert.deepEqual(shown(ALL), ALL);
  for (const missing of ALL) {
    const held = ALL.filter(id => id !== missing);
    assert.deepEqual(shown(held), held, missing);
    assert.ok(!html('en', { photos: held }).includes(importPhotos[missing].source), missing);
  }
  const bare = html('en', { photos: [] });
  assert.ok(!bare.includes('<img') && !bare.includes('id="fields"') && !bare.includes('Photo credits') && bare.includes('data-product="corn"'));
});

test('a market is published only with its main photographs: a clean checkout without them fails here', () => {
  for (const id of MARKET_IDS) {
    if (!PAGES.includes(importPath(id))) continue;
    const { market, items } = importCopy('en', id);
    for (const photo of [market.hero, ...items.map(item => item.photo)]) assert.ok(existsSync(`public${importPhotos[photo].src}`), photo);
  }
});

test('the address for a U.S. supplier opens the offer: the role is set and shown, the product and the status are not, the campaign stays', async () => {
  window.history.replaceState(null, '', `${PATH}?utm_source=email#supplier`);
  await mount('en', { intake: true });
  const c = importCopy('en', 'us');
  assert.equal(panel().querySelector('h2').textContent, c.desk.choose.open.supplier);
  assert.equal(button('supplier', panel()).getAttribute('aria-checked'), 'true');
  assert.deepEqual([window.location.search, window.location.hash], ['?utm_source=email', '']);
  // Not the right one: changed on the spot.
  await click(button('buyer', panel()));
  assert.equal(panel().querySelector('h2').textContent, c.desk.choose.open.buyer);
  await click(button('supplier', panel()));
  await click([...panel().querySelectorAll('ul button')].find(b => b.textContent.includes('U.S. soybeans')));
  assert.equal(button('supplier', panel()).getAttribute('aria-checked'), 'true');
  assert.equal(panel().querySelector('#import-status-legend + [role=radiogroup] [aria-checked=true]'), null);
  // Any other address opens nothing.
  await act(() => root.unmount());
  await mount('en', { intake: true });
  assert.equal(panel(), null);
});

test('search for Non-GMO: what the status asks for comes before the products, and none of them is said to have it', async () => {
  await mount('vi');
  const search = document.querySelector('#products input[type=search]');
  search.id = 'search';
  await type('search', 'ngô');
  assert.equal(document.querySelector('[data-status-note]'), null);
  await type('search', 'đậu nành không biến đổi gen');
  const note = document.querySelector('[data-status-note]');
  assert.equal(note.querySelector('a').getAttribute('href'), '#gmo');
  assert.match(note.textContent, /chưa được xếp là Non-GMO hay GMO/);
  assert.ok(note.compareDocumentPosition(document.querySelector('[data-product="soy"]')) & Node.DOCUMENT_POSITION_FOLLOWING);
  assert.equal(document.querySelector('[data-product="corn"]'), null);
  await type('search', 'hạt điều Non-GMO');
  assert.equal(document.querySelector('[data-status-note]'), null);
});

/** From the page to the filled form of a buyer. */
async function fill(c) {
  await click([...document.querySelectorAll('[data-product="soy"] button')].at(-1));
  // Nothing is chosen for them; what is missing is asked for in its order.
  assert.equal(panel().querySelector('[aria-checked=true]'), null);
  await click(button(c.desk.prepare.open, panel()));
  assert.equal(document.activeElement.id, 'import-use');
  await click(button('SOY_FOOD', panel()));
  await click(button('buyer', panel()));
  await click(button('NON', panel()));
  await click(button(c.desk.prepare.buyer, panel()));
  await settle(() => assert.ok(document.getElementById('import-company')));
  await type('import-company', 'Nhà máy Test');
  await type('import-email', 'test@example.com');
}

test('a buyer sends: the first mistake takes the focus, HMV’s answer replaces the form with its reference and the next step', async () => {
  const c = importCopy('vi', 'us');
  const answer = vi.fn(async () => Response.json({ reference: 'HMV-TEST-1' }, { status: 201 }));
  vi.stubGlobal('fetch', answer);
  await mount('vi', { intake: true });
  await fill(c);
  await click(button(SEND, panel()));
  assert.equal(document.activeElement.id, 'import-consent');
  assert.equal(answer.mock.calls.length, 0);
  await click(document.getElementById('import-consent'));
  await click(button(SEND, panel()));
  await settle(() => assert.ok(panel().querySelector('[data-sent]')));
  assert.match(panel().textContent, /HMV-TEST-1/);
  assert.ok(panel().textContent.includes(c.market.partners.sides[0].next));
  assert.equal(panel().querySelector('h2').textContent, c.desk.sent);
  // Nothing is left to send twice, and it counts as one lead.
  assert.equal(panel().querySelector('form'), null);
  assert.equal(button('Quay lại', panel()), undefined);
  assert.equal(answer.mock.calls.length, 1);
  assert.equal(events().filter(name => name === 'generate_lead').length, 1);
});

test('the intake closed while the form was open: the visitor is told that nothing was recorded, and keeps what they typed', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ error: 'unavailable' }, { status: 503 })));
  await mount('vi', { intake: true });
  await fill(importCopy('vi', 'us'));
  await click(document.getElementById('import-consent'));
  await click(button(SEND, panel()));
  await settle(() => assert.ok(panel().querySelector('[data-intake="unavailable"]')));
  assert.equal(document.getElementById('import-company').value, 'Nhà máy Test');
  assert.ok(!events().includes('generate_lead'));
});

test('a record of HMV’s own test is said to be one, and is no lead', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ reference: 'HMV-TEST-2', test: true }, { status: 201 })));
  await mount('vi', { intake: true });
  await fill(importCopy('vi', 'us'));
  await click(document.getElementById('import-consent'));
  await click(button(SEND, panel()));
  await settle(() => assert.ok(panel().querySelector('[data-sent]')));
  assert.match(panel().textContent, /Bản ghi thử/);
  assert.ok(!events().includes('generate_lead'));
});
