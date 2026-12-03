// @vitest-environment jsdom
import { afterEach, beforeEach, test } from 'vitest';
import assert from 'node:assert/strict';
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { TestRouter } from '@/test/TestRouter';
import { articles } from '@/data/articles';
import { insightsName, insightsPillars, newestFirst } from '@/data/insights';
import { listBundledArticles } from '@/features/articles/bundled';
import { LatestInsights } from '@/views/home/sections/LatestInsights';
import { LATEST_ARTICLES } from '@/views/home/HomeView';
import { INSIGHTS_PAGE_SIZE, InsightsView } from './InsightsView.jsx';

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
const cardHrefs = () => [...container.querySelectorAll('.insight-card')].map(a => a.getAttribute('href'));

test('newestFirst orders by publication date, keeps the order of articles of the same date, puts undated CMS articles last, and leaves other states alone', () => {
  const item = (key, iso) => ({ key, date: { iso } });
  const state = { status: 'ready', items: [item('a', '2026-11-01'), item('b', '2026-12-02'), item('c', '2026-12-02'), item('d', '2026-12-03')] };
  assert.deepEqual(newestFirst(state).items.map(i => i.key), ['d', 'b', 'c', 'a']);
  const undated = { status: 'ready', items: [item('x', undefined), item('a', '2026-11-01'), item('y', undefined), item('d', '2026-12-03')] };
  assert.deepEqual(newestFirst(undated).items.map(i => i.key), ['d', 'a', 'x', 'y']);
  assert.deepEqual(state.items.map(i => i.key), ['a', 'b', 'c', 'd'], 'the given list is not reordered');
  for (const other of [{ status: 'loading' }, { status: 'error' }]) assert.equal(newestFirst(other), other);
});

test('the Insights page: its name, the pillar legend, every bundled article newest first, labelled by its pillar', async () => {
  for (const lang of ['en', 'vi']) {
    const state = listBundledArticles(lang, { pageSize: INSIGHTS_PAGE_SIZE });
    await act(() => root.render(h(TestRouter, { path: lang === 'vi' ? '/vi/insights' : '/insights' }, h(InsightsView, { lang, articles: state }))));
    assert.equal(container.querySelector('h1').textContent, insightsName[lang], lang);
    assert.deepEqual([...container.querySelectorAll('dl dt')].map(e => e.textContent), Object.values(insightsPillars).map(p => p.label[lang]), lang);
    // All twelve bundled articles, discoverable: none is hidden by the page size.
    assert.equal(articles.length, 12);
    const expected = [...articles].sort((a, b) => b.iso.localeCompare(a.iso)).map(a => (lang === 'vi' ? `/vi/tin-tuc/${a.slug.vi}` : `/blog/${a.slug.en}`));
    assert.deepEqual(cardHrefs(), expected, lang);
    const labels = [...container.querySelectorAll('.insight-meta span')].map(e => e.textContent);
    assert.deepEqual(new Set(labels), new Set(Object.values(insightsPillars).map(p => p.label[lang])), `${lang}: only pillar labels`);
  }
});

test('the home section keeps the agricultural articles first, in the bundled order, under the HMV Insights name', async () => {
  for (const lang of ['en', 'vi']) {
    const state = listBundledArticles(lang, { pageSize: LATEST_ARTICLES });
    await act(() => root.render(h(TestRouter, { path: lang === 'vi' ? '/vi' : '/' }, h(LatestInsights, { lang, state }))));
    assert.equal(container.querySelector('#insights-title').textContent, insightsName[lang]);
    assert.equal(container.querySelector('.eyebrow').textContent, 'HMV INSIGHTS');
    assert.deepEqual(cardHrefs(), articles.slice(0, 3).map(a => (lang === 'vi' ? `/vi/tin-tuc/${a.slug.vi}` : `/blog/${a.slug.en}`)), lang);
    assert.deepEqual(articles.slice(0, 3).map(a => a.pillar), ['agricultural', 'agricultural', 'agricultural']);
    // The home cards keep each article's category.
    assert.deepEqual([...container.querySelectorAll('.insight-meta span')].map(e => e.textContent), articles.slice(0, 3).map(a => a.category[lang]), lang);
  }
});

test('cards: an editorial illustration is not zoomed, a new guide shows its editorial cover, an article without either its label', async () => {
  const state = listBundledArticles('en', { pageSize: INSIGHTS_PAGE_SIZE });
  await act(() => root.render(h(TestRouter, null, h(InsightsView, { lang: 'en', articles: state }))));
  const card = href => container.querySelector(`.insight-card[href="${href}"] figure`);
  assert.equal(card('/blog/fob-vs-cif-buyer-guide').className, 'insight-artwork');
  assert.match(card('/blog/fob-vs-cif-buyer-guide').querySelector('img').getAttribute('src'), /hmv-fob-cif-trade-intelligence/);
  const cover = card('/blog/comparing-agricultural-supplier-quotations');
  assert.equal(cover.querySelector('[aria-hidden="true"] svg').getAttribute('viewBox'), '0 0 400 300');
  assert.match(cover.textContent, /Comparing quotations/);
  assert.ok(card('/blog/negotiating-long-term-agricultural-supply-agreements').textContent.includes('Long-term supply'));
  // A photograph keeps the card frame as before.
  assert.equal(card('/blog/circular-agriculture').className, '');
  // A CMS article with neither a picture nor a cover (and no pillar) shows its category on the plain panel.
  const cms = { key: 'cms-1', slug: 'cms-article', title: 'CMS article', category: 'Supply Chain Insights', date: { iso: '2026-12-01', label: 'December 2026' }, image: null };
  await act(() => root.render(h(TestRouter, null, h(InsightsView, { lang: 'en', articles: { status: 'ready', items: [cms] } }))));
  assert.equal(card('/blog/cms-article').className, 'insight-cover-text');
  assert.deepEqual([...container.querySelectorAll('.insight-card span')].map(e => e.textContent), ['Supply Chain Insights', 'Supply Chain Insights']);
});
