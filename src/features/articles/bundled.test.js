import { test } from 'vitest';
import assert from 'node:assert/strict';
import { fromMarkdown, toDoc } from './bundled.js';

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
