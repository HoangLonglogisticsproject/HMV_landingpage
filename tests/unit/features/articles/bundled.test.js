import { test } from 'vitest';
import assert from 'node:assert/strict';
import { fromMarkdown, toDoc } from '@/features/articles/bundled.js';

const inline = text => toDoc([['p', text]]).content[0].content;
const link = (text, href) => ({ type: 'text', text, marks: [{ type: 'link', attrs: { href } }] });

test('bundled copy: `[text](path)` becomes a link mark, in paragraphs and list items; anything else stays text', () => {
  assert.deepEqual(inline('See [the page](/products/x#quality) first.'), [{ type: 'text', text: 'See ' }, link('the page', '/products/x#quality'), { type: 'text', text: ' first.' }]);
  assert.deepEqual(inline('[a](/a)[b](/b)'), [link('a', '/a'), link('b', '/b')]);
  for (const text of ['plain', 'no [link] here', 'cut [off](/x', 'only ] and ) and ](']) assert.deepEqual(inline(text), [{ type: 'text', text }], text);
  const [item] = toDoc([['ul', [['Bold:', 'see [it](/y).']]]]).content[0].content;
  assert.deepEqual(item.content[0].content, [{ type: 'text', text: 'Bold:', marks: [{ type: 'bold' }] }, { type: 'text', text: ' see ' }, link('it', '/y'), { type: 'text', text: '.' }]);
});

test('bundled copy: an ordered list, and list items that are plain text or a bold lead and text', () => {
  const [ol, ul] = toDoc([['ol', ['one [x](/x)', ['Two:', 'text']]], ['ul', ['plain']]]).content;
  assert.deepEqual([ol.type, ol.content.length, ul.type], ['orderedList', 2, 'bulletList']);
  assert.deepEqual(ol.content[0].content[0].content, [{ type: 'text', text: 'one ' }, link('x', '/x')]);
  assert.deepEqual(ol.content[1].content[0].content, [{ type: 'text', text: 'Two:', marks: [{ type: 'bold' }] }, { type: 'text', text: ' text' }]);
  assert.deepEqual(ul.content[0].content[0].content, [{ type: 'text', text: 'plain' }]);
});

const bold = text => ({ type: 'text', text, marks: [{ type: 'bold' }] });
const italic = text => ({ type: 'text', text, marks: [{ type: 'italic' }] });

test('bundled copy: `**bold**` and `*italic*` anywhere in a paragraph, a link inside them kept; a lone or unclosed mark stays text', () => {
  assert.deepEqual(inline('**1. Point.** Text.'), [bold('1. Point.'), { type: 'text', text: ' Text.' }]);
  assert.deepEqual(inline('*Ask: is it written down?*'), [italic('Ask: is it written down?')]);
  assert.deepEqual(inline('a **b** and *c* and [d](/e)'), [{ type: 'text', text: 'a ' }, bold('b'), { type: 'text', text: ' and ' }, italic('c'), { type: 'text', text: ' and ' }, link('d', '/e')]);
  // A link inside emphasis keeps both marks, the link first (RichText wraps the link in the emphasis).
  assert.deepEqual(inline('*see [the page](/p)*'), [italic('see '), { type: 'text', text: 'the page', marks: [{ type: 'link', attrs: { href: '/p' } }, { type: 'italic' }] }]);
  for (const text of ['2 * 3 * 4', '**unclosed bold', '*unclosed', 'a * b', '** **', '**', '*', 'a [b] c', '(x [no close', 'a [b] c [d]']) {
    assert.deepEqual(inline(text), [{ type: 'text', text }], text);
  }
  // A stray bracket before a real link is not part of it.
  assert.deepEqual(inline('a [b] c [d](/e)'), [{ type: 'text', text: 'a [b] c ' }, link('d', '/e')]);
});

test('bundled copy as Markdown text: ### headings, "> " quotes, and a "::name" line as an embed (only the known ones)', () => {
  assert.deepEqual(fromMarkdown('### Group 1\n\n> *Ask: why?*\n\n::quotation-example\n\n::market\n\n::resource-download\n\n::unknown\n\n::quotation-example\nmore'), [
    ['h3', 'Group 1'],
    ['quote', '*Ask: why?*'],
    ['quotation-example'],
    ['market'],
    ['resource-download'],
    ['p', '::unknown'],
    ['p', '::quotation-example more'],
  ]);
  const doc = toDoc([['h3', 'Group'], ['quote', '*Ask: why?*'], ['quotation-example'], ['market'], ['resource-download']]);
  assert.deepEqual(doc.content, [
    { type: 'heading', attrs: { level: 3 }, content: [{ type: 'text', text: 'Group' }] },
    { type: 'blockquote', content: [{ type: 'paragraph', content: [italic('Ask: why?')] }] },
    { type: 'quotationExample' },
    { type: 'marketShares' },
    { type: 'resourceDownload' },
  ]);
  // A tag every object inherits is no embed.
  assert.deepEqual(toDoc([['constructor', 'text']]).content, [{ type: 'paragraph', content: [{ type: 'text', text: 'text' }] }]);
});

test('bundled copy written as Markdown text: headings, paragraphs over several lines, lists with bold leads, links kept', () => {
  const text = `
    First line
    continues [here](/x).

    ## A heading

    1. **Lead:** with [a link](/y).
    2. Plain item.

    - **Lead** text
    - **unclosed bold
  `;
  assert.deepEqual(fromMarkdown(text), [
    ['p', 'First line continues [here](/x).'],
    ['h2', 'A heading'],
    ['ol', [['Lead:', 'with [a link](/y).'], 'Plain item.']],
    ['ul', [['Lead', 'text'], '**unclosed bold']],
  ]);
  assert.deepEqual(fromMarkdown(''), []);
});
