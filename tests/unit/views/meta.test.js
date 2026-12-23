import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { articleJsonLd, contactMeta, homeMeta, logisticsMeta, productMeta, siteJsonLd, supplyChainMeta, tradeSolutionsMeta } from '@/views/meta.js';
import { bundledArticle, bundledArticleIndex } from '@/features/articles/bundled.js';
import { copy, products } from '@/data/hmv.js';

test('descriptions: Trade Solutions differs from Supply Chain; product descriptions are filled and unique', () => {
  for (const lang of ['en', 'vi']) {
    assert.notDeepEqual(tradeSolutionsMeta(lang), supplyChainMeta(lang), lang);
    assert.notEqual(tradeSolutionsMeta(lang).description, supplyChainMeta(lang).description, lang);
    const descriptions = products.map(p => productMeta(lang, p).description);
    assert.equal(descriptions.length, 7, lang);
    assert.ok(descriptions.every(d => d.trim()), lang);
    assert.equal(new Set(descriptions).size, descriptions.length, lang);
  }
});

const product = id => products.find(p => p.id === id);

test('titles: main commercial pages and the seven products are unique per language', () => {
  for (const lang of ['en', 'vi']) {
    const pages = [homeMeta, supplyChainMeta, tradeSolutionsMeta, logisticsMeta].map(m => m(lang).title);
    assert.equal(new Set(pages).size, pages.length, lang);
    const titles = products.map(p => productMeta(lang, p).title);
    assert.equal(new Set(titles).size, 7, lang);
  }
  assert.equal(productMeta('en', product('bananas')).title, 'Vietnam Cavendish Bananas Sourcing for Wholesale Buyers');
  assert.equal(productMeta('vi', product('bananas')).title, 'Chuối Cavendish Việt Nam cho nhu cầu thu mua B2B');
});

test('buyer pages: their own titles; Dried Cassava Chips and Tapioca Starch never share one', () => {
  assert.equal(productMeta('en', product('passion-fruit')).title, 'Golden Passion Fruit Supplier from Vietnam');
  assert.equal(productMeta('vi', product('passion-fruit')).title, 'Nhà cung ứng chanh dây vàng Việt Nam');
  // One title and description per buyer segment; the product's own URL is the export one.
  for (const lang of ['en', 'vi']) {
    const metas = ['export', 'foodservice', 'retail'].map(segment => productMeta(lang, product('passion-fruit'), segment));
    assert.deepEqual(metas[0], productMeta(lang, product('passion-fruit')), lang);
    assert.equal(new Set(metas.map(m => m.title)).size, 3, lang);
    assert.equal(new Set(metas.map(m => m.description)).size, 3, lang);
  }
  assert.equal(productMeta('en', product('dried-cassava-chips')).title, 'Dried Cassava Chips Supplier in Vietnam');
  assert.equal(productMeta('vi', product('dried-cassava-chips')).title, 'Nhà cung cấp sắn lát khô B2B tại Việt Nam');
  for (const lang of ['en', 'vi']) {
    assert.notEqual(productMeta(lang, product('dried-cassava-chips')).title, productMeta(lang, product('tapioca-starch')).title, lang);
  }
});

test('product metadata: an unknown product falls back to the not-found heading', () => {
  for (const lang of ['en', 'vi']) {
    assert.deepEqual(productMeta(lang, undefined), { title: copy[lang].notfound, description: copy[lang].chainText }, lang);
  }
});

// Logistics Services is one of HMV Global's three business lines (owner decision, 2026-12), never a second brand: no
// "HMV Logistics" company, no separate desk.
const STANDALONE_LOGISTICS = ['HMV Logistics', 'Dịch Vụ Logistics Chuyên Biệt', 'Specialized Logistics Solutions', 'Contact Logistics Desk'];

test('HMV Global is the only entity on the logistics pages', () => {
  for (const file of ['./logistics/LogisticsView.jsx', '../data/logistics/logisticsServices.js', './supply-chain/SupplyChainView.jsx',
    '../data/ecosystem/ecosystem.js', '../data/ecosystem/architecture.js']) {
    const source = readFileSync(new URL(file, new URL('../../../src/views/', import.meta.url)), 'utf8');
    for (const phrase of STANDALONE_LOGISTICS) assert.ok(!source.includes(phrase), `${file}: ${phrase}`);
  }
});

// What must not reach structured data: people and titles, contact channels of any kind (the management contact is not a
// sales ContactPoint), the retired email domain and numbers, certifications and the old address form.
const UNVERIFIED = ['Ho Quang Minh', 'Hieu Truong', 'Van Nguyen', 'Chairman', 'Managing Director', 'General Manager', 'minhho', '@hmv', '@hmvglobal.com',
  '389 335 577', '389335577', '909 123 456', '902 468 910', 'HMV Logistics', 'certif', 'Floor 5', 'ContactPoint', 'telephone', 'email', 'sameAs', 'aggregateRating', 'review'];

test('site structured data: Organization and WebSite with the approved facts of the register only', () => {
  const json = siteJsonLd();
  const [org, site] = JSON.parse(json)['@graph'];
  assert.deepEqual(Object.keys(org).sort(), ['@id', '@type', 'address', 'alternateName', 'legalName', 'location', 'logo', 'name', 'taxID', 'url']);
  assert.equal(org['@id'], 'https://www.hmv-global.com/#organization');
  assert.deepEqual([org.name, org.legalName, org.alternateName, org.taxID, org.url], ['HMV GLOBAL CO., LTD', 'HMV GLOBAL CO., LTD', 'HMV Global', '0319744412', 'https://www.hmv-global.com']);
  assert.deepEqual(org.address, { '@type': 'PostalAddress', streetAddress: '15A/17 Le Thanh Ton Street', addressLocality: 'Sai Gon Ward, Ho Chi Minh City', addressCountry: 'VN' });
  assert.deepEqual(org.location.address, { '@type': 'PostalAddress', streetAddress: '5th Floor, MDA Building, 240 Nguyen Dinh Chinh Street', addressLocality: 'Phu Nhuan Ward, Ho Chi Minh City', addressCountry: 'VN' });
  assert.deepEqual(site.publisher, { '@id': org['@id'] });
  for (const claim of UNVERIFIED) assert.ok(!json.includes(claim), claim);
});

test('contact metadata: the commercial inquiry title and description in both languages, the brand left to the suffix', () => {
  assert.equal(contactMeta('en').title, 'Contact – Agricultural Trading & Logistics Inquiries');
  assert.equal(contactMeta('vi').title, 'Liên hệ – Thu mua nông sản và Logistics');
  for (const lang of ['en', 'vi']) {
    const { title, description } = contactMeta(lang);
    assert.ok(!title.includes('HMV Global'));
    assert.ok(description.length <= 160 && description.includes('HMV Global'), description);
    assert.doesNotMatch(description, /\d+ ?(hours|giờ)|guarantee/i);
  }
});

test('article structured data: absolute image; no </script>', () => {
  const article = { title: 'T</script>', date: { iso: '2026-10-01' }, image: { src: '/media/x.jpg' }, author: null };
  const json = articleJsonLd('vi', article);
  assert.ok(!json.includes('</script>'));
  // `<` is escaped as a JSON unicode escape, so the parsed title is unchanged.
  assert.equal(JSON.parse(json).headline, 'T</script>');
  assert.equal(JSON.parse(json).image, 'https://www.hmv-global.com/media/x.jpg');
});

test('article dates: dateModified only where the article records one, the publication date kept', () => {
  const base = { title: 'T', image: null, author: null };
  // A CMS article, or a bundled one never revised, has no modified date: nothing is invented.
  assert.deepEqual(Object.keys(JSON.parse(articleJsonLd('en', { ...base, date: { iso: '2026-10-01' } }))).filter(key => key.startsWith('date')), ['datePublished']);
  const revised = JSON.parse(articleJsonLd('en', { ...base, date: { iso: '2026-12-03', modified: '2026-12-03' } }));
  assert.deepEqual([revised.datePublished, revised.dateModified], ['2026-12-03', '2026-12-03']);
  // Through the bundled articles: only the quotation guide, in both languages, and it never replaces the publication date.
  for (const slugs of bundledArticleIndex()) {
    for (const [lang, slug] of Object.entries(slugs)) {
      const { datePublished, dateModified } = JSON.parse(articleJsonLd(lang, bundledArticle(slug, lang)));
      assert.equal(dateModified, ['comparing-agricultural-supplier-quotations', 'so-sanh-bao-gia-nha-cung-cap-nong-san'].includes(slug) ? '2026-12-03' : undefined, slug);
      assert.ok(datePublished, slug);
    }
  }
});

test('article author: the CMS name exactly, as a Person with no role, title or affiliation', () => {
  // authorRole is not part of the view (features/articles/api.js); it must not appear even if it were passed.
  const article = { title: 'T', date: { iso: '2026-10-01' }, image: null, author: 'An Nguyen', authorRole: 'Trade analyst' };
  const json = articleJsonLd('en', article);
  assert.deepEqual(JSON.parse(json).author, { '@type': 'Person', name: 'An Nguyen' });
  assert.ok(!json.includes('Trade analyst'));
});

test('article author: without a CMS author, the organization, never a person from the site', () => {
  for (const slugs of bundledArticleIndex()) {
    for (const [lang, slug] of Object.entries(slugs)) {
      const json = articleJsonLd(lang, bundledArticle(slug, lang));
      const { author } = JSON.parse(json);
      assert.deepEqual(Object.keys(author).sort(), ['@id', '@type', 'alternateName', 'logo', 'name', 'url'], slug);
      assert.equal(author['@type'], 'Organization', slug);
      for (const claim of UNVERIFIED) assert.ok(!json.includes(claim), `${slug}: ${claim}`);
    }
  }
});
