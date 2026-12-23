// @vitest-environment jsdom
import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { TestRouter } from '../../../support/TestRouter.jsx';
import { products } from '@/data/hmv.js';
import { isProductSegment, localizePath } from '@/i18n/routes.js';
import { productPages } from '@/data/productPages.js';
import { SEGMENTS, passionFruitPages, segmentPath } from '@/data/passion-fruit/passionFruitPages.js';
import { claimsIn } from '@/data/unsupportedClaims.js';
import { createInquiryMailto } from '@/features/inquiries/inquiry.js';
import { productMeta } from '@/views/meta.js';
import { ProductView } from '@/views/products/ProductView.jsx';

// The draft URL is a same-page hash: jsdom cannot open a mailto: link.
vi.mock('@/features/inquiries/inquiry.js', () => ({ createInquiryMailto: vi.fn(() => '#draft'), hasEmailDraft: vi.fn(() => true) }));

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
vi.setConfig({ testTimeout: 20_000 });

let root, container;
beforeEach(() => {
  container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
});
afterEach(async () => {
  await act(() => root.unmount());
  container.remove();
});

// The shared product view at the page's own URL, as the Next.js route renders it: the product, and the segment only where the
// route contract declares one (i18n/routes.js isProductSegment). Unknown products and segments are 404s there (tests/next).
async function renderProduct(lang, id, segment, published) {
  const product = products.find(p => p.id === id && (!segment || isProductSegment(id, segment)));
  assert.ok(product, `${id}/${segment}`);
  const path = localizePath(segment ? `/products/${id}/${segment}` : `/products/${id}`, lang);
  await act(() => root.render(h(TestRouter, { path }, h(ProductView, { lang, product, segment, published }))));
}

// The metadata title targets wholesale sourcing searches; the visible heading stays the product name.
for (const lang of ['en', 'vi']) {
  test(`${lang} product page: the heading is the product name; the metadata title is the sourcing title`, async () => {
    const product = products.find(p => p.id === 'bananas');
    await renderProduct(lang, product.id);
    assert.equal(container.querySelector('h1').textContent, product[lang]);
    assert.match(productMeta(lang, product).title, /\S/);
    assert.notEqual(productMeta(lang, product).title, product[lang]);
  });
}

// Golden passion fruit: one page per buyer segment, each at its own URL with its own heading, title and call to action.
const headingOf = (lang, segment) => {
  const { title } = passionFruitPages[lang][segment].hero;
  return Array.isArray(title) ? title.join(' ') : title;
};
const opened = () => new Promise(resolve => window.addEventListener('open-hmv-trade-desk', e => resolve(e.detail), { once: true }));
// The rendered text and the image descriptions make none of the claims HMV cannot document (data/unsupportedClaims.js).

for (const lang of ['en', 'vi']) {
  for (const segment of SEGMENTS) {
    test(`${lang} passion fruit ${segment}: its own heading and title, the segment navigation, no unsupported claims`, async () => {
      await renderProduct(lang, 'passion-fruit', segment === 'export' ? undefined : segment);
      const headings = [...container.querySelectorAll('h1')].map(e => e.textContent.replaceAll(/\s+/g, ' ').trim());
      assert.deepEqual(headings, [headingOf(lang, segment)]);
      assert.equal(productMeta(lang, products.find(p => p.id === 'passion-fruit'), segment === 'export' ? undefined : segment).title, passionFruitPages[lang][segment].seo.title);
      assert.deepEqual(
        [...container.querySelectorAll('nav li a')].map(a => [a.textContent, a.getAttribute('href'), a.getAttribute('aria-current')]),
        SEGMENTS.map(s => [passionFruitPages[lang].nav.items[s], localizePath(segmentPath(s), lang), s === segment ? 'page' : null]),
      );
      const described = [...container.querySelectorAll('img')].map(img => img.alt).join(' ');
      assert.deepEqual(claimsIn(`${container.textContent} ${described}`), []);
      // Every photograph has a description and a size, so nothing shifts when it loads.
      for (const img of container.querySelectorAll('img')) {
        assert.ok(img.alt || img.closest('[aria-hidden="true"]'), img.src);
        assert.ok(img.getAttribute('width') && img.getAttribute('height'), img.src);
      }
    });
  }

  test(`${lang} passion fruit export: the Trade Desk opens with the product; the Quick RFQ is the one form, fixed to it`, async () => {
    await renderProduct(lang, 'passion-fruit');
    const { hero } = passionFruitPages[lang].export;
    const desk = [...container.querySelectorAll('header button')].find(b => b.textContent === hero.secondary);
    const detail = opened();
    desk.click();
    assert.deepEqual(await detail, { product: 'passion-fruit', segment: 'export', source: 'pf_export_hero' });
    assert.equal(container.querySelectorAll('form').length, 1);
    assert.ok(container.querySelector('section#rfq form'));
    // The product is the page's: the form does not ask for it.
    assert.ok(!container.querySelector('section#rfq [id$="-product"]'));
  });

  for (const segment of ['foodservice', 'retail']) {
    test(`${lang} passion fruit ${segment}: the calls to action open the Trade Desk with the product; no form`, async () => {
      await renderProduct(lang, 'passion-fruit', segment);
      const page = passionFruitPages[lang][segment];
      const [first, last] = [page.hero.primary, page.cta.button].map(label => [...container.querySelectorAll('button')].find(b => b.textContent === label));
      for (const [button, source] of [[first, `pf_${segment}_hero`], [last, `pf_${segment}_cta`]]) {
        const detail = opened();
        button.click();
        assert.deepEqual(await detail, { product: 'passion-fruit', segment, source });
      }
      assert.ok(!container.querySelector('form, input, select'));
    });
  }
}

// Dried cassava chips: the procurement page (views/products/cassava/CassavaProcurement) through the product route, in the site's
// language and chrome; both calls to action open the HMV Trade Desk, and the page has no RFQ form or email draft.
for (const lang of ['en', 'vi']) {
  test(`${lang} dried-cassava-chips: the procurement page, its heading and title; the Trade Desk, no RFQ form`, async () => {
    const page = productPages['dried-cassava-chips'];
    await renderProduct(lang, 'dried-cassava-chips');
    assert.deepEqual([...container.querySelectorAll('h1')].map(e => e.textContent), [page[lang].hero.h1]);
    assert.equal(productMeta(lang, products.find(p => p.id === 'dried-cassava-chips')).title, page.seo[lang].title);
    assert.equal(container.querySelector('form, input[name="product"], .rfq-form'), null);
    const opened = [];
    const onOpen = e => opened.push(e.detail);
    window.addEventListener('open-hmv-trade-desk', onOpen);
    for (const selector of ['#overview button', '#rfq button']) container.querySelector(selector).click();
    window.removeEventListener('open-hmv-trade-desk', onOpen);
    assert.deepEqual(opened, ['hero', 'rfq'].map(at => ({ product: 'dried-cassava-chips', source: `${lang}_${at}` })));
    assert.equal(createInquiryMailto.mock.calls.length, 0);
  });
}

// The cassava page links to an article only if the content mode publishes it (the route passes the published slugs): a card
// or link without a destination is left out, the guides section with it when none is left, and the market module keeps its
// figures, source and call to action.
for (const lang of ['en', 'vi']) {
  test(`${lang} dried-cassava-chips: guide cards and the market analysis link only for published articles`, async () => {
    const { guides, market } = productPages['dried-cassava-chips'][lang];
    const slug = href => href.split('/').pop();
    const hrefs = selector => [...container.querySelectorAll(selector)].map(a => a.getAttribute('href'));
    const sourceUrl = market.source.href;
    // Nothing specified, or everything published: every card and the analysis link.
    for (const published of [undefined, new Set(guides.items.map(g => slug(g.href)))]) {
      await renderProduct(lang, 'dried-cassava-chips', undefined, published);
      assert.deepEqual(hrefs('#guides a'), guides.items.map(g => g.href));
      assert.deepEqual(hrefs('#market a'), [sourceUrl, market.link.href]);
    }
    // Only the market update published (a CMS that has just that article): its card and the analysis link, no other card.
    await renderProduct(lang, 'dried-cassava-chips', undefined, new Set([slug(market.link.href)]));
    assert.deepEqual(hrefs('#guides a'), [market.link.href]);
    assert.deepEqual(hrefs('#market a'), [sourceUrl, market.link.href]);
    // None published: no guides section, no analysis link, the module still there with its source and call to action.
    await renderProduct(lang, 'dried-cassava-chips', undefined, new Set());
    assert.equal(container.querySelector('#guides'), null);
    assert.deepEqual(hrefs('#market a'), [sourceUrl]);
    assert.equal(container.querySelector('#market button').textContent, market.cta);
  });
}

// The dossier facts as rendered: written once in data/cassava/cassavaDossier.js and formatted per language.
const CASSAVA_FACTS = {
  en: {
    results: ['71.1%', '11.55%', '2.99%', '1.86%', '0.45%', 'Not detected', '0.17 mg/kg', '0.28 mg/kg', '<0.02 mg/kg'],
    // The network volumes are withheld until evidenced (claim register P1/P2): no capacity figure on the page.
    figures: [],
    source: 'Source: Intertek Vietnam analysis of a submitted sample, October 2026. The reported values apply to the analyzed sample.',
  },
  vi: {
    results: ['71,1%', '11,55%', '2,99%', '1,86%', '0,45%', 'Không phát hiện', '0,17 mg/kg', '0,28 mg/kg', '<0,02 mg/kg'],
    figures: [],
    source: 'Nguồn: Intertek Việt Nam phân tích một mẫu gửi kiểm, tháng 10 năm 2026. Các giá trị áp dụng cho mẫu được phân tích.',
  },
};

test('cassava page: the Intertek results and report exactly, no capacity figure, with their notes', async () => {
  for (const lang of ['en', 'vi']) {
    await renderProduct(lang, 'dried-cassava-chips');
    const { quality, figures } = productPages['dried-cassava-chips'][lang];
    const texts = selector => [...container.querySelectorAll(selector)].map(e => e.textContent);
    assert.deepEqual(texts('#quality tbody td'), CASSAVA_FACTS[lang].results, lang);
    assert.deepEqual(texts('#capability dd'), CASSAVA_FACTS[lang].figures, lang);
    // The hero panel: the same figures (none), then the Intertek reference's starch and moisture.
    assert.doesNotMatch(container.textContent, /MT\/month|containers\/month|tấn\/tháng|container\/tháng/, lang);
    assert.deepEqual(texts('#overview dd'), [...CASSAVA_FACTS[lang].figures, ...CASSAVA_FACTS[lang].results.slice(0, 2)], lang);
    assert.ok(container.textContent.includes(CASSAVA_FACTS[lang].source), lang);
    assert.ok(container.textContent.includes(quality.note), lang);
    assert.ok(container.textContent.includes(figures.note), lang);
    await act(() => root.unmount());
    root = createRoot(container);
  }
});

// A generic product page links the product it is told apart from; without a see-also there is no such link.
test('a product with a see-also links the related product page', async () => {
  await renderProduct('en', 'tapioca-starch');
  const link = container.querySelector('.money-see-also a');
  assert.equal(link.textContent, products.find(p => p.id === 'tapioca-starch').seeAlso.en);
  assert.equal(link.getAttribute('href'), localizePath('/products/dried-cassava-chips', 'en'));
});

test('a product without a see-also has no related-product link', async () => {
  assert.equal(products.find(p => p.id === 'bananas').seeAlso, undefined);
  await renderProduct('en', 'bananas');
  assert.equal(container.querySelector('.money-see-also'), null);
});
