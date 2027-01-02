// Test helper: the page of parcels both ways as a customer walks it, in jsdom, with the server's own handlers behind it. Every test file that
// imports it starts each test on a page, a tab and a server that know nothing of the one before.
import { afterEach, beforeEach, vi } from 'vitest';
import assert from 'node:assert/strict';
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { resolve } from '@/data/localized.js';
import { HANDOVER_SAMPLE } from '@/data/logistics/handover';
import { amendResponse, quoteResponse, registrationResponse, viewResponse } from '@/next/parcels/service';
import { situationOf } from '@/next/parcels/situation';
import { TestRouter } from './TestRouter.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
Element.prototype.scrollIntoView = () => {};

export const AT = '2027-01-10T09:00';
export const PAGE = { vi: '/vi/gui-hang-quoc-te', en: '/international-parcels' };
const HANDLERS = { GET: viewResponse, POST: registrationResponse, PATCH: amendResponse };
export const kept = () => [...(globalThis.hmvTrialParcels ?? new Map()).values()].map(({ record }) => record);

let container, root;
/** What the page asked of the server (`calls`), and what may answer before it does, or throw as a lost connection does (`failing(call)`). */
export const site = { calls: [], failing: null };
/** The server: the handlers themselves. */
async function server(url, { method = 'GET', headers, body } = {}) {
  const call = { url, method, body: body && JSON.parse(body) };
  site.calls.push(call);
  const handler = url.startsWith('/api/parcel-quote') ? quoteResponse : HANDLERS[method];
  return await site.failing?.(call) ?? handler(new Request(`https://example.test${url}`, { method, headers, body }));
}

beforeEach(() => {
  Object.assign(site, { calls: [], failing: null });
  vi.stubGlobal('fetch', vi.fn(server));
  window.dataLayer = [];
});
afterEach(async () => {
  await leave();
  sessionStorage.clear();
  localStorage.clear();
  globalThis.hmvTrialParcels?.clear();
  delete window.dataLayer;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.resetModules();
});
async function leave() {
  if (root) await act(() => root.unmount());
  container?.remove();
  root = null;
}

/**
 * Opens the page as a browser does: its address first, then a journey that knows nothing of the one before but what the tab kept. `around`: the
 * page with whatever else is on it, given the journey; what it imports is of the same page load.
 */
export async function open(query = '', { lang = 'vi', hash = '', around = journey => journey, ...over } = {}) {
  await leave();
  vi.resetModules();
  const address = `${PAGE[lang]}?at=${AT}${query && '&'}${query}`;
  history.replaceState(null, '', `${address}${hash}`);
  const { ParcelJourney } = await import('@/features/parcels/ParcelJourney');
  const { now, states } = await situationOf(Object.fromEntries(new URLSearchParams(address.split('?')[1])));
  const handover = { ...resolve(HANDOVER_SAMPLE, lang), now };
  container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
  const page = await around(h(ParcelJourney, { key: 'journey', lang, states, priced: ['out-US'], trial: true, intake: true, handover, crumbs: null, ...over }));
  await act(() => root.render(h(TestRouter, { path: address }, page)));
}
export const $ = selector => container.querySelector(selector);
export const all = selector => [...container.querySelectorAll(selector)];
export const text = (selector = '#root') => (selector === '#root' ? container : $(selector))?.textContent ?? '';
export const step = () => text('#step-title');
/** Waits, as a visitor does, until the page shows it. */
export const until = (isThere, what = String(isThere)) => act(() => vi.waitFor(() => assert.ok(isThere(), what), { timeout: 4000, interval: 10 }));
export const write = (id, value) => act(() => {
  const element = $(`#${id}`);
  assert.ok(element, `#${id}`);
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(element), 'value').set.call(element, value);
  element.dispatchEvent(new Event(element.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
});
export const writeAll = async values => { for (const [id, value] of Object.entries(values)) await write(id, value); };
/** A press, and what it sets off up to the first wait for anything else. */
export const press = element => act(async () => { element.click(); await new Promise(done => setTimeout(done)); });
export const button = name => all('button').find(({ textContent }) => textContent.trim() === name);
export const radio = name => all('label').find(({ textContent }) => textContent.trim().startsWith(name)).querySelector('input, [role=radio]');
export const key = (id, name) => act(() => { $(`#${id}`).dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true })); });
/** A place, as it is searched for: where several answer, none is taken until it has been moved to. */
export async function pick(id, query) {
  await write(id, query);
  if (!$(`#${id}`).getAttribute('aria-activedescendant')) await key(id, 'ArrowDown');
  await key(id, 'Enter');
}
export const events = name => window.dataLayer.filter(({ event }) => event === name);

/** Áo dài as a gift, 2 kg in a box of 30 × 20 × 20 cm, from Ho Chi Minh City to California. */
export async function describe({ vn = 'ho chi minh', zip = '92683', purpose = 'Quà tặng', kg = '2', l = '30', w = '20', h: height = '20', kind = 'clothes', name = 'Áo dài lụa' } = {}) {
  await pick('parcel-vn', vn);
  if (zip) await write('parcel-zip', zip);
  await writeAll({ 'parcel-i0-kind': kind, 'parcel-i0-name': name, 'parcel-kg': kg, 'parcel-l': l, 'parcel-w': w, 'parcel-h': height });
  await press(radio(purpose));
}
export const toServices = async (name = 'Xem gói vận chuyển') => {
  await press(button(name));
  await until(() => $('[data-package], [data-stopped], #why-title'));
};
export const PRIORITY = '[data-package=priority] [role=radio]';
export async function toOrder(pkg = PRIORITY) {
  await open('to=us');
  await describe();
  await toServices();
  await press($(pkg));
  await press(button('Tiếp tục'));
  assert.equal(step(), 'Xác nhận đơn gửi');
}
export const PEOPLE = { 'order-name': 'Nguoi Thu Mot', 'order-phone': '+84 900000001', 'order-recipientName': 'Nguoi Thu Hai', 'order-recipientPhone': '+1 5550100001', 'order-street': '1 Example St', 'order-town': 'Westminster', 'order-amount0': '1.500.000' };
export async function fillOrder(values = PEOPLE, ticks = ['agree', 'people', 'goods']) {
  await press(radio('Tôi gửi'));
  await writeAll(values);
  if ($('#order-origin')) await press($('#order-origin'));
  for (const name of ticks) await press($(`#order-${name}`));
}
export const register = async () => {
  await press(button('Đăng ký gửi kiện'));
  await until(() => $('[data-code]'));
};
export const state = () => $('[data-registration]').dataset.registration;
export const NEXT = 'section[aria-labelledby=next-title]';
