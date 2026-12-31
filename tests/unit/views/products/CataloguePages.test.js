// @vitest-environment jsdom
import { afterEach, beforeEach, test } from 'vitest';
import assert from 'node:assert/strict';
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { TestRouter } from '../../../support/TestRouter.jsx';
import { findArticle } from '@/data/articles/articles.js';
import { products } from '@/data/hmv.js';
import { CATEGORY_IDS, catalogueCopy, productCategories } from '@/data/productCategories.js';
import { localizePath } from '@/i18n/routes.js';
import { CatalogView } from '@/views/products/CatalogView.jsx';
import { CategoryView } from '@/views/products/CategoryView.jsx';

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

const render = (lang, path, view) => act(() => root.render(h(TestRouter, { path: localizePath(path, lang) }, view)));
const hrefs = selector => [...container.querySelectorAll(selector)].map(a => a.getAttribute('href'));
const trail = () => [...container.querySelector('nav').querySelectorAll('li')].map(li => li.textContent);

test('the catalogue: under HMV Global AgriTrade, every product in its group with what to specify, then one quotation form', async () => {
  for (const lang of ['en', 'vi']) {
    const c = catalogueCopy(lang);
    const categories = productCategories(lang);
    await render(lang, '/ecosystem/agri-trade/products', h(CatalogView, { lang }));
    assert.deepEqual([...container.querySelectorAll('h1')].map(e => e.textContent), [c.title], lang);
    assert.deepEqual(trail(), [lang === 'vi' ? 'Trang chủ' : 'Home', 'HMV Global AgriTrade', c.name], lang);
    for (const category of categories) {
      assert.deepEqual(hrefs(`#${category.id} a`), [category.id, ...category.products].map(id => localizePath(`/products/${id}`, lang)), `${lang} ${category.id}`);
    }
    // One row per product: the points a quotation needs.
    assert.deepEqual([...container.querySelectorAll('#specifications tbody tr')].map(tr => [tr.querySelector('th').textContent, tr.querySelector('td').textContent]),
      categories.flatMap(category => category.products.map(id => [products.find(p => p.id === id)[lang], category.specify[id]])), lang);
    assert.equal(container.querySelectorAll('form').length, 1);
    assert.ok(container.querySelector('#initiate-trade form'), 'the articles and the ?product= links land on it');
    // Goods outside the catalogue are the sourcing brand's.
    assert.deepEqual(hrefs('[data-final-cta] a'), [localizePath('/trade-solutions', lang)], lang);
    for (const img of container.querySelectorAll('img')) assert.ok(img.alt, img.src);
  }
});

test('a product group: its products, the documents, the published guides, the form, and the way to the other groups', async () => {
  for (const lang of ['en', 'vi']) {
    const categories = productCategories(lang);
    for (const category of categories) {
      const guide = id => `${lang === 'vi' ? '/vi/tin-tuc' : '/blog'}/${findArticle(id)?.slug[lang]}`;
      await render(lang, `/products/${category.id}`, h(CategoryView, { lang, id: category.id }));
      assert.deepEqual([...container.querySelectorAll('h1')].map(e => e.textContent), [category.title], category.id);
      assert.deepEqual(trail(), [lang === 'vi' ? 'Trang chủ' : 'Home', 'HMV Global AgriTrade', catalogueCopy(lang).name, category.name]);
      assert.deepEqual(hrefs('#products a'), category.products.map(id => localizePath(`/products/${id}`, lang)));
      for (const id of category.products) assert.ok(container.querySelector('#products').textContent.includes(category.specify[id]), id);
      assert.equal(container.querySelectorAll('#documents h3').length, 4);
      assert.equal(hrefs('#guides a').length, category.guides.length, category.id);
      assert.ok(hrefs('#guides a').every(href => href.startsWith(lang === 'vi' ? '/vi/tin-tuc/' : '/blog/')), guide(category.guides[0]));
      assert.equal(container.querySelectorAll('form').length, 1);
      assert.deepEqual(hrefs('#other-groups a'), CATEGORY_IDS.filter(id => id !== category.id).map(id => localizePath(`/products/${id}`, lang)));
    }
  }
});

test('a group links only the guides the content mode publishes', async () => {
  const { guides } = productCategories('en').find(category => category.id === 'fresh-fruit');
  await render('en', '/products/fresh-fruit', h(CategoryView, { lang: 'en', id: 'fresh-fruit' }));
  const [first] = hrefs('#guides a');
  await render('en', '/products/fresh-fruit', h(CategoryView, { lang: 'en', id: 'fresh-fruit', published: new Set([first.split('/').pop()]) }));
  assert.deepEqual(hrefs('#guides a'), [first]);
  assert.ok(guides.length > 1);
  // None published: no heading over an empty list.
  await render('en', '/products/fresh-fruit', h(CategoryView, { lang: 'en', id: 'fresh-fruit', published: new Set() }));
  assert.equal(container.querySelector('#guides'), null);
});
