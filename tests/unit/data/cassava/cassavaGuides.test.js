import { test } from 'vitest';
import assert from 'node:assert/strict';
import { KO_CASSAVA_GUIDES, ZH_CASSAVA_GUIDES } from '@/i18n/routes.js';
import { articles } from '@/data/articles/articles.js';
import { cassavaChina } from '@/data/cassava/cassavaChina.js';
import { cassavaChinaGuides } from '@/data/cassava/cassavaChinaGuides.js';
import { chinaChipImports, marketPercents } from '@/data/cassava/cassavaChinaMarket.js';
import { cassavaKorea } from '@/data/cassava/cassavaKorea.js';
import { cassavaKoreaGuides } from '@/data/cassava/cassavaKoreaGuides.js';
import { cassavaDossier } from '@/data/cassava/cassavaDossier.js';

// The dried cassava chips guides: the EN/VI HMV Insights articles (data/articles/articles.js), the Chinese guides
// (data/cassava/cassavaChinaGuides.js) and the Korean guides (data/cassava/cassavaKoreaGuides.js). Their claims are the cassava page's,
// and each one leads back to it.
const cassavaArticles = articles.filter(a => a.product === 'dried-cassava-chips');
const zhGuides = Object.entries(cassavaChinaGuides.items);
const koGuides = Object.entries(cassavaKoreaGuides.items);
const text = blocks => JSON.stringify(blocks);
const linksIn = blocks => [...text(blocks).matchAll(/\]\(([^)]+)\)/g)].map(m => m[1]);
// What the guides may not claim, in any of their languages: certification, accreditation or guarantees, every shipment
// tested, a minimum order, stock, prices or lead times.
const CLAIMS = new RegExp([
  'certif|guarant|accredit|every (shipment|lot) (is )?test|MOQ|minimum order|in stock|USD|US\\$|lead time',
  '认证|认可|担保|保证|起订|最低订购|现货|库存|报价|单价|美元|交期|天内|周内',
  'chứng nhận|bảo đảm|đảm bảo|tồn kho|đơn hàng tối thiểu',
  '인증|보증|보장|공인|최소 주문|재고|견적|단가|가격|납기|리드타임|달러',
].join('|'), 'i');

test('the Chinese guides are the routes the site serves, each with its own Trade Desk source', () => {
  assert.deepEqual(Object.keys(cassavaChinaGuides.items), ZH_CASSAVA_GUIDES);
  assert.deepEqual(zhGuides.map(([, g]) => g.source), ['zh_procurement_guide', 'zh_quality_guide', 'zh_ethanol_guide', 'cassava_market_2026_zh']);
  for (const [slug, g] of zhGuides) {
    assert.match(g.published, /^\d{4}-\d{2}-\d{2}$/, slug);
    // Never the supplier keyword of the procurement page they link to.
    assert.doesNotMatch(g.seo.title + g.h1, /供应商/, slug);
    if (g.kind === 'market') {
      assert.ok(g.data.length && g.buyers.length, slug);
      // A source is dated to the day, or to the month when it states no day.
      for (const s of g.sources) assert.ok(s.publisher && s.title && s.url.startsWith('https://') && /^\d{4}-\d{2}(-\d{2})?$/.test(s.date), slug);
    }
  }
});

test('the Korean guides are the routes the site serves, each with its own Trade Desk source; none is a market update', () => {
  assert.deepEqual(Object.keys(cassavaKoreaGuides.items), KO_CASSAVA_GUIDES);
  assert.deepEqual(koGuides.map(([, g]) => g.source), ['ko_procurement_guide', 'ko_quality_guide', 'ko_ethanol_guide']);
  for (const [slug, g] of koGuides) {
    assert.equal(g.kind, 'guide', slug);
    assert.match(g.published, /^\d{4}-\d{2}-\d{2}$/, slug);
  }
  assert.deepEqual(koGuides.map(([, g]) => g.h1), ['산업용 타피오카 칩 구매 가이드', '타피오카 칩 품질 확인 가이드', '에탄올 생산용 타피오카 칩 구매 시 확인할 사항']);
});

test('the EN/VI cassava articles open the Trade Desk with their own source per language', () => {
  assert.deepEqual(cassavaArticles.map(a => a.tradeDesk), [
    { en: 'cassava_market_2026_en', vi: 'cassava_market_2026_vi' },
    { en: 'en_import_guide', vi: 'vi_import_guide' },
    { en: 'en_ethanol_guide', vi: 'vi_ethanol_guide' },
    { en: 'en_quality_guide', vi: 'vi_quality_guide' },
  ]);
  const sources = [...cassavaArticles.flatMap(a => Object.values(a.tradeDesk)), ...zhGuides.map(([, g]) => g.source), ...koGuides.map(([, g]) => g.source)];
  assert.equal(new Set(sources).size, sources.length);
  // Never the supplier keyword of the product page.
  for (const a of cassavaArticles) {
    assert.doesNotMatch(a.title.en + a.description.en + a.slug.en, /supplier/i, a.id);
    assert.doesNotMatch(a.title.vi + a.description.vi, /nhà cung cấp/i, a.id);
  }
});

test('the import guide: its slugs, titles and the cassava page it supports', () => {
  const guide = cassavaArticles.find(a => a.id === 'cassava-import-guide');
  assert.deepEqual(guide.slug, { en: 'importing-dried-cassava-chips-from-vietnam', vi: 'huong-dan-nhap-khau-san-lat-kho-tu-viet-nam' });
  assert.equal(guide.title.en, 'Importing Dried Cassava Chips from Vietnam: A Buyer’s Procurement Guide');
  assert.equal(guide.title.vi, 'Hướng dẫn buyer nhập sắn lát khô từ Việt Nam');
  // The nine points of the brief, in order, in both languages.
  for (const lang of ['en', 'vi']) {
    assert.equal(guide.body[lang].filter(([tag]) => tag === 'h2').length, 9, lang);
    assert.equal(guide.body[lang].at(-1)[0], 'p', lang);
  }
});

// A market update's blocks: its data, then HMV's reading.
const blocksOf = g => g.body ?? [...g.data, ...g.buyers];
const SOURCE_URLS = Object.values(chinaChipImports.sources).map(s => s.url);

test('every guide links back to the cassava page in its language, and to nothing outside the site but its sources', () => {
  for (const a of cassavaArticles) {
    assert.ok(linksIn(a.body.en).includes('/products/dried-cassava-chips'), a.id);
    assert.ok(linksIn(a.body.vi).includes('/vi/san-pham/san-lat-kho'), a.id);
    for (const href of [...linksIn(a.body.en), ...linksIn(a.body.vi)]) {
      // The market update names its original sources (data/cassava/cassavaChinaMarket.js); no other guide leaves the site.
      if (a.id === 'cassava-market-2026' && SOURCE_URLS.includes(href)) continue;
      assert.match(href, /^\/(?!\/)/, href);
    }
  }
  for (const [slug, g] of zhGuides) {
    const links = linksIn(blocksOf(g));
    assert.ok(links.includes('/zh-cn/cassava-chips') || links.some(h => h.startsWith('/zh-cn/cassava-chips#')), slug);
    for (const href of links) assert.match(href, /^\/zh-cn\/cassava-chips(\/[a-z-]+|#[a-z-]+)?$/, href);
  }
  for (const [slug, g] of koGuides) {
    // The page itself, not only its sections; the guides and the market page are the only other Korean links.
    assert.ok(linksIn(g.body).includes('/ko/tapioca-chips'), slug);
    for (const href of linksIn(g.body)) assert.match(href, /^\/ko\/tapioca-(chips(\/[a-z-]+|#[a-z-]+)?|market)$/, href);
    assert.ok(!linksIn(g.body).includes(`/ko/tapioca-chips/${slug}`), `${slug} does not link to itself`);
  }
});

test('the Korean quality guide leads with the quality section of the page; the market page is linked, never replaced', () => {
  assert.equal(linksIn(cassavaKoreaGuides.items['quality-guide'].body)[0], '/ko/tapioca-chips#quality');
  assert.ok(linksIn(cassavaKoreaGuides.items['procurement-guide'].body).includes('/ko/tapioca-market'));
  assert.deepEqual(cassavaKoreaGuides.copy.links.map(([href]) => href), ['/ko/tapioca-market']);
  assert.deepEqual(cassavaKorea.guides.items.map(g => g.href), KO_CASSAVA_GUIDES.map(slug => `/ko/tapioca-chips/${slug}`));
});

test('no claim beyond the evidence; every percentage is an Intertek sample result, or a market statistic of the market update', () => {
  const copies = [
    ['en', 'en', cassavaArticles.map(a => [a.title.en, a.description.en, a.body.en])],
    ['vi', 'vi', cassavaArticles.map(a => [a.title.vi, a.description.vi, a.body.vi])],
    ['zh', 'zh-CN', zhGuides.map(([, g]) => [g.seo, g.h1, g.lead, blocksOf(g)])],
    ['ko', 'ko', koGuides.map(([, g]) => [g.seo, g.h1, g.lead, g.body])],
  ];
  for (const [lang, marketLang, copy] of copies) {
    // Without the addresses of the sources, whose percent-encoding ("%20") is not a percentage.
    const all = text(copy).replaceAll(/https?:[^)"\s]+/g, '');
    assert.doesNotMatch(all, CLAIMS, lang);
    assert.doesNotMatch(all, /[≤≥]|\d\s*[–~-]\s*\d+\s*%/, lang);
    // The sample results of the cassava page, plus the China import statistics (data/cassava/cassavaChinaMarket.js) that only the
    // market update quotes: there they are national trade figures, written once and formatted per language.
    const results = new Set([...cassavaDossier(lang).results.map(([, v]) => v), ...(lang === 'ko' ? [] : marketPercents(marketLang))]);
    for (const [p] of all.matchAll(/\d[\d.,]*%/g)) assert.ok(results.has(p), `${lang} ${p}`);
  }
  // The Korean guides keep the page's term and its audience: 타피오카 칩, manufacturers; no trader positioning. 카사바 칩
  // appears only in the owner-confirmed description of the product, which gives 타피오카 칩 beside it.
  const ko = text(koGuides.map(([, g]) => g)).replaceAll('햇볕에 자연 건조한 카사바 칩(타피오카 칩)', '');
  assert.doesNotMatch(ko, /카사바 칩|무역상|트레이더|중개상/);
});

test('the market update states only what its statistics support', () => {
  const market = text([cassavaArticles.find(a => a.id === 'cassava-market-2026').body, zhGuides.find(([, g]) => g.kind === 'market')[1]]);
  // National trade statistics of dried cassava chips, not HMV's performance, a boom or an exhausted competitor.
  assert.doesNotMatch(market, /market share of HMV|HMV’s share|largest supplier|boom|bùng nổ|thị phần của HMV|HMV 的市场份额|需求激增|停止出口|无法供货/i);
  // The share table stands once in each language, where the prose introduces it.
  const { body } = cassavaArticles.find(a => a.id === 'cassava-market-2026');
  for (const lang of ['en', 'vi']) assert.equal(body[lang].filter(([tag]) => tag === 'market').length, 1, lang);
});

test('the Chinese commercial support: what it covers, without times or promises; the page links every guide', () => {
  const { support, guides } = cassavaChina;
  assert.equal(support.title, '中文商务支持');
  assert.deepEqual(support.items, ['产品规格', '月度采购量', '目的地', '商务条款', '订单跟进']);
  assert.doesNotMatch(JSON.stringify(support), /小时|分钟|工作日|24|全天|团队|谈判|保证|承诺/);
  // The buyer guides only: a market update is linked from the market module, not listed among them.
  assert.deepEqual(guides.items.map(g => g.href), ZH_CASSAVA_GUIDES.filter(slug => cassavaChinaGuides.items[slug].kind === 'guide').map(slug => `/zh-cn/cassava-chips/${slug}`));
});
