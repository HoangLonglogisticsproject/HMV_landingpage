// Locale URL contract (docs/architecture/SEO_I18N_GEO_SPEC.md §2), shared by the Next.js app
// (pages, proxy, next.config) and the tests. Pure: no React, no framework, relative imports only, so every
// runtime can load it as-is.
import { ARTICLE_SLUGS } from '../data/articles/articleSlugs.js';
import { hasOwn, own } from '../lib/own.js';

export const LOCALES = ['en', 'vi'];

// English product id (unchanged URLs) → Vietnamese slug, transliterated from the names in data/hmv.js.
/** @type {Record<string, string>} */
export const PRODUCT_SLUG_VI = {
  'passion-fruit': 'chanh-day',
  'dried-cassava-chips': 'san-lat-kho',
  bananas: 'chuoi-cavendish',
  'dragon-fruit': 'thanh-long',
  spices: 'gia-vi',
  nuts: 'hat-dieu',
  'tapioca-starch': 'tinh-bot-san',
};
// The product groups of the HMV Global AgriTrade catalogue (data/productCategories.js), beside the products: /products/<category>.
/** @type {Record<string, string>} */
export const CATEGORY_SLUG_VI = {
  'fresh-fruit': 'trai-cay-tuoi',
  'spices-cashew-nuts': 'gia-vi-hat-dieu',
  'cassava-starch': 'san-tinh-bot-san',
};
/**
 * Gift parcels for individuals, a service of the parent brand: its Vietnamese address is shared in posts and messages, so it
 * is in Vietnamese. Published on 2026-12-31.
 */
export const GIFTS_PATH = '/send-gifts-from-vietnam';
/** Asking where a parcel is, for whoever has handed one to HMV. */
export const STATUS_PATH = '/parcel-status';
/**
 * Parcels of individuals from Vietnam and to it, priced and registered on the page. A prepared page: it has its route and is not in PAGES, so the
 * public site answers 404 and links to it nowhere (next/pageOpen.ts) until HMV approves it.
 */
export const PARCELS_PATH = '/international-parcels';
/** The other pages whose Vietnamese address is a slug of its own, by English key path. @type {Record<string, string>} */
export const PAGE_SLUG_VI = { [GIFTS_PATH]: '/gui-qua-tu-viet-nam', [STATUS_PATH]: '/tinh-trang-kien-hang', [PARCELS_PATH]: '/gui-hang-quoc-te' };
const PAGE_OF_SLUG = Object.fromEntries(Object.entries(PAGE_SLUG_VI).map(([path, slug]) => [slug, path]));
/** The catalogue of HMV Global AgriTrade, under its brand. */
export const CATALOGUE_PATH = '/ecosystem/agri-trade/products';
/** Every page of the catalogue below it, at /products/<id>: the products, then their groups. @type {Record<string, string>} */
export const CATALOGUE_SLUG_VI = { ...PRODUCT_SLUG_VI, ...CATEGORY_SLUG_VI };
const CATALOGUE_ID = Object.fromEntries(Object.entries(CATALOGUE_SLUG_VI).map(([id, slug]) => [slug, id]));

// Every page's English key path. Products and articles add one key path per item (/products/<id>, /blog/<slug>).
// The brand architecture (data/ecosystem/architecture.js, whose paths these are): Our Ecosystems, the four brands (HMV
// AgriTrade and HMV Global Commerce Network under /ecosystem, HMV Global Logistics at /logistics, HMV Global Sourcing at /trade-solutions,
// the URLs they were indexed under), the capability they share (/supply-chain), the three trade corridors; then the
// catalogue of HMV Global AgriTrade and its product groups.
export const PAGES = ['/', '/about', '/supply-chain', '/trade-solutions', '/activities', '/contact', '/insights',
  '/regulations', '/logistics', '/logistics/vietnam-cambodia-consolidation', '/packaging-logistics', '/privacy',
  '/ecosystem', '/ecosystem/agri-trade', '/ecosystem/commerce-network', '/about/strategic-projects',
  '/corridors', '/corridors/us-vietnam', '/corridors/vietnam-cambodia-global', '/corridors/vietnam-cambodia',
  GIFTS_PATH, STATUS_PATH, '/ecosystem/agri-trade/imports/us',
  CATALOGUE_PATH, ...Object.keys(CATEGORY_SLUG_VI).map(id => `/products/${id}`)];

// Buyer-segment pages under a product (English segment → Vietnamese slug): /products/<id>/<segment>. The product's own
// URL is its default segment, so it keeps the URL it was indexed under. Golden passion fruit serves three buyer groups.
/** @type {Record<string, Record<string, string>>} */
export const PRODUCT_SEGMENTS = {
  'passion-fruit': { foodservice: 'khach-san-nha-hang', retail: 'doi-tac-ban-le' },
};
/** Vietnamese segment slug → English segment, per product id. */
export const SEGMENT_ID = Object.fromEntries(Object.entries(PRODUCT_SEGMENTS).map(([id, segments]) =>
  [id, Object.fromEntries(Object.entries(segments).map(([segment, slug]) => [slug, segment]))]));

/** English key paths of every product page: each product, then its buyer-segment pages. */
export const PRODUCT_PATHS = Object.keys(PRODUCT_SLUG_VI).flatMap(id =>
  [`/products/${id}`, ...Object.keys(own(PRODUCT_SEGMENTS, id) ?? {}).map(segment => `/products/${id}/${segment}`)]);

// Page-scoped locales: single pages that also exist in a language outside LOCALES, by English key path → that page's
// URL. Only these pages carry the language in hreflang and the sitemap; the navigation, the language switcher and every
// other page keep to LOCALES, so no link points to a translation that does not exist.
/** @type {Record<string, Record<string, string>>} */
export const PAGE_LOCALES = {
  '/products/dried-cassava-chips': { 'zh-CN': '/zh-cn/cassava-chips', ko: '/ko/tapioca-chips' },
};
const PAGE_LOCALE_URLS = Object.fromEntries(Object.entries(PAGE_LOCALES).flatMap(([path, urls]) =>
  Object.entries(urls).map(([locale, url]) => [url, { path, locale }])));

/** The page-scoped locales of the page at English key path `path`. */
export const pageLocales = path => Object.keys(own(PAGE_LOCALES, path) ?? {});

// Standalone localized content: original pages in one language only, at their own URL. Unlike PAGE_LOCALES, they are
// not translations of a page, so they have no hreflang set; each is its own canonical, listed in the sitemap.
// The Simplified Chinese dried cassava chips guides and market updates, by slug (data/cassava/cassavaChinaGuides.js), under the
// Chinese procurement page; listed here because that data is too large for the proxy, which loads this module.
export const ZH_CASSAVA_GUIDES = ['procurement-guide', 'quality-guide', 'ethanol-guide', 'china-import-market-2026'];
// The Korean buyer guides, by slug (data/cassava/cassavaKoreaGuides.js), under the Korean procurement page: original Korean
// pages, not translations of the Chinese guides or the EN/VI articles.
export const KO_CASSAVA_GUIDES = ['procurement-guide', 'quality-guide', 'ethanol-guide'];
/** @type {{ locale: string, path: string }[]} */
export const SCOPED_CONTENT_PAGES = [
  { locale: 'ko', path: '/ko/tapioca-market' },
  ...ZH_CASSAVA_GUIDES.map(slug => ({ locale: 'zh-CN', path: `/zh-cn/cassava-chips/${slug}` })),
  ...KO_CASSAVA_GUIDES.map(slug => ({ locale: 'ko', path: `/ko/tapioca-chips/${slug}` })),
];
const CONTENT_PAGE = new Set(SCOPED_CONTENT_PAGES.map(page => page.path));

// URLs without a page of their own, keyed by English path: one permanent redirect each, in every locale (next.config.ts).
// /products: in production it answers 308 to HMV Global AgriTrade, which browsers and search engines keep, so it stays a redirect: a
// page here would show returning and new visitors different things. The catalogue has its own URL, CATALOGUE_PATH.
// /logistics/commerce-cargo: what was a program under logistics is now HMV Global Commerce Network, a brand of its own.
export const INDEX_ALIASES = { '/products': '/ecosystem/agri-trade', '/logistics/commerce-cargo': '/ecosystem/commerce-network', '/blog': '/insights' };

export const localeOf = pathname => (pathname === '/vi' || pathname.startsWith('/vi/') ? 'vi' : 'en');

// Bundled articles have a known slug pair, so links and redirects go straight to the alternate.
// CMS slugs are not known here: they keep their slug and the article route resolves them.
const SLUG_PAIR = Object.fromEntries(Object.values(ARTICLE_SLUGS).flatMap(pair => [[pair.en, pair], [pair.vi, pair]]));
const articleSlug = (slug, locale) => own(SLUG_PAIR, slug)?.[locale] ?? slug;

/**
 * URL of an English key path ('/about', '/products/<id>', '/blog/<slug>') in `locale`. A page-scoped locale has its
 * own URL for its pages only; any other page stays English.
 */
export function localizePath(path, locale) {
  const scoped = own(own(PAGE_LOCALES, path), locale);
  if (scoped) return scoped;
  const [, product, segment] = path.match(/^\/products\/([^/]+)(?:\/([^/]+))?$/) ?? [];
  const slug = path.match(/^\/blog\/([^/]+)$/)?.[1];
  if (locale !== 'vi') return slug ? `/blog/${articleSlug(slug, 'en')}` : path;
  if (path === '/') return '/vi';
  if (product) {
    // A product with buyer segments has pages only at its declared segments: any other name under it (a Vietnamese slug under
    // the English path, an unknown name) is no page, and no URL of another language stands for it: it stays what it is.
    const declared = own(PRODUCT_SEGMENTS, product);
    if (segment && declared && !hasOwn(declared, segment)) return path;
    const tail = segment ? `/${own(own(PRODUCT_SEGMENTS, product), segment) ?? segment}` : '';
    return `/vi/san-pham/${own(CATALOGUE_SLUG_VI, product) ?? product}${tail}`;
  }
  if (path === '/products') return '/vi/san-pham';
  if (slug) return `/vi/tin-tuc/${articleSlug(slug, 'vi')}`;
  if (path === '/blog') return '/vi/tin-tuc';
  return `/vi${own(PAGE_SLUG_VI, path) ?? path}`;
}

/** Whether `segment` is one of the English segment keys the product has: an own key, never an inherited name. */
export const isProductSegment = (id, segment) => hasOwn(own(PRODUCT_SEGMENTS, id), segment);

/**
 * The buyer segment of a product's page URL, in either language: the product's own URL is its default segment (`export`),
 * a segment page its segment, anything else (another product, another page, an unknown or inherited name) none.
 */
export function segmentOfPage(pathname, id = 'passion-fruit') {
  const parts = delocalizePath(pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname).path.split('/');
  if (parts[1] !== 'products' || parts[2] !== id || parts.length > 4 || !hasOwn(PRODUCT_SEGMENTS, id)) return undefined;
  if (parts.length === 3) return 'export';
  return isProductSegment(id, parts[3]) ? parts[3] : undefined;
}

/** The English segment a Vietnamese product URL names: its Vietnamese slug, or (legacy /vi/products form) the English key. */
function segmentKey(collection, id, segment) {
  const fromSlug = own(own(SEGMENT_ID, id), segment);
  if (fromSlug) return fromSlug;
  return collection === 'products' && isProductSegment(id, segment) ? segment : undefined;
}

/** The English key path of a Vietnamese product URL, or undefined for a segment the product does not have in this form
 * (an English key under /vi/san-pham): that URL stays what it is, no page and no redirect. */
function productKeyPath(collection, slug, segment) {
  if (!slug) return '/products';
  const id = own(CATALOGUE_ID, slug) ?? slug;
  if (!segment) return `/products/${id}`;
  const key = segmentKey(collection, id, segment);
  return key ? `/products/${id}/${key}` : undefined;
}

/** English key path and locale of a URL path, including legacy forms (/index.html, /en/…, /vi/products/…, /vi/blog/…). */
export function delocalizePath(pathname) {
  let p = pathname === '/index.html' ? '/' : pathname;
  if (p === '/en' || p.startsWith('/en/')) p = p.slice(3) || '/';
  const scoped = own(PAGE_LOCALE_URLS, p);
  if (scoped) return scoped;
  if (localeOf(p) !== 'vi') return { path: p, locale: 'en' };
  const rest = p.slice(3) || '/';
  const [, collection, slug, segment] = rest.match(/^\/(san-pham|products|tin-tuc|blog)(?:\/([^/]+))?(?:\/([^/]+))?$/) ?? [];
  if (!collection) return { path: own(PAGE_OF_SLUG, rest) ?? rest, locale: 'vi' };
  if (collection === 'san-pham' || collection === 'products') return { path: productKeyPath(collection, slug, segment) ?? rest, locale: 'vi' };
  return segment ? { path: rest, locale: 'vi' } : { path: slug ? `/blog/${slug}` : '/blog', locale: 'vi' };
}

const withQuery = (path, params) => {
  const query = params.toString();
  return query ? `${path}?${query}` : path;
};

/** Canonical URL of a request: legacy prefixes, `?lang=` and collection aliases resolved in one step, `lang` dropped. */
export function canonicalUrl(pathname, search = '') {
  const params = new URLSearchParams(search);
  const requested = params.get('lang');
  params.delete('lang');
  // A standalone content page exists in its one language: `lang` changes nothing.
  if (CONTENT_PAGE.has(pathname)) return withQuery(pathname, params);
  const { path, locale } = delocalizePath(pathname);
  return withQuery(localizePath(own(INDEX_ALIASES, path) ?? path, LOCALES.includes(requested) ? requested : locale), params);
}

/** Redirect target for a legacy URL, or null when the URL is already canonical. */
export function legacyRedirect(pathname, search = '') {
  const target = canonicalUrl(pathname, search);
  return target === withQuery(pathname, new URLSearchParams(search)) ? null : target;
}

/** The current page in `locale`: `lang` dropped, other query parameters kept. The caller appends the #hash. */
export function switchHref(pathname, search, locale) {
  const params = new URLSearchParams(search);
  params.delete('lang');
  return withQuery(localizePath(delocalizePath(pathname).path, locale), params);
}
