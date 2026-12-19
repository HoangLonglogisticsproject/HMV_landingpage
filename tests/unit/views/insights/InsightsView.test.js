// @vitest-environment jsdom
import { afterEach, beforeEach, test } from 'vitest';
import assert from 'node:assert/strict';
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { TestRouter } from '../../../support/TestRouter';
import { articles } from '@/data/articles/articles';
import { insightsName, insightsPillars, newestFirst } from '@/data/articles/insights';
import { listBundledArticles } from '@/features/articles/bundled';
import { LatestInsights } from '@/views/home/sections/LatestInsights';
import { LATEST_ARTICLES } from '@/views/home/HomeView';
import { INSIGHTS_PAGE_SIZE, InsightsView } from '@/views/insights/InsightsView.jsx';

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

test('cards: the editorial illustrations are not zoomed; the editorial cover and the plain category panel remain the fallbacks', async () => {
  const state = listBundledArticles('en', { pageSize: INSIGHTS_PAGE_SIZE });
  await act(() => root.render(h(TestRouter, null, h(InsightsView, { lang: 'en', articles: state }))));
  const card = href => container.querySelector(`.insight-card[href="${href}"] figure`);
  // The owner's artwork: the FOB/CIF illustration and, since PR #50, the two commercial guides' own (each in its own article only).
  for (const [href, file, alt] of [
    ['/blog/fob-vs-cif-buyer-guide', 'hmv-fob-cif-trade-intelligence'],
    ['/blog/comparing-agricultural-supplier-quotations', 'hmv-supplier-quotation-comparison', 'Editorial illustration titled So sánh báo giá, with the HMV Global logo and two supplier quotations being compared.'],
    ['/blog/negotiating-long-term-agricultural-supply-agreements', 'hmv-long-term-supply-agreement', 'Editorial illustration titled Cung ứng dài hạn, with the HMV Global logo, a supply agreement and recurring agricultural supply planning.'],
  ]) {
    assert.equal(card(href).className, 'insight-artwork', href);
    const img = card(href).querySelector('img');
    assert.match(img.getAttribute('src'), new RegExp(file), href);
    assert.deepEqual([img.getAttribute('width'), img.getAttribute('height')], ['1448', '1086'], href);
    if (alt) assert.equal(img.getAttribute('alt'), alt, href);
    assert.equal(card(href).querySelector('svg'), null, `${href}: no cover graphic over the artwork`);
  }
  // A photograph keeps the card frame as before.
  assert.equal(card('/blog/circular-agriculture').className, '');
  // An article with an editorial cover and no picture shows the cover (a synthetic card: no bundled article needs it any more).
  const covered = { key: 'covered', slug: 'covered-article', title: 'Covered article', category: 'Commercial Intelligence', pillar: 'commercial', date: { iso: '2026-12-01', label: 'December 2026' }, image: null, cover: { kind: 'quotations', title: 'Comparing quotations' } };
  await act(() => root.render(h(TestRouter, null, h(InsightsView, { lang: 'en', articles: { status: 'ready', items: [covered] } }))));
  assert.equal(card('/blog/covered-article').querySelector('[aria-hidden="true"] svg').getAttribute('viewBox'), '0 0 400 300');
  assert.match(card('/blog/covered-article').textContent, /Comparing quotations/);
  // A CMS article with neither a picture nor a cover (and no pillar) shows its category on the plain panel.
  const cms = { key: 'cms-1', slug: 'cms-article', title: 'CMS article', category: 'Supply Chain Insights', date: { iso: '2026-12-01', label: 'December 2026' }, image: null };
  await act(() => root.render(h(TestRouter, null, h(InsightsView, { lang: 'en', articles: { status: 'ready', items: [cms] } }))));
  assert.equal(card('/blog/cms-article').className, 'insight-cover-text');
  assert.deepEqual([...container.querySelectorAll('.insight-card span')].map(e => e.textContent), ['Supply Chain Insights', 'Supply Chain Insights']);
});

// PR #50: the page's own spacing replaces `section-pad` (90–112 px of padding between the heading band and the pillar legend), and the
// legend, the cards and their metadata keep the structure the styles rely on. The pixels are measured in tests/next/insights.spec.js.
test('the articles section does not use the global section padding; every card has a category and a date, a title and a Read more link', async () => {
  const state = listBundledArticles('en', { pageSize: INSIGHTS_PAGE_SIZE });
  await act(() => root.render(h(TestRouter, null, h(InsightsView, { lang: 'en', articles: state }))));
  const section = container.querySelector('.insight-grid').closest('section');
  assert.doesNotMatch(section.className, /\bsection-pad\b/);
  assert.match(section.className, /\bpt-10\b/);
  for (const c of container.querySelectorAll('.insight-card')) {
    assert.deepEqual([...c.querySelectorAll('.insight-meta > *')].map(e => e.tagName), ['SPAN', 'TIME']);
    assert.ok(c.querySelector('h3').textContent.length > 10);
    assert.equal(c.querySelector('em').textContent, 'Read more');
  }
  assert.equal(container.querySelectorAll('.insight-card').length, 12);
});
