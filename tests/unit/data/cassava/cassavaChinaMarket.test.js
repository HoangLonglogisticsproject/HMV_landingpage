import { test } from 'vitest';
import assert from 'node:assert/strict';
import { ZH_CASSAVA_GUIDES, localizePath } from '@/i18n/routes.js';
import { articles, findArticle } from '@/data/articles/articles.js';
import { cassavaChina } from '@/data/cassava/cassavaChina.js';
import { cassavaChinaGuides } from '@/data/cassava/cassavaChinaGuides.js';
import { chinaChipImports as data, formatMarket, marketModule } from '@/data/cassava/cassavaChinaMarket.js';
import { cassavaKorea } from '@/data/cassava/cassavaKorea.js';
import { cassavaKoreaGuides } from '@/data/cassava/cassavaKoreaGuides.js';
import { productPages } from '@/data/productPages.js';

const page = productPages['dried-cassava-chips'];
const market = articles.find(a => a.id === 'cassava-market-2026');
const zhMarket = cassavaChinaGuides.items['china-import-market-2026'];
const text = value => JSON.stringify(value);
// The market update in each language, with the module of the page in that language.
const EDITIONS = [
  ['en', 'en', text(market.body.en), page.en.market],
  ['vi', 'vi', text(market.body.vi), page.vi.market],
  ['zh-CN', 'zh-CN', text([zhMarket.lead, zhMarket.data, zhMarket.sources, zhMarket.buyers]), cassavaChina.market],
];

// The table as the Ministry of Industry and Trade prints it ("Sắn lát (HS 07141020)", bulletin of 11 November 2026,
// p. 27), written out here apart from the data module: [volume in tonnes, volume change %, share 2025 %, share 2026 %].
const PRINTED = {
  total: [2130506, -57.3],
  vietnam: [924460, 4.1, 17.8, 43.39],
  thailand: [860506, -78.6, 80.42, 40.39],
  cambodia: [330039, 370.1, 1.41, 15.49],
};

test('the figures are the printed table of HS 07141020, January–September 2026', () => {
  assert.equal(data.hs, '07141020');
  assert.deepEqual(data.period, { from: '2026-01', to: '2026-09', compared: '2025-01/2025-09' });
  assert.deepEqual([data.total.tonnes, data.total.yoy], PRINTED.total);
  for (const { id, tonnes, yoy, share } of data.origins) assert.deepEqual([tonnes, yoy, ...share], PRINTED[id], id);
  // Selected origins only: the shares add up to less than the whole, the volumes to less than the total.
  const sum = pick => data.origins.reduce((n, o) => n + pick(o), 0);
  assert.ok(sum(o => o.share[0]) <= 100 && sum(o => o.share[1]) <= 100);
  assert.ok(sum(o => o.tonnes) < data.total.tonnes);
  // The shift the articles quote: Vietnam +25.59 points, Thailand -40.03.
  const [vietnam, thailand] = data.origins;
  assert.equal(Math.round((vietnam.share[1] - vietnam.share[0]) * 100) / 100, 25.59);
  assert.equal(Math.round((thailand.share[1] - thailand.share[0]) * 100) / 100, -40.03);
});

test('figures are formatted per language, written once', () => {
  const [en, vi, zh] = ['en', 'vi', 'zh-CN'].map(formatMarket);
  assert.deepEqual([en.tonnes(924460), vi.tonnes(924460), zh.tonnes(924460)], ['924,460', '924.460', '924,460']);
  assert.deepEqual([en.share(43.39), vi.share(43.39), en.share(17.8)], ['43.39%', '43,39%', '17.80%']);
  assert.deepEqual([en.change(4.1), en.change(-78.6), vi.change(370.1)], ['+4.1%', '-78.6%', '+370,1%']);
});

for (const [name, lang, body, module] of EDITIONS) {
  const fmt = formatMarket(lang);
  const [vietnam] = data.origins;
  test(`${name} market update: the headline figures, the product scope, the period and every original source`, () => {
    for (const figure of [fmt.share(vietnam.share[1]), fmt.share(vietnam.share[0]), fmt.share(data.origins[1].share[1]), fmt.share(data.origins[2].share[1])]) {
      assert.ok(body.includes(figure), `${name} ${figure}`);
    }
    assert.ok(body.includes(fmt.change(data.total.yoy).slice(1)), name);
    // The statistics are of dried cassava chips under HS 07141020, never starch or flour, and not HMV's own figures.
    assert.match(body, /HS 07141020/);
    assert.doesNotMatch(body, /110814|HS 071410(?!20)/);
    assert.match(body, /not HMV figures|không phải số liệu của HMV|并非 HMV 的数据|不是 HMV 的数据/);
    // Every original source is linked beside its claims, once each source list included.
    for (const { url } of Object.values(data.sources)) assert.ok(body.includes(url), `${name} ${url}`);
    // The module carries the same two headline figures as the update, with the period and the source's own link.
    assert.deepEqual(module.stats.slice(0, 2).map(([value]) => value), [fmt.share(vietnam.share[1]), `${fmt.tonnes(vietnam.tonnes)}${{ en: ' MT', vi: ' tấn', 'zh-CN': '吨' }[lang]}`]);
    assert.equal(module.source.href, data.sources.moit.url);
    assert.equal(module.tradeDeskSource, 'cassava_market_insights');
    assert.match(module.source.text, /HS 07141020/);
  });
}

test('the market module links to the update in its own language, a page that exists', () => {
  assert.equal(page.en.market.link.href, localizePath(`/blog/${market.slug.en}`, 'en'));
  assert.equal(page.vi.market.link.href, localizePath(`/blog/${market.slug.en}`, 'vi'));
  assert.equal(findArticle(market.slug.vi), market);
  assert.equal(cassavaChina.market.link.href, '/zh-cn/cassava-chips/china-import-market-2026');
  assert.ok(ZH_CASSAVA_GUIDES.includes('china-import-market-2026'));
  assert.equal(zhMarket.kind, 'market');
  // Another module is never the Korean market block.
  assert.equal(cassavaKorea.market.stats, undefined);
  assert.deepEqual(marketModule('en').stats.map(([, label]) => label), ['Vietnam’s share of China’s imports', 'China’s imports from Vietnam', 'Reporting period']);
});

// The product HMV supplies, as the owner confirmed it, in each language of the product pages: unpeeled, sun-dried,
// not mechanically dried, and not another product.
const IDENTITY = [
  ['en', page.en, [/unpeeled, sun-dried cassava chips/i, /peel retained/, /not mechanically dried/, /not cassava peel waste, peeled chips, starch, flour, pellets or fresh cassava/]],
  ['vi', page.vi, [/chưa bóc vỏ/, /phơi nắng tự nhiên/, /không sấy bằng máy/, /không phải vỏ sắn phế phẩm, sắn lát đã bóc vỏ, tinh bột, bột sắn, sắn viên hay sắn tươi/]],
  ['zh', cassavaChina, [/带皮木薯干片/, /自然日晒/, /不采用机械烘干/, /不是木薯皮废料，也不是去皮木薯片、淀粉、木薯粉、木薯颗粒或鲜木薯/]],
  ['ko', cassavaKorea, [/껍질을 제거하지 않고 햇볕에 자연 건조한 카사바 칩/, /기계 건조가 아니며/, /껍질 미제거 · 자연 일광 건조/, /카사바 껍질 폐기물, 껍질을 벗긴 칩, 전분, 가루, 펠릿 또는 생 카사바가 아닙니다/]],
];

for (const [lang, content, patterns] of IDENTITY) {
  test(`${lang} product pages state the confirmed product identity: the hero, the trust points, the first answer`, () => {
    const copy = text([content.hero, content.faq.items[0]]);
    for (const pattern of patterns) assert.match(copy, pattern, `${lang} ${pattern}`);
    // The first question is about the product itself, not a use case.
    assert.ok(content.faq.items[0].a.length > 80, lang);
  });
}

test('the public data quotes one analysis, by laboratory and month: no report or certificate number, no result of another report beside it', () => {
  const everything = text([page, cassavaChina, cassavaKorea, articles, cassavaChinaGuides, cassavaKoreaGuides]);
  // Identification numbers, the report and its images stay private: HMV Sales gives the detailed test analysis on request.
  assert.doesNotMatch(everything, /AGRIVIETNAM\d|\bAGL\d{6,}|-1836|-1700/);
  // That analysis' results stay whole, paired with its laboratory and month, and the market statistics never stand for a
  // sample result.
  assert.match(text(page.en.quality.source), /Intertek Vietnam analysis of a submitted sample, October 2026/);
  assert.equal(page.en.quality.rows[0][1], '71.1%');
  assert.doesNotMatch(text(market.body), /Intertek|71\.1|71,1/);
});

test('no public access to a laboratory document: a request for the detailed analysis opens the Trade Desk instead', () => {
  const labels = [page.en, page.vi, cassavaChina, cassavaKorea].map(content => content.quality.evidence.request.label);
  assert.deepEqual(labels, ['Request Product Quality Information', 'Yêu cầu thông tin chất lượng sản phẩm', '索取产品质量检测资料', '제품 품질 자료 요청']);
  for (const content of [page.en, page.vi, cassavaChina, cassavaKorea]) {
    const { evidence } = content.quality;
    // No viewer, report name, close or redaction note, and no document link in the data.
    assert.deepEqual(Object.keys(evidence).filter(key => ['view', 'close', 'redacted', 'name', 'pages'].includes(key)), []);
    assert.doesNotMatch(text(evidence), /\.pdf|\.webp|https?:/);
  }
});
