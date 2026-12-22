import { test } from 'vitest';
import assert from 'node:assert/strict';
import { cassavaChina as zh } from '@/data/cassava/cassavaChina.js';
import { productPages } from '@/data/productPages.js';
import { marketPercents } from '@/data/cassava/cassavaChinaMarket.js';

const en = productPages['dried-cassava-chips'].en;

test('the Chinese page shows the EN/VI evidence: no network figure (withheld until evidenced), the same Intertek results', () => {
  // The network volumes, a warehouse and customers' regions are not published until each is evidenced (claim register P1/P2).
  assert.deepEqual([zh.figures.items, en.figures.items], [[], []]);
  assert.doesNotMatch(JSON.stringify(zh.network), /广西|交付参考|工厂供应/);
  assert.equal(zh.quality.rows.length, en.quality.rows.length);
  zh.quality.rows.forEach(([, value], i) => assert.equal(value, en.quality.rows[i][1] === 'Not detected' ? '未检出' : en.quality.rows[i][1]));
  assert.deepEqual(zh.intertek.results, zh.quality.rows.slice(0, 2));
  // The laboratory and the month, never a report number.
  assert.equal(zh.intertek.report, 'Intertek 越南 · 2026年10月');
  assert.equal(en.intertek.report, 'Intertek Vietnam · October 2026');
  assert.match(zh.quality.source, /Intertek 越南对一份送检样品的分析，2026年10月。所列数值仅适用于该送检样品/);
  // The quality cards: starch, moisture, raw fiber and sand and silica, the table's own values and English names.
  const pick = [0, 1, 2, 4];
  assert.deepEqual(zh.quality.highlights.map(m => m.value), pick.map(i => zh.quality.rows[i][1]));
  assert.deepEqual(zh.quality.highlights.map(m => [m.label, m.en]), [['淀粉', 'Starch'], ['水分', 'Moisture'], ['粗纤维', 'Raw fiber'], ['砂和二氧化硅', 'Sand & silica']]);
});

test('no specification, guarantee or figure beyond the evidence', () => {
  const copy = JSON.stringify(zh);
  // Specification limits and ranges (e.g. "moisture ≤13%", "starch 60–70%") are not asserted anywhere.
  assert.doesNotMatch(copy, /[≤≥]|\d\s*[–~-]\s*\d+\s*%/);
  // Every percentage on the page is an Intertek sample result, or one of the China import statistics of the market module.
  const results = new Set([...en.quality.rows.map(([, v]) => v), ...marketPercents('zh-CN')]);
  for (const [p] of copy.matchAll(/<?\d[\d.,]*%/g)) assert.ok(results.has(p), p);
  // No volume is stated: the order's volume is the proposal's and the contract's.
  assert.equal(zh.figures.note, '您订单的供货量以双方确认的供应方案及合同为准。');
  assert.equal(zh.figures.short, zh.figures.note);
  assert.doesNotMatch(JSON.stringify({ figures: zh.figures, network: zh.network }), /吨\/月|集装箱\/月|供应网络能力/);
  assert.equal(zh.quality.note, '送检样品结果，仅作采购评估参考；实际供货规格以双方确认的供应方案及合同为准。');
  // No minimum order, price, stock, loading date or lead time is offered anywhere.
  assert.doesNotMatch(copy, /起订|最低订购|MOQ|现货|库存|报价|单价|美元|USD|交期|天内|周内/);
});

test('the section links: every section once, in page order; the header links a subset of them', () => {
  const ids = zh.sections.items.map(([id]) => id);
  assert.deepEqual(ids, ['overview', 'applications', 'supply-evidence', 'quality', 'capability', 'workflow', 'faq']);
  for (const [id] of zh.nav.items) assert.ok(ids.includes(id), id);
  // The FAQ's links point at sections of this page.
  for (const { link } of zh.faq.items.filter(item => item.link)) assert.ok(ids.includes(link[0].slice(1)), link[0]);
});

test('the hero states the owner-confirmed product: unpeeled, naturally sun-dried, not mechanically dried', () => {
  const { lead, trust } = zh.hero;
  assert.match(lead, /工业采购客户供应带皮木薯干片/);
  assert.match(lead, /带皮切片、自然日晒干燥的方式，不采用机械烘干/);
  assert.match(lead, /依托越南及柬埔寨的区域货源网络/);
  assert.ok(trust.includes('带皮切片 · 自然日晒'));
  // The product is sliced root: the FAQ's first answer says what it is not.
  assert.match(zh.faq.items[0].a, /不是木薯皮废料，也不是去皮木薯片、淀粉、木薯粉、木薯颗粒或鲜木薯/);
  assert.doesNotMatch(JSON.stringify(zh), /去皮木薯干|机械烘干的木薯|烘干木薯干/);
});

test('factories first in the applications; the network is stated in the hero and in the supply-network section', () => {
  assert.match(zh.network.text, /覆盖越南及柬埔寨/);
  assert.deepEqual(zh.applications.items.map(i => i.title), ['生物乙醇生产', '饲料原料', '淀粉加工']);
  // Feed: the buyer's formulation decides the use, never a claim that cassava replaces another raw material.
  assert.match(zh.applications.items[1].text, /取决于买方的配方设计与原料策略/);
  assert.doesNotMatch(JSON.stringify(zh), /替代|取代/);
});
