import { test } from 'vitest';
import assert from 'node:assert/strict';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ArticleBody } from '@/features/articles/ArticleBody.jsx';

const render = (doc, lang = 'en') => renderToStaticMarkup(h(ArticleBody, { doc, lang }));
const paragraph = text => ({ type: 'paragraph', content: [{ type: 'text', text }] });

test('an article body without the market block renders as plain rich text; a CMS article without a body renders nothing', () => {
  assert.equal(render(null), '');
  assert.equal(render({ type: 'doc' }), '');
  assert.equal(render({ type: 'doc', content: [paragraph('Body')] }), '<p>Body</p>');
  assert.ok(!render({ type: 'doc', content: [paragraph('Body')] }).includes('<table'));
});

test('the table in each language: its own number format, the year-on-year wording, the caption and the origins', () => {
  const doc = { type: 'doc', content: [{ type: 'marketShares' }] };
  const vi = render(doc, 'vi');
  assert.ok(vi.includes('924.460') && vi.includes('43,39%') && vi.includes('+370,1% so với cùng kỳ') && vi.includes('Campuchia'));
  const zh = render(doc, 'zh-CN');
  assert.ok(zh.includes('924,460') && zh.includes('43.39%') && zh.includes('同比 -78.6%') && zh.includes('柬埔寨'));
  assert.match(zh, /<caption class="sr-only">2026年与2025年1—9月中国木薯干片进口量的来源份额/);
});

test('the market block is replaced by the share table, between the text before it and after it', () => {
  const html = render({ type: 'doc', content: [paragraph('Before'), { type: 'marketShares' }, paragraph('After')] });
  assert.ok(html.indexOf('<p>Before</p>') < html.indexOf('<table'));
  assert.ok(html.indexOf('</table>') < html.indexOf('<p>After</p>'));
  assert.equal(html.match(/<table/g).length, 1);
  // The table is the text alternative of the bars: caption, four column headers, the three origins and the total, with the
  // year-on-year change beneath each volume.
  assert.match(html, /<caption class="sr-only">Share of China’s dried cassava chips import volume/);
  assert.equal(html.match(/<th scope="col"/g).length, 4);
  assert.deepEqual(html.match(/[+-]\d+\.\d% YoY/g), ['+4.1% YoY', '-78.6% YoY', '+370.1% YoY', '-57.3% YoY']);
  // It fits every width, so nothing scrolls and no scroll region needs a keyboard stop.
  assert.doesNotMatch(html, /tabindex|overflow-x-auto|role="region"/);
  assert.equal(html.match(/<th scope="row"/g).length, 4);
  assert.equal(html.match(/aria-hidden="true"/g).length, 6);
  // The scale is the market's own: a bar's width is the share, so Vietnam's 2026 bar is 43.39% wide.
  assert.ok(html.includes('width:43.39%'));
});
