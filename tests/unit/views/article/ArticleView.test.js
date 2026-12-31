// @vitest-environment jsdom
import { afterEach, beforeEach, test } from 'vitest';
import assert from 'node:assert/strict';
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { TestRouter } from '../../../support/TestRouter';
import { bundledArticle } from '@/features/articles/bundled.js';
import { OPEN_TRADE_DESK } from '@/features/trade-desk/open.js';
import { ArticleView } from '@/views/article/ArticleView.jsx';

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
  assert.equal(container.querySelector('.article-cta a[href*="initiate-trade"]'), null);
  const opened = [];
  const onOpen = e => opened.push(e.detail);
  window.addEventListener(OPEN_TRADE_DESK, onOpen);
  await act(() => container.querySelector('.article-cta button').click());
  window.removeEventListener(OPEN_TRADE_DESK, onOpen);
  assert.deepEqual(opened, [{ product: 'dried-cassava-chips', source: 'en_ethanol_guide' }]);
});

// The Quick RFQ is on the catalogue of HMV Global AgriTrade, not on the parent brand's home page.
test('article without a Trade Desk source: the CTA stays the quotation link', async () => {
  await renderArticle('exporting-passion-fruit-eu');
  assert.ok(container.querySelector('.article-cta a[href="/ecosystem/agri-trade/products#initiate-trade"]'));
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
    const cta = container.querySelector('.article-cta a[data-slot="button"]');
    assert.equal(cta.getAttribute('href'), href, slug);
    assert.equal(cta.textContent, label, slug);
    assert.equal(container.querySelector('.article-cta button'), null, `${slug}: no Trade Desk`);
    assert.equal(container.querySelector('.article-cta a[href*="initiate-trade"]'), null, `${slug}: no quotation form`);
    assert.equal(container.querySelector('.article-cta p a'), null, `${slug}: no product link`);
  }
});

// The FOB/CIF guide: the Trade Desk with the guide's own source and no locked product, in both languages.
test('FOB/CIF guide: the CTA is the Contact page (agricultural products by default), in the reader’s language, and opens no Trade Desk', async () => {
  for (const [lang, slug, href, label] of [['en', 'fob-vs-cif-buyer-guide', '/contact', 'Discuss Your Sourcing Requirements'], ['vi', 'fob-va-cif-khac-nhau-the-nao', '/vi/contact', 'Trao đổi nhu cầu thu mua']]) {
    await renderArticle(slug, lang);
    const cta = container.querySelector('.article-cta a[data-slot="button"]');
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
    assert.deepEqual(hrefs, ['/ecosystem/agri-trade/products#initiate-trade'], String(lane));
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

// The two commercial guides show the owner's editorial illustrations (PR #50), whole at 4:3, with the same AI caption, in both
// languages; each has one h1, whatever its body holds.
test('the commercial guides show their editorial illustration with its alt text and the AI caption, once each', async () => {
  for (const [slug, lang, file, alt, caption] of [
    ['comparing-agricultural-supplier-quotations', 'en', 'hmv-supplier-quotation-comparison', 'Editorial illustration titled So sánh báo giá, with the HMV Global logo and two supplier quotations being compared.', "AI-generated editorial illustration, not documentary evidence of HMV Global's operational assets or activities."],
    ['so-sanh-bao-gia-nha-cung-cap-nong-san', 'vi', 'hmv-supplier-quotation-comparison', 'Ảnh minh họa so sánh báo giá của hai nhà cung cấp với logo HMV Global.', 'Hình minh họa do AI tạo, không phải tư liệu xác thực về tài sản hoặc hoạt động vận hành của HMV Global.'],
    ['negotiating-long-term-agricultural-supply-agreements', 'en', 'hmv-long-term-supply-agreement', 'Editorial illustration titled Cung ứng dài hạn, with the HMV Global logo, a supply agreement and recurring agricultural supply planning.', "AI-generated editorial illustration, not documentary evidence of HMV Global's operational assets or activities."],
    ['dam-phan-hop-dong-cung-ung-nong-san-dai-han', 'vi', 'hmv-long-term-supply-agreement', 'Ảnh minh họa hợp đồng và kế hoạch cung ứng nông sản dài hạn với logo HMV Global.', 'Hình minh họa do AI tạo, không phải tư liệu xác thực về tài sản hoặc hoạt động vận hành của HMV Global.'],
  ]) {
    await renderArticle(slug, lang);
    const figure = container.querySelector('figure.article-hero--artwork');
    const img = figure.querySelector('img');
    assert.match(img.getAttribute('src'), new RegExp(file), slug);
    assert.equal(img.getAttribute('alt'), alt, slug);
    assert.deepEqual([img.getAttribute('width'), img.getAttribute('height')], ['1448', '1086'], slug);
    assert.equal(figure.querySelector('figcaption').textContent, caption, slug);
    assert.equal(figure.querySelector('.article-cover'), null, `${slug}: the plain cover graphic is no longer used`);
    assert.equal(container.querySelectorAll('h1').length, 1, slug);
  }
});

// An article without an approved picture keeps its fallback: the editorial cover graphic in the same 4:3 frame, decorative,
// with no AI caption (a bundled article with a `cover`, shown here by an article view that has one).
test('an article with an editorial cover and no picture shows that cover, decorative and uncaptioned', async () => {
  const article = { ...bundledArticle('comparing-agricultural-supplier-quotations', 'en'), image: null, cover: { kind: 'quotations', title: 'Comparing quotations' } };
  await act(() => root.render(h(TestRouter, null, h(ArticleView, { lang: 'en', state: { status: 'ready', article } }))));
  const figure = container.querySelector('figure.article-hero--artwork');
  assert.equal(figure.querySelector('img'), null);
  assert.equal(figure.querySelector('figcaption'), null);
  const cover = figure.querySelector('.article-cover > [aria-hidden="true"]');
  assert.match(cover.textContent, /Commercial Intelligence\s*Comparing quotations/);
  assert.equal(container.querySelectorAll('h1').length, 1);
});

// The revised quotation guide (PR #50) as the reader gets it: the headings of its outline, the ten points in three groups with a
// question quoted under each, the comparison table where its block stands, and the agricultural Contact lane as its call to action.
test('the revised quotation guide renders its structure and its table, with no raw Markdown and the confirmed call to action', async () => {
  for (const [slug, lang, h1, groups, ask, cta, contact] of [
    ['comparing-agricultural-supplier-quotations', 'en', 'How to Compare Agricultural Supplier Quotations: 10 Points to Check', 3, /^Ask: /, 'Discuss Your Sourcing Requirements', '/contact'],
    ['so-sanh-bao-gia-nha-cung-cap-nong-san', 'vi', 'So sánh báo giá nhà cung cấp nông sản: 10 điều cần kiểm tra', 3, /^Hỏi: /, 'Trao đổi nhu cầu thu mua', '/vi/contact'],
  ]) {
    await renderArticle(slug, lang);
    assert.equal(container.querySelectorAll('h1').length, 1, slug);
    assert.equal(container.querySelector('h1').textContent, h1, slug);
    const body = container.querySelector('.article-body');
    // The Insights articles' in-text links are Core Blue (30-articles.css); the Chinese and Korean guides keep their colour.
    assert.ok(body.classList.contains('article-body--insights'), slug);
    // The groups of points are the h3 of the text; the checklist card has its own h3, inside its own region.
    const own = tag => [...body.children].filter(el => el.tagName === tag);
    assert.equal(own('H3').length, groups, slug);
    // Ten bold point labels, ten quoted questions in italics (each right after the paragraph it belongs to).
    assert.ok(body.querySelectorAll('p > strong:first-child').length >= 10, slug);
    const questions = [...body.querySelectorAll('blockquote')];
    assert.equal(questions.length, 10, slug);
    for (const q of questions) {
      assert.match(q.querySelector('p > em').textContent, ask, slug);
      assert.ok(q.previousElementSibling.matches('p'), `${slug}: the question follows its point`);
    }
    // The comparison: one table with a caption and the computed totals, between the paragraph before it and the one after.
    const table = body.querySelector('table');
    assert.ok(table.querySelector('caption').textContent.length > 20, slug);
    assert.deepEqual([...table.querySelectorAll('tfoot td')].map(td => td.textContent), ['262', '260'], slug);
    assert.equal(body.querySelectorAll('table').length, 1, slug);
    // The checklist card: one, a named region with its heading and one download link, under its own section heading (after the
    // signs, before the closing section) and so before the call to action, which stays the last thing in the article.
    const ctaBox = body.querySelector('.article-cta');
    const cards = own('ASIDE').filter(el => el !== ctaBox);
    assert.equal(cards.length, 1, slug);
    const [card] = cards;
    assert.equal(card.querySelector('h3').id, card.getAttribute('aria-labelledby'), slug);
    const download = card.querySelectorAll('a');
    assert.equal(download.length, 1, slug);
    assert.deepEqual([download[0].getAttribute('href'), download[0].hasAttribute('download')], ['/resources/hmv-supplier-quotation-checklist.xlsx', true], slug);
    // The last h2 is the references; before it: the signs, the checklist section and the closing section on HMV's role.
    const [signs, checklist, help] = own('H2').slice(-4, -1);
    const follows = (a, b) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    assert.ok(follows(table, signs) && follows(signs, checklist) && follows(checklist, card) && follows(card, help) && follows(help, ctaBox), `${slug}: the card's place`);
    // (A boolean, not the two nodes: a failed comparison of DOM nodes prints both trees.)
    assert.ok(body.lastElementChild === ctaBox, `${slug}: the call to action is last`);
    // No Markdown symbol, embed marker or HTML escape reaches the reader.
    assert.doesNotMatch(body.textContent, /\*\*|\]\(|^#{2,3} |::[a-z-]+|<\/?[a-z]+>/m, slug);
    const link = container.querySelector('.article-cta a[data-slot="button"]');
    assert.deepEqual([link.textContent, link.getAttribute('href')], [cta, contact], slug);
    assert.equal(container.querySelector('.article-cta button'), null, `${slug}: no Trade Desk`);
  }
});

// A photograph keeps the wide frame and no caption.
test('an article photograph keeps the wide frame, uncaptioned', async () => {
  await renderArticle('china-cassava-chip-imports-2026');
  const figure = container.querySelector('figure.article-hero');
  assert.ok(!figure.classList.contains('article-hero--artwork'));
  assert.equal(figure.querySelector('figcaption'), null);
});
