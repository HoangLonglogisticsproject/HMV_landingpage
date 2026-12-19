import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { articles, findArticle } from '@/data/articles/articles.js';
import { tradeIntelligenceArticles } from '@/data/articles/tradeIntelligenceArticles.js';
import { commercialIntelligenceArticles } from '@/data/articles/commercialIntelligenceArticles.js';
import { logisticsHub } from '@/data/logistics/logisticsServices.js';
import { localizePath } from '@/i18n/routes.js';
import { bundledArticle, bundledArticleIndex } from '@/features/articles/bundled.js';

// The references the guides may cite: each opened over normal HTTPS and read for the claim it supports (PR #48 report).
const SOURCES = new Set([
  'https://vntr.moit.gov.vn/procedures/detail/3', 'https://vntr.moit.gov.vn/vi/procedures/detail/3',
  'https://www.maersk.com/local-information/asia-pacific/vietnam/import', 'https://www.maersk.com/it-it/local-information/latin-america/guatemala/import',
  'https://iccwbo.org/business-solutions/incoterms-rules/incoterms-2020/',
  'https://library.iccwbo.org/clp/clp-incoterms-qa-2020.htm?AGENT=ICC_HQ', 'https://library.iccwbo.org/clp/clp-incoterms.htm?AGENT=ICC_FIN',
]);
const SLUGS = {
  'port-release-guide': ['cargo-arrived-at-port-not-released', 'hang-ve-cang-chua-lay-duoc'],
  'dem-det-storage-guide': ['demurrage-detention-storage-charges', 'phi-dem-det-storage'],
  'fob-cif-buyer-guide': ['fob-vs-cif-buyer-guide', 'fob-va-cif-khac-nhau-the-nao'],
};
const text = a => ['en', 'vi'].flatMap(lang => [a.title[lang], a.description[lang], a.cta[lang], JSON.stringify(a.body[lang])]).join('\n');
// Every markdown-style link of a body: [text](target).
const links = body => [...JSON.stringify(body).matchAll(/\]\(([^)]+)\)/g)].map(m => m[1]);

test('exactly three guides, each with the English and Vietnamese slug of the brief, appended after the existing articles', () => {
  assert.deepEqual(tradeIntelligenceArticles.map(a => [a.id, a.slug.en, a.slug.vi]), Object.entries(SLUGS).map(([id, [en, vi]]) => [id, en, vi]));
  // The bundled order: the agricultural articles, these three guides, then the two commercial intelligence guides.
  assert.deepEqual(articles.slice(-5).map(a => a.id), [...tradeIntelligenceArticles, ...commercialIntelligenceArticles].map(a => a.id));
  assert.equal(new Set(articles.map(a => a.id)).size, articles.length);
  assert.equal(new Set(articles.flatMap(a => [a.slug.en, a.slug.vi])).size, articles.length * 2, 'no slug twice');
  // The homepage shows the first articles (LATEST_ARTICLES): the agricultural ones keep their place.
  assert.deepEqual(articles.slice(0, 3).map(a => a.id), ['cassava-market-2026', 'cassava-import-guide', 'cassava-ethanol-guide']);
});

test('the six canonical URLs resolve, localize to their own slug, and are in the article index', () => {
  const index = bundledArticleIndex();
  for (const a of tradeIntelligenceArticles) {
    assert.equal(findArticle(a.slug.en), a);
    assert.equal(findArticle(a.slug.vi), a);
    assert.equal(localizePath(`/blog/${a.slug.en}`, 'en'), `/blog/${a.slug.en}`);
    assert.equal(localizePath(`/blog/${a.slug.en}`, 'vi'), `/vi/tin-tuc/${a.slug.vi}`);
    assert.ok(index.some(slugs => slugs.en === a.slug.en && slugs.vi === a.slug.vi), a.id);
  }
});

test('metadata: the actual publication date, a category, a title and a description of at most 160 characters per language', () => {
  for (const a of tradeIntelligenceArticles) {
    assert.equal(a.iso, '2026-12-02', a.id);
    assert.deepEqual([a.date.en, a.date.vi], ['December 2026', 'Tháng 12, 2026'], a.id);
    for (const lang of ['en', 'vi']) {
      assert.ok(a.title[lang] && a.category[lang] && a.cta[lang], `${a.id} ${lang}`);
      assert.ok(a.description[lang].length >= 80 && a.description[lang].length <= 160, `${a.id} ${lang}: ${a.description[lang].length}`);
    }
  }
  assert.equal(new Set(tradeIntelligenceArticles.flatMap(a => [a.title.en, a.title.vi, a.description.en, a.description.vi])).size, 12, 'titles and descriptions are unique');
});

// The covers are the owner's two AI-generated editorial illustrations (4:3), shown whole and captioned as such: the
// logistics one for the two logistics guides, the FOB/CIF one for that guide only.
test('views: the editorial illustration of each guide, the organization as author, and the call to action of each guide', () => {
  const covers = { 'port-release-guide': 'hmv-logistics-intelligence', 'dem-det-storage-guide': 'hmv-logistics-intelligence', 'fob-cif-buyer-guide': 'hmv-fob-cif-trade-intelligence' };
  for (const a of tradeIntelligenceArticles) {
    for (const lang of ['en', 'vi']) {
      const view = bundledArticle(a.slug[lang], lang);
      assert.match(view.image.src, new RegExp(covers[a.id]), `${a.id} ${lang}`);
      assert.deepEqual([view.image.width, view.image.height, view.image.illustration], [1448, 1086, true], `${a.id} ${lang}`);
      assert.ok(view.image.alt.startsWith(lang === 'en' ? 'Editorial illustration titled' : 'Ảnh minh họa biên tập'), `${a.id} ${lang}`);
      assert.equal(view.cover, null);
      assert.equal(view.author, null);
      assert.equal(view.product, undefined);
    }
  }
  assert.deepEqual(tradeIntelligenceArticles.map(a => a.pillar), ['logistics', 'logistics', 'commercial']);
  // No other article uses either illustration.
  const artwork = /hmv-(logistics|fob-cif)-(trade-)?intelligence/;
  for (const a of articles.filter(x => !tradeIntelligenceArticles.includes(x))) assert.doesNotMatch(String(bundledArticle(a.slug.en, 'en').image?.src), artwork, a.id);
  const [release, charges, fobCif] = tradeIntelligenceArticles.map(a => bundledArticle(a.slug.en, 'en'));
  for (const v of [release, charges]) assert.deepEqual([v.lane, v.tradeDesk, v.ctaLabel], ['logistics', undefined, 'Request Shipment Assessment']);
  // FOB/CIF: the Contact page's default agricultural lane, never the Trade Desk (whose open conversation could be product-locked).
  assert.deepEqual([fobCif.lane, fobCif.tradeDesk, fobCif.ctaLabel], ['agriculture', undefined, 'Discuss Your Sourcing Requirements']);
  const fobCifVi = bundledArticle(tradeIntelligenceArticles[2].slug.vi, 'vi');
  assert.deepEqual([fobCifVi.lane, fobCifVi.tradeDesk, fobCifVi.ctaLabel], ['agriculture', undefined, 'Trao đổi nhu cầu thu mua']);
  // The existing articles keep their call to action: no lane.
  const guides = new Set([...tradeIntelligenceArticles, ...commercialIntelligenceArticles]);
  assert.ok(articles.filter(a => !guides.has(a)).every(a => a.lane === undefined));
});

test('body links: every internal link is a real localized page, every external one an https reference', () => {
  const pages = new Set([...articles.flatMap(a => [`/blog/${a.slug.en}`, `/vi/tin-tuc/${a.slug.vi}`]), '/products/dried-cassava-chips', '/products/passion-fruit', '/vi/san-pham/san-lat-kho', '/vi/san-pham/chanh-day', '/contact', '/vi/contact']);
  for (const a of tradeIntelligenceArticles) {
    for (const lang of ['en', 'vi']) {
      for (const href of links(a.body[lang])) {
        if (href.startsWith('https://')) assert.ok(SOURCES.has(href), href);
        else assert.ok(pages.has(href) && href.startsWith(lang === 'vi' ? '/vi/' : '/') && (lang === 'vi' || !href.startsWith('/vi')), `${a.id} ${lang}: ${href}`);
      }
      assert.ok(links(a.body[lang]).some(h => h.startsWith('https://')), `${a.id} ${lang}: visible sources`);
    }
  }
});

test('the worked examples are labelled hypothetical, and the guides promise nothing', () => {
  const [, charges, fobCif] = tradeIntelligenceArticles;
  assert.match(charges.body.en.map(b => b[1]).join(' '), /hypothetical USD 40[\s\S]*not an HMV quotation or an actual carrier tariff/);
  assert.match(charges.body.vi.map(b => b[1]).join(' '), /giả định 40 USD[\s\S]*không phải báo giá HMV/);
  assert.match(JSON.stringify(fobCif.body.en), /made up solely to demonstrate the comparison, not to quote an HMV product or service/);
  assert.match(JSON.stringify(fobCif.body.vi), /không phải giá nông sản hoặc giá dịch vụ HMV/);
  assert.match(JSON.stringify(fobCif.body.en), /Risk still transfers on board the vessel at the shipment port/);
  assert.match(JSON.stringify(tradeIntelligenceArticles[0].body.en), /does not promise exemption from checks or guaranteed customs clearance/);
  // No guarantee, timeline, certification, partner or cargo-category claim in any copy.
  for (const a of tradeIntelligenceArticles) {
    assert.doesNotMatch(text(a), /certified|accredited|licen[sc]ed|dangerous goods|hàng nguy hiểm|JC ?Trans|within \d+ (hours|days)|zero-defect/i, a.id);
    assert.doesNotMatch(text(a).replace(/does not promise exemption from checks or guaranteed customs clearance|không bảo đảm thông quan/gi, ''), /\bguarantee[sd]?\b/i, a.id);
  }
});

test('the Logistics hub lists the guides with the titles of the articles', () => {
  assert.deepEqual(logisticsHub.intelligence.guides.map(g => [g.id, g.slug, g.title]), [...tradeIntelligenceArticles, ...commercialIntelligenceArticles].map(a => [a.id, a.slug.en, a.title]));
});

test('llms.txt lists the three guides at their canonical URLs, and no URL it names is unknown to the site', () => {
  const llms = readFileSync(new URL('../../../../public/llms.txt', import.meta.url), 'utf8');
  for (const a of tradeIntelligenceArticles) {
    assert.ok(llms.includes(`https://www.hmv-global.com/blog/${a.slug.en})`), a.id);
    assert.ok(llms.includes(`https://www.hmv-global.com/vi/tin-tuc/${a.slug.vi})`), a.id);
  }
  assert.match(llms, /Integrated agricultural supply chain and global trading coordination/);
  assert.doesNotMatch(llms, /dangerous|JC Trans|guarantee clearance/i);
});

test('sources: the customs reference is the language version of the national repository; carrier references are labelled as carrier-specific', () => {
  const [release, charges, fobCif] = tradeIntelligenceArticles;
  assert.deepEqual(links(release.body.en).filter(h => h.includes('vntr')), ['https://vntr.moit.gov.vn/procedures/detail/3']);
  assert.deepEqual(links(release.body.vi).filter(h => h.includes('vntr')), ['https://vntr.moit.gov.vn/vi/procedures/detail/3']);
  assert.match(JSON.stringify(release.body.en), /not Vietnamese law and do not apply to other carriers/);
  assert.match(JSON.stringify(release.body.vi), /không phải quy định pháp luật Việt Nam và không áp dụng cho hãng tàu khác/);
  for (const lang of ['en', 'vi']) {
    assert.ok(links(charges.body[lang]).some(h => h.includes('maersk.com/local-information/asia-pacific/vietnam')), `charges ${lang}`);
    assert.ok(links(fobCif.body[lang]).some(h => h.startsWith('https://iccwbo.org/')), `fob/cif ${lang}`);
    // The Guatemala page is only an example of another structure, never a Vietnam tariff.
    assert.match(JSON.stringify(charges.body[lang]), lang === 'en' ? /not a Vietnam tariff/ : /không phải biểu phí tại Việt Nam/);
  }
  for (const a of tradeIntelligenceArticles) assert.doesNotMatch(JSON.stringify(a.body), /vietnamtradeportal|csdl\.logistics/, a.id);
});
