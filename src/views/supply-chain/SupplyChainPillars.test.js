// @vitest-environment jsdom
import { afterEach, beforeEach, test } from 'vitest';
import assert from 'node:assert/strict';
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { TestRouter } from '@/test/TestRouter';
import { products } from '@/data/hmv';
import { SupplyChainPillars } from './SupplyChainPillars.jsx';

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
const render = lang => act(() => root.render(h(TestRouter, null, h(SupplyChainPillars, { lang }))));
const texts = selector => [...container.querySelectorAll(selector)].map(e => e.textContent);

test('the three pillars, the jump links to them, and the logistics capacity, in both languages', async () => {
  for (const [lang, feature] of [['en', 'Cold Chain Requirements'], ['vi', 'Yêu Cầu Chuỗi Lạnh (Cold Chain)']]) {
    await render(lang);
    const pillars = [...container.querySelectorAll('section[id]')].map(s => s.id);
    assert.deepEqual(pillars, ['commodities', 'wind-energy', 'logistics-capacity'], lang);
    for (const id of pillars) assert.ok(container.querySelector(`.pillar-pill[href="#${id}"]`), `${lang} #${id}`);
    assert.deepEqual(texts('#commodities h3').slice(0, products.length), products.map(p => p[lang]), lang);
    assert.equal(texts('.logistics-feature-card h3').length, 4, lang);
    assert.equal(texts('.logistics-feature-card h3')[0], feature, lang);
    assert.ok(container.querySelector('#logistics-capacity .logistics-compliance-card .compliance-card-left'), lang);
  }
});

// The factual-accuracy corrections (PR #49): no guarantee, absolute control, fixed transit time, round-the-clock service or
// certification claim; the banner shows the leadership's experience, labelled as such, not the company's age.
test('the supply chain page states no guarantee, fixed transit time or certification, and labels the experience figures', async () => {
  for (const [lang, unsupported, label] of [
    ['en', /guarantee|100%|24\/7|24–35|Autonomous|full control|certified farming|GlobalGAP certification|FDA|dual-port/i, "Experience of HMV Global's leadership team, not the age of the company."],
    ['vi', /đảm bảo|bảo chứng|tuyệt đối|100%|24\/7|24–35|chứng nhận FDA|chứng nhận GlobalGAP|hai đầu/i, 'Kinh nghiệm của đội ngũ lãnh đạo HMV Global, không phải số năm hoạt động của công ty.'],
  ]) {
    await render(lang);
    assert.doesNotMatch(container.textContent, unsupported, lang);
    assert.equal(texts('.logistics-proof-banner .proof-metric strong').join(' | '), lang === 'en' ? '30 years | 25 years | 16 years' : '30 năm | 25 năm | 16 năm', lang);
    assert.equal(container.querySelector('.proof-note').textContent, label, lang);
  }
});
