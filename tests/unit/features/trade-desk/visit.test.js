// @vitest-environment jsdom
import { afterEach, beforeEach, test, vi } from 'vitest';
import { trafficOf } from '@/next/inquiry/traffic.js';
import assert from 'node:assert/strict';
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { TestRouter } from '../../../support/TestRouter.jsx';
import { SiteShell } from '@/components/layout/SiteShell.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
// The header asks which of its two menus to show; jsdom has no matchMedia.
globalThis.matchMedia = () => ({ matches: true, addEventListener() {}, removeEventListener() {} });
/** The module as a page load finds it: what it holds in memory does not survive one. */
const load = async () => {
  vi.resetModules();
  return import('@/features/trade-desk/visit.js');
};
const arrive = url => history.replaceState(null, '', url);

beforeEach(() => sessionStorage.clear());
afterEach(() => vi.restoreAllMocks());

test('a page without the Trade Desk records where the visit came from all the same', async () => {
  arrive('/vi/about?utm_source=facebook&utm_medium=social&utm_campaign=tet_2027_01');
  const container = document.body.appendChild(document.createElement('div'));
  const root = createRoot(container);
  await act(async () => root.render(h(TestRouter, { path: '/vi/about' }, h(SiteShell, { lang: 'vi', desk: false }, 'page'))));
  assert.equal(document.querySelector('[class*=desk-]'), null);
  assert.equal(sessionStorage.getItem('hmv_landing'), '/vi/about');
  assert.deepEqual(JSON.parse(sessionStorage.getItem('hmv_utm')), { source: 'facebook', medium: 'social', campaign: 'tet_2027_01' });
  await act(async () => root.unmount());
  container.remove();
});

test('the first arrival stays, whatever link is opened next in the same session', async () => {
  const { rememberVisit, visitContext } = await load();
  arrive('/?utm_source=zalo&utm_campaign=first');
  rememberVisit();
  arrive('/about?utm_source=facebook&utm_campaign=second');
  rememberVisit();
  assert.deepEqual([visitContext().landingPage, visitContext().utm.campaign], ['/', 'first']);
});

test('an advert Google tagged by itself is a paid visit; the tags of the link come first', async () => {
  for (const [query, utm] of [['gclid=abc', { source: 'google', medium: 'cpc', campaign: null }], ['gclid=abc&utm_source=google&utm_medium=cpc&utm_campaign=tet_2027', { source: 'google', medium: 'cpc', campaign: 'tet_2027' }]]) {
    sessionStorage.clear();
    const { rememberVisit, visitContext } = await load();
    arrive(`/vi/gui-qua-tu-viet-nam?${query}`);
    rememberVisit();
    assert.deepEqual(visitContext().utm, utm);
    assert.equal(trafficOf({ utm: visitContext().utm, referrer: 'https://www.google.com' }), 'Paid');
  }
});

test('storage blocked, for reading or only for writing: the arrival is kept in memory, and nothing throws', async () => {
  for (const method of [['getItem', 'setItem'], ['setItem']]) {
    const { rememberVisit, visitContext } = await load();
    for (const name of method) vi.spyOn(Storage.prototype, name).mockImplementation(() => { throw new DOMException('blocked', 'SecurityError'); });
    arrive('/?utm_source=zalo&utm_medium=social&utm_campaign=first');
    rememberVisit();
    arrive('/about');
    rememberVisit();
    assert.deepEqual(visitContext(), { page: '/about', landingPage: '/', referrer: '', utm: { source: 'zalo', medium: 'social', campaign: 'first' } });
    vi.restoreAllMocks();
  }
});
