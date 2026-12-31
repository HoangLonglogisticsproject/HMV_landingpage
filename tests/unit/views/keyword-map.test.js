import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { aboutSeo } from '@/data/company/about.js';
import { CORRIDOR_IDS, corridorPath } from '@/data/ecosystem/architecture.js';
import { products } from '@/data/hmv.js';
import { CATEGORY_IDS } from '@/data/productCategories.js';
import { importMeta } from '@/data/agriImports.js';
import { PAGES, PRODUCT_PATHS } from '@/i18n/routes.js';
import {
  activitiesMeta, brandMeta, catalogueMeta, categoryMeta, consolidationMeta, contactMeta, corridorMeta, corridorsMeta, ecosystemMeta, giftsMeta, homeMeta, insightsMeta, packagingMeta,
  privacyMeta, productMeta, regulationsMeta, statusMeta, strategicProjectsMeta, supplyChainMeta,
} from '@/views/meta.js';

// The keyword map (docs/architecture/SEO_KEYWORD_MAP.md) against the titles and descriptions the pages are published with:
// the document is the source, this test reads its tables.
const DOC = readFileSync('docs/architecture/SEO_KEYWORD_MAP.md', 'utf8').replaceAll('\r', ''); // vitest runs from the repository root
/** The table rows of the section `heading`, as cells. */
const rowsOf = heading =>
  DOC.split(/\n## /).find(section => section.startsWith(heading)).split('\n').filter(line => line.startsWith('|')).map(line => line.split('|').slice(1, -1).map(cell => cell.trim()));
const MAP = rowsOf('The map').filter(([page]) => page.startsWith('`/')).map(([page, en, vi]) => ({ page: page.replaceAll('`', ''), keyword: { en, vi } }));
const RESERVED = rowsOf('Reserved words').filter(row => row[3].startsWith('`/'))
  .map(([owner, en, vi, pages]) => ({ owner, words: { en: en.split(', '), vi: vi.split(', ') }, pages: pages.replaceAll('`', '').split(' ') }));

/** The page's title and description, as its route's metadata has them. */
const META = {
  '/': homeMeta,
  '/about': lang => aboutSeo[lang],
  '/about/strategic-projects': strategicProjectsMeta,
  '/activities': activitiesMeta,
  '/contact': contactMeta,
  '/corridors': corridorsMeta,
  '/ecosystem': ecosystemMeta,
  '/ecosystem/agri-trade': lang => brandMeta(lang, 'agri-trade'),
  '/ecosystem/agri-trade/products': catalogueMeta,
  '/ecosystem/commerce-network': lang => brandMeta(lang, 'commerce-network'),
  '/ecosystem/agri-trade/imports/us': lang => importMeta(lang, 'us'),
  // The title of the year; the season's: tests/unit/views/gift-parcels.test.js.
  '/send-gifts-from-vietnam': lang => giftsMeta(lang, false),
  '/parcel-status': statusMeta,
  '/insights': insightsMeta,
  '/logistics': lang => brandMeta(lang, 'border-trade'),
  '/logistics/vietnam-cambodia-consolidation': consolidationMeta,
  '/packaging-logistics': packagingMeta,
  '/privacy': privacyMeta,
  '/regulations': regulationsMeta,
  '/supply-chain': supplyChainMeta,
  '/trade-solutions': lang => brandMeta(lang, 'sourcing'),
  ...Object.fromEntries(CORRIDOR_IDS.map(id => [corridorPath(id), lang => corridorMeta(lang, id)])),
  ...Object.fromEntries(CATEGORY_IDS.map(id => [`/products/${id}`, lang => categoryMeta(lang, id)])),
  ...Object.fromEntries(PRODUCT_PATHS.map(path => {
    const [, , id, segment] = path.split('/');
    return [path, lang => productMeta(lang, products.find(product => product.id === id), segment)];
  })),
};
/** A title without the brand's name a brand page ends with (seo.ts adds the parent's to the others). */
const plain = title => title.replace(/ \| HMV Global .+$/, '');
const INDEXED = [...PAGES, ...PRODUCT_PATHS];
const LANGS = ['en', 'vi'];

/** A text as lower-case words without punctuation: "U.S." is "us", "Vietnam–Cambodia" two words, "F&B" one ("fb"). */
const words = text => text.toLowerCase().replaceAll(/[.&]/g, '').split(/[^\p{L}\p{N}]+/u).filter(Boolean);
/** The words as one line to search in; a plural "s" makes no difference. */
const line = text => ` ${words(text).join(' ')} `.replaceAll(/s(?= )/g, '');
const has = (text, phrase) => line(text).includes(line(phrase));

test('every indexed page of the site has one row in the map, and nothing else has', () => {
  const pages = [...INDEXED].sort((a, b) => a.localeCompare(b));
  assert.deepEqual(MAP.map(row => row.page).sort((a, b) => a.localeCompare(b)), pages);
  assert.deepEqual(Object.keys(META).sort((a, b) => a.localeCompare(b)), pages);
});

test('no two pages lead with the same keyword, in either language', () => {
  for (const lang of LANGS) {
    const keywords = MAP.map(row => line(row.keyword[lang]));
    assert.equal(new Set(keywords).size, keywords.length, lang);
  }
});

test("a page's title carries every word of its keyword (the site's name is in every title)", () => {
  const missing = MAP.flatMap(({ page, keyword }) => LANGS.flatMap(lang => {
    const title = `${plain(META[page](lang).title)} | HMV Global`;
    return words(keyword[lang]).filter(word => !has(title, word)).map(word => `${lang} ${page}: "${word}" is not in "${title}"`);
  }));
  assert.deepEqual(missing, []);
});

test("a brand's reserved words are in no other page's title", () => {
  assert.deepEqual(RESERVED.map(row => row.owner), ['HMV Global', 'HMV Global AgriTrade', 'HMV Global Logistics', 'HMV Global Sourcing', 'HMV Global Commerce Network']);
  // The parent brand owns its two pages only; a brand also what is under its own.
  const owns = (pages, page) => pages.some(own => page === own || (!pages.includes('/') && page.startsWith(`${own}/`)));
  const taken = RESERVED.flatMap(({ owner, words: reserved, pages }) =>
    INDEXED.filter(page => page !== '/contact' && !owns(pages, page)).flatMap(page => LANGS.flatMap(lang => {
      const title = plain(META[page](lang).title);
      return reserved[lang].filter(word => has(title, word)).map(word => `${lang} ${page}: "${title}" uses "${word}" of ${owner}`);
    })));
  assert.deepEqual(taken, []);
});

test('titles and descriptions: each its own, within what a result page shows', () => {
  for (const lang of LANGS) {
    const metas = INDEXED.map(page => ({ page, ...META[page](lang) }));
    for (const key of ['title', 'description']) assert.equal(new Set(metas.map(meta => meta[key])).size, metas.length, `${lang} ${key}`);
    // The title before " | HMV Global", or before the brand's own name.
    assert.deepEqual(metas.filter(({ title }) => plain(title).length > 60).map(({ page, title }) => `${page}: ${title}`), [], lang);
    assert.deepEqual(metas.filter(({ description }) => description.length < 70 || description.length > 160).map(({ page, description }) => `${page}: ${description.length}`), [], lang);
  }
});
