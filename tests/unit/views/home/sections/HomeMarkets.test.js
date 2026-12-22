// @vitest-environment jsdom
import { afterEach, beforeEach, test } from 'vitest';
import assert from 'node:assert/strict';
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { TestRouter } from '../../../../support/TestRouter';
import { BusinessLines } from '@/views/home/sections/BusinessLines.jsx';
import { GlobalReach } from '@/views/home/sections/GlobalReach.jsx';
import { corridorPath } from '@/data/ecosystem/architecture';
import { ecosystem } from '@/data/ecosystem/ecosystem';
import { localizePath } from '@/i18n/routes';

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
const render = (Section, lang) => act(() => root.render(h(TestRouter, { path: lang === 'vi' ? '/vi' : '/' }, h(Section, { lang }))));

// The homepage's markets section is HMV's three trade corridors (the map of target markets and its transit times are
// gone: routes and timings are confirmed for each shipment).
test('the three corridors, each a card with its page link named after the corridor; the one in development says so', async () => {
  for (const lang of ['en', 'vi']) {
    await render(GlobalReach, lang);
    const { corridors, labels } = ecosystem(lang);
    const section = container.querySelector('section.global-reach');
    assert.equal(section.getAttribute('aria-labelledby'), 'corridors-home-title');
    assert.equal(container.querySelector('#corridors-home-title').tagName, 'H2');
    const cards = [...section.querySelectorAll('li')];
    assert.deepEqual(cards.map(li => li.querySelector('h3').textContent), corridors.map(c => c.name), lang);
    for (const [i, li] of cards.entries()) {
      const link = li.querySelector('a');
      assert.equal(link.getAttribute('href'), localizePath(corridorPath(corridors[i].id), lang), lang);
      assert.equal(link.textContent, `${labels.more}: ${corridors[i].name}`, lang);
      assert.equal(li.querySelector('[data-status="proposed"]')?.textContent, corridors[i].status ? labels.proposed : undefined, lang);
    }
    assert.equal(section.querySelectorAll('[data-status="proposed"]').length, 1, lang);
    assert.doesNotMatch(section.textContent, /\d+\s*[–-]\s*\d+\s*(days|ngày)|Europe|USA|châu Âu|Hoa Kỳ\./, lang);
  }
});

// What HMV Global does, on the homepage: its three business lines, each to its own page, and the integrated supply chain
// as the capability that connects them (not a fourth line).
test('business lines: the three lines to their pages, then the supply chain capability to its page', async () => {
  for (const [lang, prefix, names] of [
    ['en', '', ['Agricultural Trade', 'Sourcing & International Trade', 'Logistics Services']],
    ['vi', '/vi', ['Thương mại nông sản', 'Tìm nguồn & Thương mại quốc tế', 'Dịch vụ logistics']],
  ]) {
    await render(BusinessLines, lang);
    const section = container.querySelector('section[aria-labelledby="business-lines-home-title"]');
    assert.deepEqual([...section.querySelectorAll('li h3')].map(e => e.textContent), names, lang);
    assert.deepEqual([...section.querySelectorAll('a')].map(a => a.getAttribute('href')),
      ['/ecosystem/agri-trade', '/trade-solutions', '/logistics', '/supply-chain'].map(path => `${prefix}${path}`), lang);
    assert.equal(section.querySelectorAll('li').length, 3, lang);
  }
});
