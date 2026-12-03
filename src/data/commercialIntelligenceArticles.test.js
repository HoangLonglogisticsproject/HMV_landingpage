import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { articles, findArticle } from './articles.js';
import { commercialIntelligenceArticles } from './commercialIntelligenceArticles.js';
import { MARKET_ARTICLE } from './cassavaChinaMarket.js';
import { localizePath } from '../i18n/routes.js';
import { bundledArticle, bundledArticleIndex } from '../features/articles/bundled.js';

// The references the two guides may cite: each opened over normal HTTPS and read for the general claim it supports
// (ICC: what the Incoterms rules are; trade.gov: what they do not cover, and the payment methods; Gafta: an example of a
// trade association's standard contract forms). No CISG, UNCITRAL or treaty reference: the guides give no legal analysis.
const SOURCES = new Set([
  'https://iccwbo.org/business-solutions/incoterms-rules/incoterms-2020/',
  'https://www.trade.gov/know-your-incoterms',
  'https://www.trade.gov/methods-payment',
  'https://www.gafta.com/contracts/',
]);
const SLUGS = {
  'supplier-quotation-guide': ['comparing-agricultural-supplier-quotations', 'so-sanh-bao-gia-nha-cung-cap-nong-san'],
  'supply-agreement-guide': ['negotiating-long-term-agricultural-supply-agreements', 'dam-phan-hop-dong-cung-ung-nong-san-dai-han'],
};
const [quotations, agreements] = commercialIntelligenceArticles;
const body = (a, lang) => JSON.stringify(a.body[lang]);
const links = blocks => [...JSON.stringify(blocks).matchAll(/\]\(([^)]+)\)/g)].map(m => m[1]);

test('two guides with the slugs of the brief, after the trade intelligence guides; the homepage keeps its agricultural articles', () => {
  assert.deepEqual(commercialIntelligenceArticles.map(a => [a.id, a.slug.en, a.slug.vi]), Object.entries(SLUGS).map(([id, [en, vi]]) => [id, en, vi]));
  assert.deepEqual(articles.slice(-2), commercialIntelligenceArticles);
  assert.equal(new Set(articles.flatMap(a => [a.slug.en, a.slug.vi])).size, articles.length * 2, 'no slug twice');
  assert.deepEqual(articles.slice(0, 3).map(a => a.id), ['cassava-market-2026', 'cassava-import-guide', 'cassava-ethanol-guide']);
});

test('the four canonical URLs resolve, localize to their own slug, and are in the article index', () => {
  const index = bundledArticleIndex();
  for (const a of commercialIntelligenceArticles) {
    assert.equal(findArticle(a.slug.en), a);
    assert.equal(findArticle(a.slug.vi), a);
    assert.equal(localizePath(`/blog/${a.slug.en}`, 'vi'), `/vi/tin-tuc/${a.slug.vi}`);
    assert.ok(index.some(slugs => slugs.en === a.slug.en && slugs.vi === a.slug.vi), a.id);
  }
});

test('metadata: a publication date, the Commercial Intelligence category and pillar, unique titles and descriptions of at most 160 characters', () => {
  for (const a of commercialIntelligenceArticles) {
    assert.match(a.iso, /^2026-12-\d{2}$/, a.id);
    assert.deepEqual([a.date.en, a.date.vi], ['December 2026', 'Tháng 12, 2026'], a.id);
    assert.deepEqual([a.category.en, a.category.vi, a.pillar], ['Commercial Intelligence', 'Kiến thức thương mại', 'commercial'], a.id);
    for (const lang of ['en', 'vi']) {
      assert.ok(a.title[lang] && a.cta[lang] && a.ctaButton[lang], `${a.id} ${lang}`);
      assert.ok(a.description[lang].length >= 80 && a.description[lang].length <= 160, `${a.id} ${lang}: ${a.description[lang].length}`);
    }
  }
  assert.equal(new Set(commercialIntelligenceArticles.flatMap(a => [a.title.en, a.title.vi, a.description.en, a.description.vi])).size, 8);
});

test('views: an editorial cover (no picture), the organization as author, and the agricultural Contact lane', () => {
  const expected = { 'supplier-quotation-guide': ['quotations', 'Comparing quotations', 'So sánh báo giá'], 'supply-agreement-guide': ['supply-programme', 'Long-term supply', 'Cung ứng dài hạn'] };
  for (const a of commercialIntelligenceArticles) {
    const [kind, en, vi] = expected[a.id];
    for (const [lang, title] of [['en', en], ['vi', vi]]) {
      const view = bundledArticle(a.slug[lang], lang);
      assert.deepEqual([view.image, view.cover, view.author, view.product, view.pillar], [null, { kind, title }, null, undefined, 'commercial'], `${a.id} ${lang}`);
      assert.deepEqual([view.lane, view.tradeDesk], ['agriculture', undefined], `${a.id} ${lang}`);
    }
  }
  assert.deepEqual([quotations.ctaButton.en, quotations.ctaButton.vi], ['Discuss Your Sourcing Requirements', 'Trao đổi nhu cầu thu mua']);
  assert.deepEqual([agreements.ctaButton.en, agreements.ctaButton.vi], ['Discuss a Supply Programme', 'Trao đổi chương trình cung ứng']);
});

test('body links: every internal link is a real page in the guide\'s language, every external one a read reference', () => {
  const pages = new Set([
    ...articles.flatMap(a => [`/blog/${a.slug.en}`, `/vi/tin-tuc/${a.slug.vi}`]),
    '/products/dried-cassava-chips', '/products/passion-fruit', '/vi/san-pham/san-lat-kho', '/vi/san-pham/chanh-day', '/trade-solutions', '/vi/trade-solutions',
  ]);
  for (const a of commercialIntelligenceArticles) {
    for (const lang of ['en', 'vi']) {
      for (const href of links(a.body[lang])) {
        if (href.startsWith('https://')) assert.ok(SOURCES.has(href), href);
        else assert.ok(pages.has(href) && (lang === 'vi') === href.startsWith('/vi/'), `${a.id} ${lang}: ${href}`);
      }
      assert.ok(links(a.body[lang]).filter(h => h.startsWith('https://')).length >= 3, `${a.id} ${lang}: visible sources`);
      // Both link the dated market analysis, the Trade Solutions page and the products.
      for (const page of [`/blog/${MARKET_ARTICLE.en}`, '/trade-solutions', '/products/dried-cassava-chips', '/products/passion-fruit']) {
        assert.ok(links(a.body[lang]).includes(localizePath(page, lang)), `${a.id} ${lang}: ${page}`);
      }
    }
  }
});

test('the quotation guide: a comparable basis, CFR insurance reviewed separately, an uncertain outcome, and a hypothetical example', () => {
  assert.match(body(quotations, 'en'), /can only be compared meaningfully when they cover a comparable product specification and commercial scope, or when the differences between them have been identified and assessed/);
  assert.match(body(quotations, 'vi'), /chỉ có thể so sánh có ý nghĩa khi chúng có quy cách sản phẩm và phạm vi thương mại tương đương, hoặc khi những điểm khác biệt đã được xác định và đánh giá/);
  assert.match(body(quotations, 'en'), /An unclear claims procedure can increase uncertainty and the risk of disputes\./);
  assert.match(body(quotations, 'vi'), /Quy trình khiếu nại không rõ ràng có thể làm tăng bất định và nguy cơ tranh chấp\./);
  assert.match(body(quotations, 'en'), /CFR does not itself require the seller to arrange cargo insurance, so insurance is reviewed as a separate item/);
  assert.match(body(quotations, 'vi'), /CFR tự nó không yêu cầu người bán mua bảo hiểm hàng hóa, nên bảo hiểm được xem xét như một khoản riêng/);
  assert.match(body(quotations, 'en'), /but that depends on the actual figures/);
  assert.doesNotMatch(body(quotations, 'en'), /Offer B (will|does|always) cost less|necessarily cheaper|leaves (all )?that risk with the buyer|only a saving/);
  assert.match(body(quotations, 'en'), /The two offers below are hypothetical\. They are not HMV quotations or market prices/);
  assert.match(body(quotations, 'vi'), /Hai đề xuất dưới đây là giả định\. Đây không phải báo giá của HMV hay giá thị trường/);
  // The historical reporting period stays dated (an immutable period, not "the latest" figures).
  assert.match(body(quotations, 'en'), /In January–September 2026, \[China's dried cassava chip imports shifted sharply/);
});

test('the supply agreement guide: no legal analysis, no historical figures, qualified sourcing flexibility and balanced payment', () => {
  for (const lang of ['en', 'vi']) {
    assert.doesNotMatch(body(agreements, lang), /CISG|UNCITRAL|treaties\.un\.org|Convention|Công ước/, lang);
    assert.doesNotMatch(body(agreements, lang), /\d+[.,]\d+ ?%|\d+ ?%/, `${lang}: no market percentage`);
    assert.ok(links(agreements.body[lang]).includes(localizePath(`/blog/${MARKET_ARTICLE.en}`, lang)), `${lang}: the dated market analysis`);
  }
  assert.match(body(agreements, 'en'), /Confirm which documents are required, who is responsible for providing them and when they must be available\. Record agreed commercial terms and subsequent changes clearly\. Verify the applicable legal and contract-formation requirements for each transaction with appropriate legal advisers\./);
  assert.match(body(agreements, 'vi'), /Xác định những chứng từ cần thiết, bên chịu trách nhiệm cung cấp và thời hạn hoàn thành\. Ghi nhận rõ các điều kiện thương mại đã thống nhất và những thay đổi sau đó\. Kiểm tra yêu cầu pháp lý về giao kết hợp đồng theo từng giao dịch với đơn vị tư vấn phù hợp\./);
  assert.match(body(agreements, 'en'), /A suitable initial price alone is not sufficient for a successful long-term supply programme\./);
  assert.match(body(agreements, 'vi'), /Một mức giá ban đầu phù hợp chưa đủ để bảo đảm chương trình cung ứng dài hạn thành công\./);
  assert.match(body(agreements, 'en'), /Changes in agricultural supply and import demand can affect the availability of raw materials\./);
  assert.match(body(agreements, 'vi'), /Những biến động về nguồn cung nông sản và nhu cầu nhập khẩu có thể ảnh hưởng đến khả năng cung ứng nguyên liệu\./);
  assert.match(body(agreements, 'en'), /the applicable origin, documentation, import and product requirements; the buyer's consent alone is not sufficient/);
  assert.match(body(agreements, 'vi'), /các yêu cầu áp dụng về xuất xứ, chứng từ, nhập khẩu và sản phẩm; chỉ có sự đồng ý của người mua là chưa đủ/);
  for (const a of commercialIntelligenceArticles) assert.match(body(a, 'en'), /none of them replaces an agreed quality and inspection basis/, a.id);
  assert.doesNotMatch(body(agreements, 'en'), /rarely fail because the opening price/);
  // Natural Vietnamese for the call-off and for consistency.
  for (const a of commercialIntelligenceArticles) assert.doesNotMatch(body(a, 'vi'), /bị trôi|gọi hàng/, a.id);
  assert.match(body(agreements, 'vi'), /xác nhận và đặt hàng từng đợt/);
});

test('the guides promise nothing and claim no Chinese client, office or contract', () => {
  for (const a of commercialIntelligenceArticles) {
    const en = [a.title.en, a.description.en, a.cta.en, body(a, 'en')].join('\n');
    // "a licensed customs broker" (a third party the buyer may consult) is advice, not a claim: HMV claims no licence.
    assert.doesNotMatch(en, /\bguarantee[sd]?\b|certified|accredited|\b(HMV|we|our team) (is|are|holds?) (a )?licen[sc]ed|our (clients|customers)|office in China|contracts? (in|with) China/i, a.id);
    // The role sentence says the delivery commitments are defined in each proposal: a boundary, not a promise.
    const vi = body(a, 'vi').replace('cam kết giao nhận của HMV được xác định trong từng đề xuất', '');
    assert.doesNotMatch(vi, /cam kết giao|đảm bảo giao|văn phòng tại Trung Quốc|khách hàng tại Trung Quốc/, a.id);
    // Each guide closes as general education, not advice for a specific transaction.
    assert.match(body(a, 'en'), /This guide is general commercial education\./, a.id);
    assert.match(body(a, 'vi'), /Bài viết mang tính giáo dục thương mại chung/, a.id);
  }
});

test('the trade intelligence guides and the cassava import guide link the new guides in their own language', () => {
  const fobCif = findArticle('fob-vs-cif-buyer-guide');
  assert.ok(links(fobCif.body.en).includes('/blog/comparing-agricultural-supplier-quotations'));
  assert.ok(links(fobCif.body.vi).includes('/vi/tin-tuc/so-sanh-bao-gia-nha-cung-cap-nong-san'));
  const importGuide = findArticle('importing-dried-cassava-chips-from-vietnam');
  assert.ok(links(importGuide.body.en).includes('/blog/negotiating-long-term-agricultural-supply-agreements'));
  assert.ok(links(importGuide.body.vi).includes('/vi/tin-tuc/dam-phan-hop-dong-cung-ung-nong-san-dai-han'));
});

test('llms.txt lists the two guides at their canonical URLs, under Commercial Intelligence', () => {
  const llms = readFileSync(new URL('../../public/llms.txt', import.meta.url), 'utf8');
  const section = llms.slice(llms.indexOf('## Commercial Intelligence'));
  for (const a of commercialIntelligenceArticles) {
    assert.ok(section.includes(`https://www.hmv-global.com/blog/${a.slug.en})`), a.id);
    assert.ok(section.includes(`https://www.hmv-global.com/vi/tin-tuc/${a.slug.vi})`), a.id);
  }
  assert.match(llms, /\[HMV Insights articles\]\(https:\/\/www\.hmv-global\.com\/insights\)/);
  assert.doesNotMatch(llms, /EcoNews/);
});
