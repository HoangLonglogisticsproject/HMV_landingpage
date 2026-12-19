import { test } from 'vitest';
import assert from 'node:assert/strict';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { quotationFacts, quotationRows } from '@/data/articles/quotationExample.js';
import { ArticleBody } from '@/features/articles/ArticleBody.jsx';
import { fromMarkdown, toDoc } from '@/features/articles/bundled.js';

const render = (doc, lang = 'en') => renderToStaticMarkup(h(ArticleBody, { doc, lang }));
const paragraph = text => ({ type: 'paragraph', content: [{ type: 'text', text }] });
const doc = (...content) => ({ type: 'doc', content });
const table = html => html.match(/<table[\s\S]*<\/table>/)[0];

test('a body without an embed renders as rich text, in one piece; a CMS article without a body renders nothing', () => {
  assert.equal(render(null), '');
  assert.equal(render({ type: 'doc' }), '');
  assert.equal(render(doc(paragraph('One'), paragraph('Two'))), '<p>One</p><p>Two</p>');
});

test('each embed stands where its block is, between the text before it and after it, in any number', () => {
  const html = render(doc(paragraph('Before'), { type: 'quotationExample' }, paragraph('Between'), { type: 'marketShares' }, paragraph('After')));
  const at = ['<p>Before</p>', 'Hypothetical comparison', '<p>Between</p>', 'Share of China', '<p>After</p>'].map(text => html.indexOf(text));
  assert.ok(at.every(i => i >= 0), at.join());
  assert.deepEqual(at, [...at].sort((a, b) => a - b));
  assert.equal(html.match(/<table/g).length, 2);
  // An embed at either end, or two in a row, leaves no empty part.
  assert.equal(render(doc({ type: 'quotationExample' }, { type: 'quotationExample' })).match(/<table/g).length, 2);
});

test('the checklist card stands where its block is, in the reader\'s language, and adds no table or extra heading level', () => {
  for (const [lang, title, button] of [['en', 'Agricultural Supplier Quotation Checklist', 'Download free checklist'], ['vi', 'Checklist so sánh báo giá nhà cung cấp nông sản', 'Tải checklist miễn phí']]) {
    const html = render(doc(paragraph('Before'), { type: 'resourceDownload' }, paragraph('After')), lang);
    const at = ['<p>Before</p>', `>${title}</h3>`, `${button}</a>`, '<p>After</p>'].map(text => html.indexOf(text));
    assert.ok(at.every(i => i >= 0), `${lang}: ${at.join()}`);
    assert.deepEqual(at, [...at].sort((a, b) => a - b), lang);
    assert.equal(html.match(/<aside\b/g).length, 1, lang);
    assert.equal(html.match(/<table/g), null, lang);
  }
  // An embed block of Markdown text is the node this view replaces, whatever else the body holds.
  assert.deepEqual(toDoc(fromMarkdown('Before\n\n::resource-download\n\nAfter')).content.map(node => node.type), ['paragraph', 'resourceDownload', 'paragraph']);
});

test('an unknown node type is no embed: RichText drops the wrapper and keeps the text', () => {
  assert.equal(render(doc({ type: 'unknownEmbed', content: [paragraph('Kept')] })), '<p>Kept</p>');
});

test('the quotation comparison in each language: a caption, semantic headings, the five rows and computed totals', () => {
  for (const [lang, caption, head, total, included, limits] of [
    ['en', 'Hypothetical comparison of two quotations, in USD per tonne', ['Item (USD/tonne, hypothetical)', 'A — FOB', 'B — CFR'], 'Total illustrated costs', 'Included', /All figures are fictional\. They are not HMV quotations, current commodity prices or market forecasts\. Taxes, post-port transport and unlisted costs are excluded: this is not a complete delivered-to-factory cost\./],
    ['vi', 'So sánh giả định giữa hai báo giá, tính bằng USD/tấn', ['Khoản mục (USD/tấn, giả định)', 'A — FOB', 'B — CFR'], 'Tổng các khoản chi phí minh họa', 'Đã gồm', /Mọi số liệu đều là giả định: không phải báo giá của HMV, không phải giá hàng hóa hiện hành và không phải dự báo thị trường\. Chưa gồm thuế, vận tải sau cảng và các khoản chi phí không được liệt kê/],
  ]) {
    const html = render(doc({ type: 'quotationExample' }), lang);
    const t = table(html);
    assert.ok(t.includes(`<caption`) && t.includes(caption), lang);
    assert.deepEqual([...t.matchAll(/<th scope="col"[^>]*>([^<]+)</g)].map(m => m[1]), head, lang);
    // A row header and two figures per row; the freight of B is included in its price, said in words, not as a zero.
    assert.equal(t.match(/<th scope="row"/g).length, quotationRows.length + 1, lang);
    assert.equal(t.match(/<td/g).length, (quotationRows.length + 1) * 2, lang);
    assert.ok(t.includes(`>${included}</td>`) && t.includes(total), lang);
    assert.match(html, limits, lang);
    // Figures right-aligned in tabular numerals; the totals are the sums of the rows (the same data the article's sentences read).
    assert.ok(t.includes('text-right tabular-nums'), lang);
    assert.ok(t.includes(`>${quotationFacts.totalA}</td>`) && t.includes(`>${quotationFacts.totalB}</td>`), lang);
    assert.equal(html.match(/<h[1-6]/g), null, `${lang}: the comparison adds no heading to the article outline`);
  }
});

test("the figures: totals 262 and 260, a 25 gap that reverses to 2, 257 without A's assumed inspection costs, and 257 against 259 without either's", () => {
  assert.deepEqual(quotationFacts, { gap: 25, totalA: 262, totalB: 260, difference: 2, alternativeA: 257, alternativeDifference: 3, inspectionA: 5, inspectionB: 1, alternativeB: 259, alternativeBothDifference: 2 });
  assert.deepEqual(quotationRows.map(row => [row.id, row.a, row.b]), [['price', 230, 255], ['freight', 22, null], ['insurance', 1, 1], ['payment', 4, 3], ['inspection', 5, 1]]);
});

test('an embed block of Markdown text becomes the node that ArticleBody replaces', () => {
  const blocks = fromMarkdown('Before\n\n::quotation-example\n\nAfter');
  assert.deepEqual(blocks, [['p', 'Before'], ['quotation-example'], ['p', 'After']]);
  assert.deepEqual(toDoc(blocks).content.map(node => node.type), ['paragraph', 'quotationExample', 'paragraph']);
  assert.match(render(toDoc(blocks)), /<p>Before<\/p><div[^>]*>[\s\S]*<table[\s\S]*<\/table>[\s\S]*<\/div><p>After<\/p>/);
});
