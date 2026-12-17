// @vitest-environment jsdom
import { afterEach, beforeEach, test } from 'vitest';
import assert from 'node:assert/strict';
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { TestRouter } from '../../../support/TestRouter';
import { products } from '@/data/hmv';
import { SupplyChainPillars } from '@/views/supply-chain/SupplyChainPillars.jsx';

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
  for (const [lang, feature] of [['en', 'Cold Chain Requirements'], ['vi', 'Yêu cầu chuỗi lạnh']]) {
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

// Natural Vietnamese capitalization (PR #50): sentence case, "và" for "&" in a heading, no English gloss in a heading; the
// uppercase eyebrows, the acronyms and the proper nouns stay.
test('the Vietnamese headings and buttons are in sentence case', async () => {
  await render('vi');
  assert.deepEqual(texts('.logistics-feature-card h3'), ['Yêu cầu chuỗi lạnh', 'Thủ tục hải quan và chứng từ xuất khẩu', 'Hoạch định vận tải biển quốc tế', 'Một đầu mối điều phối khép kín']);
  assert.deepEqual(texts('.pillar-anchor-links .pillar-pill').slice(0, 3), ['Nông sản xuất khẩu ', 'Dự án điện gió ', 'Vận hành logistics ']);
  assert.deepEqual(texts('.supply-pillars-wrapper h2'), ['Năng lực vùng trồng và nông sản xuất khẩu', 'Dự án điện gió và chuyển đổi năng lượng xanh', 'Năng lực vận hành logistics khép kín']);
  assert.deepEqual(texts('.wind-point h4'), ['Chuỗi cung ứng hạ tầng và cấu kiện tuabin', 'Cam kết Net Zero và giảm dấu chân carbon', 'Vận chuyển thiết bị siêu trường siêu trọng']);
  assert.deepEqual(texts('.pillar-wind-actions a, #logistics-capacity > div > div:last-child a'), ['Trao đổi về dự án điện gió', 'Xem tiêu chuẩn thực tế đóng gói và đóng container']);
  // The eyebrows stay uppercase.
  assert.deepEqual(texts('.pillar-badge span'), ['MẢNG KINH DOANH CHÍNH · NÔNG NGHIỆP', 'MẢNG KINH DOANH CHÍNH · NĂNG LƯỢNG TÁI TẠO', 'NĂNG LỰC VẬN HÀNH PHỤ TRỢ · TOÀN DIỆN']);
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
