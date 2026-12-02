import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { articles, findArticle } from './articles.js';
import { tradeIntelligenceArticles } from './tradeIntelligenceArticles.js';
import { logisticsHub } from './logisticsServices.js';
import { localizePath } from '../i18n/routes.js';
import { bundledArticle, bundledArticleIndex } from '../features/articles/bundled.js';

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
  assert.deepEqual(articles.slice(-3).map(a => a.id), tradeIntelligenceArticles.map(a => a.id));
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

test('views: no cover (the text layout), the organization as author, and the call to action of each guide', () => {
  for (const a of tradeIntelligenceArticles) {
    for (const lang of ['en', 'vi']) {
      const view = bundledArticle(a.slug[lang], lang);
      assert.equal(view.image, null, `${a.id} ${lang}`);
      assert.equal(view.author, null);
      assert.equal(view.product, undefined);
    }
  }
  const [release, charges, fobCif] = tradeIntelligenceArticles.map(a => bundledArticle(a.slug.en, 'en'));
  for (const v of [release, charges]) assert.deepEqual([v.lane, v.tradeDesk, v.ctaLabel], ['logistics', undefined, 'Request Shipment Assessment']);
  assert.deepEqual([fobCif.lane, fobCif.tradeDesk, fobCif.ctaLabel], [undefined, 'en_fob_cif_guide', 'Open HMV Trade Desk']);
  assert.equal(bundledArticle(tradeIntelligenceArticles[2].slug.vi, 'vi').tradeDesk, 'vi_fob_cif_guide');
  // The existing articles keep their call to action: no lane.
  assert.ok(articles.slice(0, -3).every(a => a.lane === undefined));
});

test('body links: every internal link is a real localized page, every external one an https reference', () => {
  const pages = new Set([...articles.flatMap(a => [`/blog/${a.slug.en}`, `/vi/tin-tuc/${a.slug.vi}`]), '/products/dried-cassava-chips', '/products/passion-fruit', '/vi/san-pham/san-lat-kho', '/vi/san-pham/chanh-day']);
  for (const a of tradeIntelligenceArticles) {
    for (const lang of ['en', 'vi']) {
      for (const href of links(a.body[lang])) {
        if (href.startsWith('https://')) assert.match(href, /^https:\/\/(vietnamtradeportal\.gov\.vn|www\.maersk\.com|csdl\.logistics\.gov\.vn|library\.iccwbo\.org)\//, href);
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
  assert.deepEqual(logisticsHub.intelligence.guides.map(g => [g.id, g.slug, g.title]), tradeIntelligenceArticles.map(a => [a.id, a.slug.en, a.title]));
});

test('llms.txt lists the three guides at their canonical URLs, and no URL it names is unknown to the site', () => {
  const llms = readFileSync(new URL('../../public/llms.txt', import.meta.url), 'utf8');
  for (const a of tradeIntelligenceArticles) {
    assert.ok(llms.includes(`https://www.hmv-global.com/blog/${a.slug.en})`), a.id);
    assert.ok(llms.includes(`https://www.hmv-global.com/vi/tin-tuc/${a.slug.vi})`), a.id);
  }
  assert.match(llms, /Integrated agricultural supply chain and global trading coordination/);
  assert.doesNotMatch(llms, /dangerous|JC Trans|guarantee clearance/i);
});
