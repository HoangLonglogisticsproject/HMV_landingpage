import { test } from 'vitest';
import assert from 'node:assert/strict';
import { articles } from '@/data/articles/articles.js';
import { products } from '@/data/hmv.js';
import { CATEGORY_IDS, catalogueCopy, categoryOf, productCategories } from '@/data/productCategories.js';
import { productPages } from '@/data/productPages.js';
import { claimsIn } from '@/data/unsupportedClaims.js';
import { CATEGORY_SLUG_VI } from '@/i18n/routes.js';

const shape = value => {
  if (Array.isArray(value)) return value.map(shape);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, shape(entry)]));
  return typeof value;
};
const texts = value => (typeof value === 'string' ? [value] : Object.values(value ?? {}).flatMap(texts));

test('every product of the catalogue is in exactly one group, and every group has its page', () => {
  assert.deepEqual(CATEGORY_IDS, Object.keys(CATEGORY_SLUG_VI));
  const grouped = productCategories('en').flatMap(category => category.products);
  assert.deepEqual([...grouped].sort((a, b) => a.localeCompare(b)), products.map(p => p.id).sort((a, b) => a.localeCompare(b)));
  for (const category of productCategories('en')) for (const id of category.products) assert.equal(categoryOf(id), category.id);
  assert.equal(categoryOf('constructor'), undefined);
});

test('a group says what to specify for each of its products, opens the page of each product without its own, and names existing guides', () => {
  const known = new Set(articles.map(article => article.id));
  for (const lang of ['en', 'vi']) {
    for (const category of productCategories(lang)) {
      assert.deepEqual(Object.keys(category.specify), category.products, category.id);
      assert.deepEqual(Object.keys(category.leads), category.products.filter(id => id !== 'passion-fruit' && !productPages[id]?.procurement), category.id);
      assert.equal(category.documents.length, 4, category.id);
      assert.ok(category.guides.length >= 2 && category.guides.every(id => known.has(id)), category.id);
    }
  }
});

test('the copy: the same in both languages, complete, and without a claim HMV cannot document', () => {
  assert.deepEqual(shape(productCategories('vi')), shape(productCategories('en')));
  assert.deepEqual(shape(catalogueCopy('vi')), shape(catalogueCopy('en')));
  for (const lang of ['en', 'vi']) {
    const all = texts([productCategories(lang), catalogueCopy(lang)]);
    assert.ok(all.every(text => text.trim()), lang);
    assert.deepEqual(claimsIn(all.join('\n')), [], lang);
    // No limit, percentage, price or quantity: they are agreed for the lot and the destination.
    assert.doesNotMatch(all.join('\n'), /\d\s?(%|mg|kg|ppm|MT|USD|tấn|tons?\b)/, lang);
  }
});
