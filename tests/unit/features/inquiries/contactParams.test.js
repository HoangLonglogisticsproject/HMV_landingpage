// @vitest-environment jsdom
import { afterEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { contactSelection, pageBefore } from '@/features/inquiries/contactParams.js';

const opens = (query, before) => contactSelection(new URLSearchParams(query), before);
const visited = (urls, index = urls.length - 1) => vi.stubGlobal('navigation', { currentEntry: { index }, entries: () => urls.map(url => ({ url: url && new URL(url, location.origin).href })) });
afterEach(() => vi.unstubAllGlobals());

test('the page before chooses only what its subject is, and the link always wins', () => {
  assert.deepEqual(opens('', '/products/bananas'), { lane: 'agriculture', product: 'bananas', fromPage: true });
  assert.equal(opens('', '/products/passion-fruit/retail').product, 'passion-fruit');
  assert.equal(opens('', '/ecosystem/commerce-network').lane, 'fulfillment');
  assert.equal(opens('', '/trade-solutions').lane, 'sourcing');
  for (const page of ['/logistics', '/supply-chain']) assert.equal(opens('', page).lane, 'logistics');
  for (const page of ['', '/', '/about', '/products/fresh-fruit', '/products/constructor', '/constructor']) assert.deepEqual(opens('', page), { lane: 'agriculture', product: undefined, fromPage: false }, page);
  assert.deepEqual(opens('service=sourcing', '/products/bananas'), { lane: 'sourcing', product: undefined });
  assert.deepEqual(opens('product=unknown', '/products/bananas'), { lane: 'agriculture', product: undefined });
});

test('a freight link’s choices: ids of the two lists only, and for the logistics service only', () => {
  assert.deepEqual(opens('service=logistics&need=air&market=korea'), { lane: 'logistics', product: undefined, need: 'air', market: 'korea' });
  assert.deepEqual(opens('service=logistics&from=home'), { lane: 'logistics', product: undefined, from: 'home' });
  assert.deepEqual(opens('service=logistics&from=ann%40example.com'), { lane: 'logistics', product: undefined });
  assert.deepEqual(opens('service=logistics&need=Air%20freight&market=toString'), { lane: 'logistics', product: undefined });
  assert.deepEqual(opens('service=sourcing&need=air&market=korea'), { lane: 'sourcing', product: undefined });
  assert.deepEqual(opens('product=bananas&service=logistics&need=air'), { lane: 'agriculture', product: 'bananas' });
});

test('the page before: the last of this tab that is not the Contact page, in either language, whether the router has moved yet or not', () => {
  assert.equal(pageBefore(), '', 'a browser without the Navigation API');
  visited(['/', '/vi/san-pham/san-lat-kho', '/vi/contact']);
  assert.equal(pageBefore(), '/products/dried-cassava-chips');
  visited(['/', '/trade-solutions']);
  assert.equal(pageBefore(), '/trade-solutions');
  visited(['/logistics', '/vi/contact', '/contact?x=1']);
  assert.equal(pageBefore(), '/logistics');
  visited(['/about', '/contact', '/logistics'], 1);
  assert.equal(pageBefore(), '/about', 'a page ahead in the history is not one the buyer comes from');
  for (const urls of [['/contact'], [null, '/contact'], ['https://example.com/products/bananas', '/contact']]) {
    visited(urls);
    assert.equal(pageBefore(), '');
  }
});
