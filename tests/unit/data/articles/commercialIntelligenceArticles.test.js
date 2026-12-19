import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { articles, findArticle } from '@/data/articles/articles.js';
import { commercialIntelligenceArticles } from '@/data/articles/commercialIntelligenceArticles.js';
import { MARKET_ARTICLE } from '@/data/cassava/cassavaChinaMarket.js';
import { quotationFacts } from '@/data/articles/quotationExample.js';
import { localizePath } from '@/i18n/routes.js';
import { bundledArticle, bundledArticleIndex } from '@/features/articles/bundled.js';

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

test('metadata: a publication date kept, the Commercial Intelligence category and pillar, unique titles and descriptions of at most 160 characters', () => {
  for (const a of commercialIntelligenceArticles) {
    assert.equal(a.iso, '2026-12-03', `${a.id}: the publication date does not change with its picture or its text`);
    // Revised after publication, but on the same day (PR #49, PR #50): the modified date is that day, not an invented one, and only the revised guide has one.
    assert.equal(a.modified, a.id === 'supplier-quotation-guide' ? '2026-12-03' : undefined, a.id);
    assert.deepEqual([a.date.en, a.date.vi], ['December 2026', 'Tháng 12, 2026'], a.id);
    assert.deepEqual([a.category.en, a.category.vi, a.pillar], ['Commercial Intelligence', 'Kiến thức thương mại', 'commercial'], a.id);
    for (const lang of ['en', 'vi']) {
      assert.ok(a.title[lang] && a.cta[lang] && a.ctaButton[lang], `${a.id} ${lang}`);
      assert.ok(a.description[lang].length >= 80 && a.description[lang].length <= 160, `${a.id} ${lang}: ${a.description[lang].length}`);
    }
  }
  assert.equal(new Set(commercialIntelligenceArticles.flatMap(a => [a.title.en, a.title.vi, a.description.en, a.description.vi])).size, 8);
});

test('the revised quotation guide: its titles, and a call to action that promises only the confirmed capability', () => {
  assert.deepEqual(quotations.title, {
    vi: 'So sánh báo giá nhà cung cấp nông sản: 10 điều cần kiểm tra',
    en: 'How to Compare Agricultural Supplier Quotations: 10 Points to Check',
  });
  assert.deepEqual(quotations.cta, {
    vi: 'Bạn đang chuẩn bị đàm phán nguồn cung nông sản? Trao đổi với đội ngũ HMV về quy cách sản phẩm, sản lượng, điều kiện thương mại và phương án cung ứng.',
    en: "Planning an agricultural sourcing negotiation? Discuss product specifications, volumes, commercial terms and supply arrangements with HMV's team.",
  });
  assert.deepEqual([quotations.ctaButton.en, quotations.ctaButton.vi, quotations.lane], ['Discuss Your Sourcing Requirements', 'Trao đổi nhu cầu thu mua', 'agriculture']);
  assert.deepEqual([agreements.ctaButton.en, agreements.ctaButton.vi, agreements.lane], ['Discuss a Supply Programme', 'Trao đổi chương trình cung ứng', 'agriculture']);
  // The source article promised to put two confidential quotations on one table: HMV has not confirmed that service.
  for (const lang of ['en', 'vi']) assert.doesNotMatch(`${quotations.cta[lang]} ${body(quotations, lang)}`, /Send (them )?to HMV|we will (put|place|compare|review)|Gửi cho HMV|chúng tôi sẽ đặt|chỉ ra chỗ còn thiếu/i, lang);
});

// The owner's editorial illustrations: AI-generated, 1448×1086, shown whole with a caption saying so; each serves one article.
test('views: the owner\'s editorial illustration of each guide (not a cover graphic), the organization as author, and the agricultural Contact lane', () => {
  const expected = {
    'supplier-quotation-guide': ['hmv-supplier-quotation-comparison', {
      en: 'Editorial illustration titled So sánh báo giá, with the HMV Global logo and two supplier quotations being compared.',
      vi: 'Ảnh minh họa so sánh báo giá của hai nhà cung cấp với logo HMV Global.',
    }],
    'supply-agreement-guide': ['hmv-long-term-supply-agreement', {
      en: 'Editorial illustration titled Cung ứng dài hạn, with the HMV Global logo, a supply agreement and recurring agricultural supply planning.',
      vi: 'Ảnh minh họa hợp đồng và kế hoạch cung ứng nông sản dài hạn với logo HMV Global.',
    }],
  };
  for (const a of commercialIntelligenceArticles) {
    const [file, alt] = expected[a.id];
    for (const lang of ['en', 'vi']) {
      const view = bundledArticle(a.slug[lang], lang);
      assert.match(view.image.src, new RegExp(file), `${a.id} ${lang}`);
      assert.deepEqual([view.image.width, view.image.height, view.image.illustration, view.image.alt], [1448, 1086, true, alt[lang]], `${a.id} ${lang}`);
      assert.deepEqual([view.cover, view.author, view.product, view.pillar], [null, null, undefined, 'commercial'], `${a.id} ${lang}`);
      assert.deepEqual([view.lane, view.tradeDesk], ['agriculture', undefined], `${a.id} ${lang}`);
    }
  }
  // The two new files serve these two articles only; the logistics and FOB/CIF artwork stays on its own articles (tradeIntelligenceArticles.test.js).
  const own = /hmv-(supplier-quotation-comparison|long-term-supply-agreement)/;
  for (const a of articles.filter(x => !commercialIntelligenceArticles.includes(x))) assert.doesNotMatch(String(bundledArticle(a.slug.en, 'en').image?.src), own, a.id);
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
  // The quotation guide restores the links of the source article: the quality guide, FOB and CIF, DEM/DET/Storage, and the three references.
  for (const lang of ['en', 'vi']) {
    for (const page of ['/blog/dried-cassava-chips-quality-procurement-guide', '/blog/fob-vs-cif-buyer-guide', '/blog/demurrage-detention-storage-charges']) {
      assert.ok(links(quotations.body[lang]).includes(localizePath(page, lang)), `${lang}: ${page}`);
    }
    for (const source of [...SOURCES].slice(0, 3)) assert.ok(links(quotations.body[lang]).includes(source), `${lang}: ${source}`);
  }
});

// The source article's ten points, in three groups, each with the question to put to the supplier.
test('the quotation guide: ten numbered points in three groups, each with its supplier question, and the validity question', () => {
  for (const [lang, groups, ask, validity] of [
    ['en', ['Group 1. Goods:', 'Group 2. Delivery:', 'Group 3. Money and risk:'], '> *Ask: ', '**One more question, for all ten points:**'],
    ['vi', ['Nhóm 1. Hàng hóa:', 'Nhóm 2. Giao nhận:', 'Nhóm 3. Tiền và rủi ro:'], '> *Hỏi: ', '**Một câu hỏi nữa, áp dụng cho cả mười điểm:**'],
  ]) {
    const text = quotations.body[lang];
    const headings = [...text.matchAll(/^### (.+)$/gm)].map(m => m[1]);
    assert.equal(headings.length, 3, `${lang}: three groups`);
    for (const [i, heading] of headings.entries()) assert.ok(heading.startsWith(groups[i]), `${lang}: ${heading}`);
    assert.deepEqual([...text.matchAll(/^\*\*(\d+)\. /gm)].map(m => Number(m[1])), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], `${lang}: the ten points, in order`);
    assert.equal(text.split(`\n${ask}`).length - 1, 10, `${lang}: a question under each point`);
    assert.ok(text.includes(validity), lang);
    // The three priority questions, then the ten points, then the costs outside the price.
    assert.equal([...text.matchAll(/^[123]\. \*\*/gm)].length, 3, `${lang}: three priority questions`);
    assert.ok(text.indexOf('\n1. **') < text.indexOf('\n### '), lang);
  }
  // The order of the groups' points: goods 1-3, delivery 4-7, payment and risk 8-10.
  const en = quotations.body.en;
  assert.ok(en.indexOf('**3. Quantity') < en.indexOf('### Group 2') && en.indexOf('### Group 2') < en.indexOf('**4. ') && en.indexOf('**7. ') < en.indexOf('### Group 3') && en.indexOf('### Group 3') < en.indexOf('**8. '));
});

// The commercial and legal boundaries of the brief.
test('the quotation guide: CFR and insurance, carriage and risk kept apart, payment asked of the supplier, documents not all mandatory', () => {
  const [en, vi] = [quotations.body.en, quotations.body.vi];
  assert.match(en, /CFR does not itself require the seller to arrange cargo insurance, so insurance should be reviewed as a separate item/);
  assert.match(vi, /Điều kiện CFR tự nó không yêu cầu người bán mua bảo hiểm, nên bảo hiểm cần được xem xét như một khoản riêng/);
  // Who pays for carriage is not who bears the risk, and CFR is never said to pass the risk on arrival.
  assert.match(en, /Who pays for carriage and who bears the risk of loss or damage are also separate questions.*a seller paying the freight does not mean the seller carries the risk until the goods reach the destination port/);
  assert.match(vi, /Ai trả cước và ai chịu rủi ro hư hại, mất mát cũng là hai câu hỏi khác nhau.*người bán trả cước chưa có nghĩa là người bán chịu rủi ro cho đến khi hàng đến cảng đích/);
  assert.doesNotMatch(en, /risk (passes|transfers|moves) (to the buyer )?(only )?(when|on|at) (the goods )?(arriv|reach|the destination)/i);
  assert.doesNotMatch(vi, /rủi ro (chỉ )?chuyển (sang người mua )?(khi|tại) (hàng )?(đến|cảng đến|cảng đích)/i);
  // Payment: the supplier is asked the method, timing, milestones and bank charges; the buyer's financing cost is its own to assess; no method guarantees quality or payment.
  assert.match(en, /> \*Ask: What are the payment method, timing and milestones, and who bears the bank charges\?\*/);
  assert.match(vi, /> \*Hỏi: Phương thức, thời hạn, các mốc thanh toán và bên chịu phí ngân hàng là gì\?\*/);
  assert.match(en, /Your own financing cost is yours to assess separately/);
  assert.match(vi, /Chi phí vốn là chi phí của riêng bạn nên cần được đánh giá riêng/);
  assert.match(en, /none of them replaces an agreed quality and inspection basis/);
  assert.match(vi, /không phương thức nào thay thế được cơ sở chất lượng và kiểm định đã thống nhất/);
  assert.doesNotMatch(en, /letters? of credit? (guarantee|ensure|assure)|L\/C (guarantee|ensure)|guarantees? (payment|quality)/i);
  assert.doesNotMatch(vi, /L\/C (bảo đảm|đảm bảo|bảo chứng)|thư tín dụng (bảo đảm|đảm bảo)/i);
  // The documents depend on the product, origin, destination and agreement: none is presented as universally mandatory.
  assert.match(en, /The documents required vary by product, origin, destination and agreement\..*not every one is mandatory in every transaction/);
  assert.match(vi, /Chứng từ cần có thay đổi theo sản phẩm, nơi đi, nơi đến và thỏa thuận\..*không phải chứng từ nào cũng bắt buộc trong mọi giao dịch/);
  // Five signs to ask more about, said not to prove anything about the supplier.
  for (const [text, intro, closing] of [[en, '## Five signs to ask more questions', /These signs do not show that a supplier is a problem\. But each one is a reason to ask more before you commit\./], [vi, '## Năm dấu hiệu nên hỏi kỹ hơn', /Các dấu hiệu này không chứng minh nhà cung cấp có vấn đề\. Nhưng mỗi dấu hiệu đều là lý do để hỏi thêm trước khi chốt\./]]) {
    const section = text.slice(text.indexOf(intro), text.indexOf('\n## ', text.indexOf(intro) + 1));
    assert.equal(section.split('\n').filter(line => line.startsWith('- ')).length, 5, intro);
    assert.match(section, closing, intro);
  }
  // No claim about how most buyers behave, and no tax or landed-cost formula.
  assert.doesNotMatch(en, /most buyers|most importers|all buyers/i);
  assert.doesNotMatch(vi, /đa số người mua|phần lớn người mua|hầu hết người mua/i);
  assert.match(en, /this guide does not calculate them/);
  assert.match(vi, /bài viết này không tính thuế/);
  assert.doesNotMatch(`${en}${vi}`, /landed[- ]cost formula|công thức tính giá vốn/i);
});

test('the quotation guide: the hypothetical example, its table and its sentences agree and describe no real supplier or HMV quotation', () => {
  const [en, vi] = [quotations.body.en, quotations.body.vi];
  assert.equal(en.split('\n::quotation-example\n').length - 1, 1);
  assert.equal(vi.split('\n::quotation-example\n').length - 1, 1);
  assert.match(en, /The two offers below are hypothetical\. They are not HMV quotations, current commodity prices or forecasts/);
  assert.match(vi, /Hai phương án dưới đây là giả định\. Đây không phải báo giá của HMV, không phải giá hàng hóa hiện hành hay dự báo/);
  assert.match(en, /same product specification, quantity, shipment window and destination port/);
  assert.match(vi, /cùng quy cách sản phẩm, số lượng, khung thời gian giao hàng và cảng đến/);
  // The sentences quote the table's own figures: 25 USD apart on the price, 262 and 260 in total, then two further readings of the
  // same table, told apart: A without its own assumed inspection and handling costs (257 against B's unchanged 260), and each
  // offer without its own (257 against 259).
  assert.deepEqual(quotationFacts, { gap: 25, totalA: 262, totalB: 260, difference: 2, alternativeA: 257, alternativeDifference: 3, inspectionA: 5, inspectionB: 1, alternativeB: 259, alternativeBothDifference: 2 });
  assert.match(en, /Supplier A is quoting 25 USD per tonne less than Supplier B/);
  assert.match(en, /Offer A totals 262 USD per tonne and Offer B 260: A is 25 USD lower on the unit price but 2 USD higher once the items outside it are added/);
  assert.match(en, /If A does not incur its own 5 USD of them.*A totals 257; B keeps its own 1 USD and stays at 260, so A is 3 USD lower\. If neither offer incurs its own assumed inspection and handling costs, A totals 257 and B 259: A is 2 USD lower\. For a factory that needs steady monthly supply, B may have the advantage/);
  assert.match(vi, /Nhà cung cấp A chào thấp hơn B 25 USD\/tấn/);
  assert.match(vi, /tổng chi phí minh họa của A là 262 USD\/tấn và của B là 260 USD\/tấn: A thấp hơn B 25 USD trên đơn giá nhưng cao hơn B 2 USD\/tấn/);
  assert.match(vi, /Nếu A không phát sinh khoản 5 USD\/tấn của riêng mình.*tổng chi phí minh họa của A là 257 USD\/tấn; B vẫn giữ khoản 1 USD\/tấn của riêng mình nên vẫn là 260 USD\/tấn, tức A thấp hơn 3 USD\/tấn\. Nếu cả hai phương án đều không phát sinh chi phí kiểm định và xử lý bổ sung giả định của riêng mình, tổng chi phí minh họa của A là 257 USD\/tấn và của B là 259 USD\/tấn, tức A thấp hơn 2 USD\/tấn\./);
  assert.match(en, /This does not mean B is always better/);
  assert.match(vi, /Điều này không có nghĩa B luôn tốt hơn/);
  // The invented probabilities and the quality discount of the source article are gone, and nothing describes a supplier's performance.
  assert.doesNotMatch(en, /1 in 8|1 in 40|\b40 USD|expected quality|probability|chance of/i);
  assert.doesNotMatch(vi, /1 trên 8|1 trên 40|\b40 USD|chi phí chất lượng kỳ vọng|xác suất/i);
  // Evergreen: the historical period stays dated and no market statistic is introduced.
  assert.match(en, /In January–September 2026, \[China's dried cassava chip imports shifted sharply/);
  assert.match(vi, /Trong 9 tháng đầu năm 2026, \[cơ cấu nguồn cung sắn lát nhập khẩu của Trung Quốc thay đổi mạnh giữa các nước\]/);
  for (const text of [en, vi]) assert.doesNotMatch(text, /\d+([.,]\d+)? ?%/);
  // Cassava and passion fruit are examples, not the limits of what HMV does.
  assert.match(en, /serve as examples; the questions apply to many other agricultural products/);
  assert.match(vi, /chỉ là hai ví dụ; các câu hỏi này áp dụng cho nhiều loại nông sản khác/);
});

// The checklist (PR #50): one download card in each language, after the signs to ask more about and before the closing section
// on what HMV does, so before the call to action that follows the body. The sentence next to it says what the checklist is not.
test('the quotation guide: one checklist card per language, between the signs section and the closing section, with an honest introduction', () => {
  for (const [lang, signs, heading, intro, closing] of [
    ['en', '## Five signs to ask more questions', '## A checklist for reviewing each quotation', /Excel checklist, with columns for two suppliers' answers and a status for each point\. It is a general reference, not a cost calculator or a supplier scoring tool\./, '## Where HMV Global can help'],
    ['vi', '## Năm dấu hiệu nên hỏi kỹ hơn', '## Checklist để rà soát từng báo giá', /checklist Excel, có cột ghi câu trả lời của hai nhà cung cấp và trạng thái làm rõ của từng điểm\. Đây là tài liệu tham khảo chung, không phải công cụ tính chi phí hay chấm điểm nhà cung cấp\./, '## HMV Global có thể hỗ trợ ở đâu'],
  ]) {
    const text = quotations.body[lang];
    assert.equal(text.split('\n::resource-download\n').length - 1, 1, lang);
    const at = [signs, heading, '::resource-download', closing].map(part => text.indexOf(part));
    assert.deepEqual(at, [...at].sort((a, b) => a - b), `${lang}: order`);
    assert.ok(at.every(i => i >= 0), lang);
    const section = text.slice(text.indexOf(heading), text.indexOf(closing));
    assert.match(section, intro, lang);
    // A general reference: no promise of an outcome, a price or a saving.
    assert.doesNotMatch(section, /guarantee|save|saving|best price|giá tốt nhất|tiết kiệm|bảo đảm/i, lang);
  }
  // The other guides carry no card.
  assert.doesNotMatch(body(agreements, 'en') + body(agreements, 'vi'), /::resource-download/);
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
  // The link text names the revised guide, not the title it replaced.
  assert.match(JSON.stringify(fobCif.body.en), /\[how to compare agricultural supplier quotations\]\(\/blog\/comparing-agricultural-supplier-quotations\)/);
  assert.match(JSON.stringify(fobCif.body.vi), /\[cách so sánh báo giá nhà cung cấp nông sản\]\(\/vi\/tin-tuc\/so-sanh-bao-gia-nha-cung-cap-nong-san\)/);
  const importGuide = findArticle('importing-dried-cassava-chips-from-vietnam');
  assert.ok(links(importGuide.body.en).includes('/blog/negotiating-long-term-agricultural-supply-agreements'));
  assert.ok(links(importGuide.body.vi).includes('/vi/tin-tuc/dam-phan-hop-dong-cung-ung-nong-san-dai-han'));
});

test('llms.txt lists the two guides at their canonical URLs, under Commercial Intelligence, the first with its revised title', () => {
  const llms = readFileSync(new URL('../../../../public/llms.txt', import.meta.url), 'utf8');
  const section = llms.slice(llms.indexOf('## Commercial Intelligence'));
  for (const a of commercialIntelligenceArticles) {
    assert.ok(section.includes(`https://www.hmv-global.com/blog/${a.slug.en})`), a.id);
    assert.ok(section.includes(`https://www.hmv-global.com/vi/tin-tuc/${a.slug.vi})`), a.id);
  }
  assert.ok(section.includes('- [How to compare agricultural supplier quotations: 10 points to check](https://www.hmv-global.com/blog/comparing-agricultural-supplier-quotations)'));
  assert.doesNotMatch(llms, /lowest supplier quotation/i);
  assert.match(llms, /\[HMV Insights articles\]\(https:\/\/www\.hmv-global\.com\/insights\)/);
  assert.doesNotMatch(llms, /EcoNews/);
});
