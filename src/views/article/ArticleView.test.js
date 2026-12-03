// @vitest-environment jsdom
import { afterEach, beforeEach, test } from 'vitest';
import assert from 'node:assert/strict';
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { TestRouter } from '@/test/TestRouter';
import { bundledArticle } from '../../features/articles/bundled.js';
import { OPEN_TRADE_DESK } from '../../features/trade-desk/open.js';
import { ArticleView } from './ArticleView.jsx';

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

async function renderArticle(slug, lang = 'en') {
  const article = bundledArticle(slug, lang);
  const path = lang === 'vi' ? `/vi/tin-tuc/${slug}` : `/blog/${slug}`;
  await act(() => root.render(h(TestRouter, { path }, h(ArticleView, { lang, state: { status: 'ready', article } }))));
  return article;
}

// A bundled article about a product links its closing question to that product's page.
test('article with a product: the CTA question links to the product page', async () => {
  const { cta } = await renderArticle('exporting-passion-fruit-eu');
  const link = container.querySelector('.article-cta p a');
  assert.equal(link.textContent, cta);
  assert.equal(link.getAttribute('href'), '/products/passion-fruit');
});

// Without a product (like every CMS article) the question stays plain text.
test('article without a product: the CTA question renders, with no product link', async () => {
  const { cta, product } = await renderArticle('optimizing-tropical-logistics');
  assert.equal(product, undefined);
  assert.equal(container.querySelector('.article-cta p').textContent, cta);
  assert.equal(container.querySelector('.article-cta a[href^="/products/"]'), null);
});

// A cassava buyer guide: its inline links reach the product page, and its call to action opens the HMV Trade Desk with
// the product and the article's own source instead of the quotation form.
test('cassava guide: inline link to the product page; the CTA opens the Trade Desk with its source', async () => {
  const { tradeDesk } = await renderArticle('dried-cassava-chips-ethanol-procurement-guide');
  assert.equal(tradeDesk, 'en_ethanol_guide');
  assert.ok(container.querySelector('.article-body p a[href="/products/dried-cassava-chips"]'));
  assert.ok(container.querySelector('.article-body p a[href="/products/dried-cassava-chips#quality"]'));
  assert.equal(container.querySelector('.article-cta a[href="/#initiate-trade"]'), null);
  const opened = [];
  const onOpen = e => opened.push(e.detail);
  window.addEventListener(OPEN_TRADE_DESK, onOpen);
  await act(() => container.querySelector('.article-cta button').click());
  window.removeEventListener(OPEN_TRADE_DESK, onOpen);
  assert.deepEqual(opened, [{ product: 'dried-cassava-chips', source: 'en_ethanol_guide' }]);
});

test('article without a Trade Desk source: the CTA stays the quotation link', async () => {
  await renderArticle('exporting-passion-fruit-eu');
  assert.ok(container.querySelector('.article-cta a[href="/#initiate-trade"]'));
  assert.equal(container.querySelector('.article-cta button'), null);
});

// The logistics guides (port release, container charges): the call to action is the Contact page's logistics lane, in the
// reader's language, never the agricultural quotation form or the Trade Desk.
test('logistics guides: the CTA is the localized logistics lane of the Contact page', async () => {
  for (const [lang, slug, href, label] of [
    ['en', 'cargo-arrived-at-port-not-released', '/contact?service=logistics', 'Request Shipment Assessment'],
    ['en', 'demurrage-detention-storage-charges', '/contact?service=logistics', 'Request Shipment Assessment'],
    ['vi', 'hang-ve-cang-chua-lay-duoc', '/vi/contact?service=logistics', 'Gửi yêu cầu đánh giá vận chuyển'],
    ['vi', 'phi-dem-det-storage', '/vi/contact?service=logistics', 'Gửi yêu cầu đánh giá vận chuyển'],
  ]) {
    await renderArticle(slug, lang);
    const cta = container.querySelector('.article-cta a.day-cta');
    assert.equal(cta.getAttribute('href'), href, slug);
    assert.equal(cta.textContent, label, slug);
    assert.equal(container.querySelector('.article-cta button'), null, `${slug}: no Trade Desk`);
    assert.equal(container.querySelector('.article-cta a[href*="initiate-trade"]'), null, `${slug}: no quotation form`);
    assert.equal(container.querySelector('.article-cta p a'), null, `${slug}: no product link`);
  }
});

// The FOB/CIF guide: the Trade Desk with the guide's own source and no locked product, in both languages.
test('FOB/CIF guide: the CTA is the Contact page (Agricultural Sourcing by default), in the reader’s language, and opens no Trade Desk', async () => {
  for (const [lang, slug, href, label] of [['en', 'fob-vs-cif-buyer-guide', '/contact', 'Discuss Your Sourcing Requirements'], ['vi', 'fob-va-cif-khac-nhau-the-nao', '/vi/contact', 'Trao đổi nhu cầu thu mua']]) {
    await renderArticle(slug, lang);
    const cta = container.querySelector('.article-cta a.day-cta');
    // No `service` and no `product`: the Contact page's default lane, whatever Trade Desk conversation was opened before.
    assert.equal(cta.getAttribute('href'), href, slug);
    assert.equal(cta.textContent, label, slug);
    assert.equal(container.querySelector('.article-cta button'), null, `${slug}: no Trade Desk`);
    const opened = [];
    const onOpen = e => opened.push(e.detail);
    window.addEventListener(OPEN_TRADE_DESK, onOpen);
    await act(() => cta.click());
    window.removeEventListener(OPEN_TRADE_DESK, onOpen);
    assert.deepEqual(opened, [], slug);
  }
});

// The lane is a key of a controlled table: an unknown or inherited name yields no link from content, and the article keeps
// its default call to action.
test('an article lane outside the table falls back to the default call to action', async () => {
  const article = { ...bundledArticle('exporting-passion-fruit-eu', 'en'), product: undefined };
  for (const lane of ['constructor', '__proto__', 'https://example.com', undefined]) {
    await act(() => root.render(h(TestRouter, null, h(ArticleView, { lang: 'en', state: { status: 'ready', article: { ...article, lane } } }))));
    const hrefs = [...container.querySelectorAll('.article-cta a')].map(a => a.getAttribute('href'));
    assert.deepEqual(hrefs, ['/#initiate-trade'], String(lane));
  }
});

// Server-rendered article text: the checklist is an ordered list, the references are visible, and every internal link
// of the body stays in the page's language.
test('a guide renders its checklist, references and localized internal links', async () => {
  await renderArticle('cargo-arrived-at-port-not-released');
  assert.equal(container.querySelectorAll('.article-body ol > li').length, 5);
  assert.ok(container.querySelector('.article-body a[href="/blog/demurrage-detention-storage-charges"]'));
  assert.ok(container.querySelector('.article-body a[href="https://vntr.moit.gov.vn/procedures/detail/3"]'));
  await renderArticle('hang-ve-cang-chua-lay-duoc', 'vi');
  assert.equal(container.querySelectorAll('.article-body ol > li').length, 5);
  assert.ok(container.querySelector('.article-body a[href="/vi/tin-tuc/phi-dem-det-storage"]'));
  assert.deepEqual([...container.querySelectorAll('.article-body a[href^="/"]')].filter(a => !a.getAttribute('href').startsWith('/vi/')), []);
});

// The owner's editorial illustrations (FOB/CIF, the logistics guides): shown whole at 4:3, never in the wide photo frame,
// with the caption saying they are AI-generated and not documentary evidence of HMV's operations.
test('an editorial illustration is shown whole, with its AI caption, in both languages', async () => {
  for (const [slug, lang, caption] of [
    ['fob-vs-cif-buyer-guide', 'en', "AI-generated editorial illustration, not documentary evidence of HMV Global's operational assets or activities."],
    ['phi-dem-det-storage', 'vi', 'Hình minh họa do AI tạo, không phải tư liệu xác thực về tài sản hoặc hoạt động vận hành của HMV Global.'],
  ]) {
    const article = await renderArticle(slug, lang);
    const figure = container.querySelector('figure.article-hero');
    assert.ok(figure.classList.contains('article-hero--artwork'), slug);
    assert.equal(figure.querySelector('img').getAttribute('alt'), article.image.alt);
    assert.equal(figure.querySelector('figcaption').textContent, caption);
  }
});

// The two commercial guides: their editorial cover graphic in the same 4:3 frame, decorative, with no AI caption.
test('a commercial intelligence guide shows its editorial cover, decorative and uncaptioned', async () => {
  await renderArticle('comparing-agricultural-supplier-quotations');
  const figure = container.querySelector('figure.article-hero--artwork');
  assert.equal(figure.querySelector('img'), null);
  assert.equal(figure.querySelector('figcaption'), null);
  const cover = figure.querySelector('.article-cover > [aria-hidden="true"]');
  assert.match(cover.textContent, /Commercial Intelligence\s*Comparing quotations/);
  assert.equal(container.querySelectorAll('h1').length, 1);
});

// A photograph keeps the wide frame and no caption.
test('an article photograph keeps the wide frame, uncaptioned', async () => {
  await renderArticle('china-cassava-chip-imports-2026');
  const figure = container.querySelector('figure.article-hero');
  assert.ok(!figure.classList.contains('article-hero--artwork'));
  assert.equal(figure.querySelector('figcaption'), null);
});
