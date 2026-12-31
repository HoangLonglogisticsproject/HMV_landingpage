import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { articleJsonLd, brandMeta, contactMeta, homeMeta, productMeta, siteJsonLd } from '@/views/meta.js';
import { bundledArticle, bundledArticleIndex } from '@/features/articles/bundled.js';
import { copy, products } from '@/data/hmv.js';

const product = id => products.find(p => p.id === id);

// Which page leads with which search, unique titles and the lengths: keyword-map.test.js.
test('titles: the home page speaks for the parent brand, each brand page ends with its name, a product page names the product', () => {
  assert.equal(homeMeta('en').title, 'International B2B Trade & Supply Chain Ecosystem');
  assert.equal(homeMeta('vi').title, 'Hệ sinh thái thương mại B2B & chuỗi cung ứng quốc tế');
  for (const lang of ['en', 'vi']) {
    for (const [id, name] of [['agri-trade', 'HMV Global AgriTrade'], ['border-trade', 'HMV Global Logistics'], ['sourcing', 'HMV Global Sourcing'], ['commerce-network', 'HMV Global Commerce Network']]) {
      assert.ok(brandMeta(lang, id).title.endsWith(` | ${name}`), `${lang} ${id}`);
    }
    // In development, and said so where a searcher reads it first.
    assert.match(brandMeta(lang, 'commerce-network').description, lang === 'en' ? /in development/ : /đang phát triển/);
  }
  assert.equal(productMeta('en', product('bananas')).title, 'Cavendish Banana Supplier in Vietnam for Wholesale Buyers');
  assert.equal(productMeta('vi', product('bananas')).title, 'Nhà cung cấp chuối Cavendish Việt Nam cho người mua B2B');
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
    assert.deepEqual(productMeta(lang, undefined), { title: copy[lang].notfound, description: '' }, lang);
  }
});

// Logistics & supply chain coordination is a capability the four brands share (owner decision, 2026-12), never a fifth brand; the brand is HMV Global Logistics:
// no "HMV Logistics" company, no separate desk.
const STANDALONE_LOGISTICS = ['HMV Logistics', 'Dịch Vụ Logistics Chuyên Biệt', 'Specialized Logistics Solutions', 'Contact Logistics Desk'];

test('no logistics brand beside the four', () => {
  for (const file of ['./brands/BorderTradeView.jsx', './supply-chain/SupplyChainView.jsx', './home/HomeView.jsx', '../data/home.js',
    '../data/ecosystem/brandBorderTrade.js', '../data/ecosystem/ecosystem.js', '../data/ecosystem/architecture.js']) {
    const source = readFileSync(new URL(file, new URL('../../../src/views/', import.meta.url)), 'utf8');
    for (const phrase of STANDALONE_LOGISTICS) assert.ok(!source.includes(phrase), `${file}: ${phrase}`);
  }
});

// What must not reach structured data: people and titles, contact channels of any kind (the management contact is not a
// sales ContactPoint), the retired email domain and numbers, certifications and the old address form.
const UNVERIFIED = ['Ho Quang Minh', 'Hieu Truong', 'Van Nguyen', 'Chairman', 'Managing Director', 'General Manager', 'minhho', '@hmv', '@hmvglobal.com',
  '389 335 577', '389335577', '909 123 456', '902 468 910', 'HMV Logistics', 'certif', 'Floor 5', 'ContactPoint', 'telephone', 'email', 'sameAs', 'aggregateRating', 'review'];

test('site structured data: Organization, its four brands and WebSite, with the approved facts of the register only', () => {
  const json = siteJsonLd('en');
  const [org, site] = JSON.parse(json)['@graph'];
  assert.deepEqual(Object.keys(org).sort(), ['@id', '@type', 'address', 'alternateName', 'brand', 'legalName', 'location', 'logo', 'name', 'taxID', 'url']);
  // The brands as the page names them: a name, what it does and its page. No company of its own is claimed for any of them.
  assert.deepEqual(org.brand.map(({ name, url }) => [name, url]), [
    ['HMV Global AgriTrade', 'https://www.hmv-global.com/ecosystem/agri-trade'], ['HMV Global Logistics', 'https://www.hmv-global.com/logistics'],
    ['HMV Global Sourcing', 'https://www.hmv-global.com/trade-solutions'], ['HMV Global Commerce Network', 'https://www.hmv-global.com/ecosystem/commerce-network'],
  ]);
  for (const brand of org.brand) assert.deepEqual([Object.keys(brand), brand['@type']], [['@type', 'name', 'description', 'url'], 'Brand']);
  assert.equal(JSON.parse(siteJsonLd('vi'))['@graph'][0].brand[1].url, 'https://www.hmv-global.com/vi/logistics');
  assert.equal(org['@id'], 'https://www.hmv-global.com/#organization');
  assert.deepEqual([org.name, org.legalName, org.alternateName, org.taxID, org.url], ['HMV GLOBAL CO., LTD', 'HMV GLOBAL CO., LTD', 'HMV Global', '0319744412', 'https://www.hmv-global.com']);
  assert.deepEqual(org.address, { '@type': 'PostalAddress', streetAddress: '15A/17 Le Thanh Ton Street', addressLocality: 'Sai Gon Ward, Ho Chi Minh City', addressCountry: 'VN' });
  assert.deepEqual(org.location.address, { '@type': 'PostalAddress', streetAddress: '5th Floor, MDA Building, 240 Nguyen Dinh Chinh Street', addressLocality: 'Phu Nhuan Ward, Ho Chi Minh City', addressCountry: 'VN' });
  assert.deepEqual(site.publisher, { '@id': org['@id'] });
  for (const claim of UNVERIFIED) assert.ok(!json.includes(claim), claim);
});

test('contact metadata: the commercial inquiry title and description in both languages, the brand left to the suffix', () => {
  assert.equal(contactMeta('en').title, 'Contact Us: Products, Shipments, Sourcing & Partnerships');
  assert.equal(contactMeta('vi').title, 'Liên hệ: mua nông sản, vận chuyển, tìm nguồn & hợp tác');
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
