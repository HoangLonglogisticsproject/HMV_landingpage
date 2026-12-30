import { test } from 'vitest';
import assert from 'node:assert/strict';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TestRouter } from '../../../support/TestRouter.jsx';
import { Breadcrumbs } from '@/components/common/Breadcrumbs.jsx';

const html = (lang, trail) => renderToStaticMarkup(h(TestRouter, { path: lang === 'vi' ? '/vi' : '/' }, h(Breadcrumbs, { lang, trail })));
const data = markup => JSON.parse(markup.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);

test('the trail: from the home page, every step a link in the page\'s language but the last, which is the page itself', () => {
  const trail = [{ name: 'HMV Global AgriTrade', path: '/ecosystem/agri-trade' }, { name: 'Sản phẩm', path: '/ecosystem/agri-trade/products' }, { name: 'Chuối Cavendish', path: '/products/bananas' }];
  const markup = html('vi', trail);
  assert.match(markup, /^<nav aria-label="Đường dẫn trang"/);
  assert.deepEqual([...markup.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([^<]+)</g)].map(m => [m[1], m[2]]), [['/vi', 'Trang chủ'], ['/vi/ecosystem/agri-trade', 'HMV Global AgriTrade'], ['/vi/ecosystem/agri-trade/products', 'Sản phẩm']]);
  assert.match(markup, /<span aria-current="page"[^>]*>Chuối Cavendish<\/span>/);
  // The same steps for search engines, as absolute URLs.
  assert.deepEqual(data(markup).itemListElement.map(({ position, name, item }) => [position, name, item]), [
    [1, 'Trang chủ', 'https://www.hmv-global.com/vi'], [2, 'HMV Global AgriTrade', 'https://www.hmv-global.com/vi/ecosystem/agri-trade'],
    [3, 'Sản phẩm', 'https://www.hmv-global.com/vi/ecosystem/agri-trade/products'], [4, 'Chuối Cavendish', 'https://www.hmv-global.com/vi/san-pham/chuoi-cavendish'],
  ]);
});

test('a title from outside cannot close the structured data', () => {
  const markup = html('en', [{ name: 'A </script><b>x</b>', path: '/blog/x' }]);
  assert.equal(markup.match(/<\/script>/g).length, 1);
  assert.equal(data(markup).itemListElement[1].name, 'A </script><b>x</b>');
});
