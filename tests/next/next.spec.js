// @ts-check
import { test, expect } from '../support/e2e.js';
import { articles } from '../../src/data/articles/articles.js';
import { LOCALES, PAGES, PAGE_LOCALES, PRODUCT_PATHS, SCOPED_CONTENT_PAGES, localizePath, pageLocales } from '../../src/i18n/routes.js';
import { abs, head, tags } from './html.js';

/**
 * Next.js site in EN and VI, plus the page-scoped cassava pages (zh-CN, ko) and the Korean market page: server HTML,
 * status codes, redirects, noindex, client islands and the language switch.
 * Run with playwright.next.config.js (never against the production domain).
 */

// Every indexable URL, from the route contract: each page, product and article in each language, each page in its
// page-scoped locales, and each standalone content page (its key is its own URL).
const KEYS = [...PAGES, ...PRODUCT_PATHS, ...articles.map(a => `/blog/${a.slug.en}`)];
const SCOPED = Object.entries(PAGE_LOCALES).flatMap(([key, urls]) => Object.entries(urls).map(([lang, path]) => ({ key, lang, path })));
const CONTENT = SCOPED_CONTENT_PAGES.map(({ locale, path }) => ({ key: path, lang: locale, path }));
const URLS = [...LOCALES.flatMap(lang => KEYS.map(key => ({ key, lang, path: localizePath(key, lang) }))), ...SCOPED, ...CONTENT];
// A page's hreflang set: EN, VI, its page-scoped locales and x-default; none for a standalone content page.
const hreflangOf = key => {
  if (CONTENT.some(page => page.key === key)) return {};
  const en = abs(localizePath(key, 'en'));
  const scoped = pageLocales(key).map(lang => [lang, abs(localizePath(key, lang))]);
  return { en, vi: abs(localizePath(key, 'vi')), ...Object.fromEntries(scoped), 'x-default': en };
};

// Server-rendered pages: everything a crawler or link preview needs is in the HTML, before any JavaScript.
for (const { key, lang, path } of URLS) {
  test(`server HTML ${path}`, async ({ request }) => {
    const res = await request.get(path, { maxRedirects: 0 });
    expect(res.status()).toBe(200);
    const html = await res.text();
    const h = head(html);
    expect(h.lang).toBe(lang);
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(h.h1).toBeTruthy();
    expect(h.title).toMatch(/. \| HMV Global( AgriTrade| Logistics| Sourcing| Commerce Network)?$/);
    expect(h.title.split(' | '), 'one brand suffix (D-06)').toHaveLength(2);
    expect(h.description).toBeTruthy();
    expect(h.canonical).toBe(abs(path));
    expect(h.hreflang).toEqual(hreflangOf(key));
    // The content is in the server HTML, not made by the browser.
    expect(html).toContain('/_next/static/');
    expect(html).not.toContain('<div id="root"></div>');
  });
}

// Spot checks of the visible copy (the full check compares every page).
const COPY = [
  { path: '/', h1: 'HMV Global An international B2B trade ecosystem', title: 'International B2B Trade & Supply Chain Ecosystem | HMV Global' },
  { path: '/vi', h1: 'HMV Global Hệ sinh thái thương\u00a0mại B2B quốc\u00a0tế', title: 'Hệ sinh thái thương mại B2B & chuỗi cung ứng quốc tế | HMV Global' },
  { path: '/ecosystem', h1: 'One parent brand, four specialised brands', title: 'Our Ecosystems: One Parent Brand, Four B2B Brands | HMV Global' },
  { path: '/ecosystem/agri-trade', title: 'Vietnam Agricultural Products Supplier | HMV Global AgriTrade' },
  { path: '/vi/ecosystem/agri-trade', title: 'Nhà cung ứng nông sản Việt Nam cho B2B | HMV Global AgriTrade' },
  { path: '/logistics', title: 'International Freight & Customs, U.S. Focus | HMV Global Logistics' },
  { path: '/vi/logistics', title: 'Vận tải quốc tế chuyên tuyến Mỹ & hải quan | HMV Global Logistics' },
  { path: '/ecosystem/commerce-network', title: 'B2B Cargo & Fulfillment Network | HMV Global Commerce Network' },
  { path: '/vi/ecosystem/commerce-network', title: 'Mạng lưới cargo & fulfillment B2B | HMV Global Commerce Network' },
  { path: '/about', h1: 'About HMV Global', title: 'About Us: Vision, Values & Founding Team | HMV Global' },
  { path: '/vi/about', h1: 'Về HMV Global', title: 'Giới thiệu: tầm nhìn, giá trị và đội ngũ sáng lập | HMV Global' },
  { path: '/contact', h1: 'Your next trade starts here.', title: 'Contact Us: Products, Shipments, Sourcing & Partnerships | HMV Global' },
  { path: '/vi/contact', h1: 'Cùng mở ra cơ hội thương mại.', title: 'Liên hệ: mua nông sản, vận chuyển, tìm nguồn & hợp tác | HMV Global' },
  { path: '/vi/supply-chain', h1: 'Điều phối logistics và chuỗi cung ứng phía sau mọi thương hiệu HMV', title: 'Điều phối logistics & chuỗi cung ứng từ Việt Nam | HMV Global' },
  { path: '/ecosystem/agri-trade/products', h1: 'The HMV Global AgriTrade product catalogue', title: 'Product Catalogue: Vietnamese Fruit, Spices & Cassava | HMV Global' },
  { path: '/products/fresh-fruit', h1: 'Fresh fruit from Vietnam for importers and distributors', title: 'Vietnam Fresh Fruit Supplier for Importers | HMV Global' },
  { path: '/vi/san-pham/hat-dieu', h1: 'Hạt điều', title: 'Nhà cung cấp hạt điều Việt Nam cho người mua B2B | HMV Global' },
  { path: '/products/nuts', h1: 'Cashew nuts', title: 'Vietnam Cashew Nut Supplier for Wholesale Buyers | HMV Global' },
  { path: '/products/passion-fruit', h1: 'Vietnam Golden Passion Fruit Supplier', title: 'Golden Passion Fruit Supplier from Vietnam | HMV Global' },
  { path: '/vi/san-pham/chanh-day', h1: 'Nhà cung ứng chanh dây vàng Việt Nam', title: 'Nhà cung ứng chanh dây vàng Việt Nam | HMV Global' },
  { path: '/products/passion-fruit/foodservice', h1: 'Golden Passion Fruit for Professional Food & Beverage', title: 'Golden Passion Fruit for Hotels & Foodservice | HMV Global' },
  { path: '/vi/san-pham/chanh-day/khach-san-nha-hang', h1: 'Chanh dây vàng cho ẩm thực và đồ uống chuyên nghiệp', title: 'Chanh dây vàng cho khách sạn & F&B | HMV Global' },
  { path: '/products/passion-fruit/retail', h1: 'Golden Passion Fruit for Retail & Distribution', title: 'Golden Passion Fruit Supplier for Retailers | HMV Global' },
  { path: '/vi/san-pham/chanh-day/doi-tac-ban-le', h1: 'Chanh dây vàng cho đối tác phân phối và bán lẻ', title: 'Nhà cung ứng chanh dây vàng cho đối tác bán lẻ | HMV Global' },
  { path: '/products/dried-cassava-chips', h1: 'Bulk Dried Cassava Chips Supply Managed by HMV Global', title: 'Dried Cassava Chips Supplier in Vietnam | HMV Global' },
  { path: '/vi/san-pham/san-lat-kho', h1: 'Nguồn cung sắn lát khô số lượng lớn do HMV Global điều phối', title: 'Nhà cung cấp sắn lát khô B2B tại Việt Nam | HMV Global' },
  { path: '/vi/tin-tuc/xuat-khau-chanh-day-eu', title: 'Xuất khẩu Chanh dây sang Châu Âu: Tiêu chuẩn GlobalGAP và câu chuyện của HMV Global. | HMV Global' },
  // Decision D-06: one brand suffix, added by the title template.
  { path: '/vi/packaging-logistics', title: 'Đóng gói xuất khẩu, pallet ISPM 15 & đóng container | HMV Global' },
];

for (const p of COPY) {
  test(`copy ${p.path}`, async ({ request }) => {
    const h = head(await (await request.get(p.path)).text());
    expect(h.title).toBe(p.title);
    if (p.h1) expect(h.h1).toBe(p.h1);
  });
}

// Home › (Our Ecosystems, a brand, the shared capability) › the page, as the visible trail; the home page has none, nor do the
// page-scoped Chinese and Korean pages (their own chrome).
test('every inner page of the site carries its breadcrumb trail as structured data: from the home page to itself', async ({ request }) => {
  for (const { key, lang, path } of URLS.filter(u => LOCALES.includes(u.lang))) {
    const { breadcrumb } = head(await (await request.get(path)).text());
    if (key === '/') {
      expect(breadcrumb, path).toBeUndefined();
      continue;
    }
    expect(breadcrumb?.length, path).toBeGreaterThanOrEqual(2);
    expect(breadcrumb?.[0], path).toEqual([lang === 'vi' ? 'Trang chủ' : 'Home', abs(localizePath('/', lang))]);
    expect(breadcrumb?.at(-1)?.[1], path).toBe(abs(path));
    // Every step is an indexed page in the page's language, each once.
    const steps = breadcrumb?.map(([, url]) => url) ?? [];
    expect(new Set(steps).size, path).toBe(steps.length);
    for (const url of steps) expect(URLS.some(u => u.lang === lang && abs(u.path) === url), `${path} ← ${url}`).toBe(true);
  }
});

test('articles carry Article structured data in their language', async ({ request }) => {
  for (const { key, lang, path } of URLS.filter(u => u.key.startsWith('/blog/'))) {
    const h = head(await (await request.get(path)).text());
    // Bundled articles have no author: the organization, never a person taken from the site.
    expect(h.jsonLd, key).toMatchObject({ '@type': 'Article', inLanguage: lang, headline: h.h1, author: { '@type': 'Organization' } });
  }
});

// Every page of the site: a link in it stays in its language (the page-scoped Chinese and Korean pages are the exception).
test('internal links in Vietnamese pages point to Vietnamese URLs, in English pages to English ones', async ({ request }) => {
  const own = { en: href => !/^\/vi(\/|$)/.test(href), vi: href => /^\/vi([/?#]|$)/.test(href) };
  for (const { lang, path } of URLS.filter(u => u.lang in own)) {
    const html = await (await request.get(path)).text();
    // The language menu (hrefLang) leads to the other languages on purpose; a download is one file for both.
    const hrefs = tags(html, 'a').filter(a => a.href?.startsWith('/') && !a.hreflang && a.download === undefined).map(a => a.href);
    expect(hrefs.length, path).toBeGreaterThan(5);
    expect(hrefs.filter(href => !own[lang](href)), path).toEqual([]);
  }
});

// Unknown URLs: a real 404 (not the SPA's 200), noindex, and a chrome-less English 404 page,
// server-rendered (app/global-not-found.tsx). Unknown products and articles are not generated (dynamicParams = false).
const NOT_FOUND = ['/this-page-does-not-exist', '/vi/trang-khong-ton-tai', '/about/extra', '/products/unknown', '/products/passion-fruit/wholesale', '/products/bananas/retail', '/vi/san-pham/chanh-day/foodservice', '/vi/san-pham/chuoi-cavendish/doi-tac-ban-le',
  '/vi/san-pham/unknown'];
for (const path of NOT_FOUND) {
  test(`404 ${path}`, async ({ request }) => {
    const res = await request.get(path, { maxRedirects: 0 });
    expect(res.status()).toBe(404);
    const html = await res.text();
    const h = head(html);
    expect(h.lang).toBe('en');
    expect(h.title).toBe('Page not found | HMV Global');
    expect(h.h1).toBe('Page not found');
    expect(h.robots).toContain('noindex');
    expect(html).toContain('class="not-found"');
    expect(html).not.toContain('class="site-nav"');
    expect(tags(html, 'a').some(a => a.href === '/')).toBe(true);
  });
}

// Unknown article slugs reach the article route (dynamicParams = true, for new CMS articles): 404 and noindex, with
// Next.js's default 404 body rendered on the client (two root layouts; architecture §10, decision D-17).
const ARTICLE_NOT_FOUND = ['/blog/unknown', '/vi/tin-tuc/unknown'];
for (const path of ARTICLE_NOT_FOUND) {
  test(`404 ${path}`, async ({ request }) => {
    const res = await request.get(path, { maxRedirects: 0 });
    expect(res.status()).toBe(404);
    expect(res.headers()['x-robots-tag']).toBe('noindex, nofollow');
    expect(head(await res.text()).robots).toContain('noindex');
  });
}

// What the visitor actually sees there: Next.js's default 404, not the site's. Accepted UX exception (D-17) with correct
// 404 and noindex semantics; not a solved problem.
test('unknown article slug in a browser: Next.js default 404 page (accepted exception, D-17)', async ({ page }) => {
  for (const path of ARTICLE_NOT_FOUND) {
    const res = await page.goto(path);
    expect(res?.status(), path).toBe(404);
    await expect(page.locator('h1'), path).toHaveText('404');
    await expect(page.getByText('This page could not be found.'), path).toBeVisible();
    await expect(page.locator('meta[name="robots"]').first(), path).toHaveAttribute('content', /noindex/);
    await expect(page.locator('.site-nav'), path).toHaveCount(0);
  }
});

// Redirect chains as implemented: the proxy resolves legacy forms in one hop without `lang`; a trailing slash costs
// one extra hop (Next.js removes it before the proxy runs). Location must stay on the tested host.
const CHAINS = [
  ['/about?lang=vi', ['/vi/about']],
  ['/?lang=vi', ['/vi']],
  ['/vi/about?lang=en', ['/about']],
  ['/about/', ['/about']],
  ['/vi/', ['/vi']],
  ['/en/about', ['/about']],
  ['/en', ['/']],
  ['/en/about/?lang=vi', ['/en/about?lang=vi', '/vi/about']],
  ['/en/about/', ['/en/about', '/about']],
  ['/about/?lang=vi', ['/about?lang=vi', '/vi/about']],
  // The catalogue's first URL keeps production's permanent redirect to HMV Global AgriTrade, in one hop from every form.
  ['/products', ['/ecosystem/agri-trade']],
  ['/vi/san-pham', ['/vi/ecosystem/agri-trade']],
  ['/products?utm_source=li', ['/ecosystem/agri-trade?utm_source=li']],
  ['/products/?lang=vi', ['/products?lang=vi', '/vi/ecosystem/agri-trade']],
  // The cargo program became HMV Global Commerce Network: one hop, in both languages, with the query kept.
  ['/logistics/commerce-cargo', ['/ecosystem/commerce-network']],
  ['/vi/logistics/commerce-cargo', ['/vi/ecosystem/commerce-network']],
  ['/logistics/commerce-cargo?lang=vi', ['/vi/ecosystem/commerce-network']],
  ['/logistics/commerce-cargo?utm_source=li', ['/ecosystem/commerce-network?utm_source=li']],
  ['/blog', ['/insights']],
  ['/vi/tin-tuc', ['/vi/insights']],
  ['/vi/blog', ['/vi/insights']],
  ['/vi/products', ['/vi/ecosystem/agri-trade']],
  ['/vi/products/fresh-fruit', ['/vi/san-pham/trai-cay-tuoi']],
  ['/index.html', ['/']],
  ['/contact?product=Passion%20fruit&utm_source=li&lang=vi', ['/vi/contact?product=Passion+fruit&utm_source=li']],
  ['/products?lang=vi', ['/vi/ecosystem/agri-trade']],
  ['/vi/products/passion-fruit', ['/vi/san-pham/chanh-day']],
  ['/vi/products/passion-fruit/retail', ['/vi/san-pham/chanh-day/doi-tac-ban-le']],
  ['/products/passion-fruit/foodservice?lang=vi', ['/vi/san-pham/chanh-day/khach-san-nha-hang']],
  ['/products/nuts?lang=vi', ['/vi/san-pham/hat-dieu']],
  ['/blog/exporting-passion-fruit-eu?lang=vi', ['/vi/tin-tuc/xuat-khau-chanh-day-eu']],
  ['/vi/blog/exporting-passion-fruit-eu', ['/vi/tin-tuc/xuat-khau-chanh-day-eu']],
  // The other language's article slug: the article route answers (prerendered redirect).
  ['/blog/xuat-khau-chanh-day-eu', ['/blog/exporting-passion-fruit-eu']],
  ['/vi/tin-tuc/exporting-passion-fruit-eu', ['/vi/tin-tuc/xuat-khau-chanh-day-eu']],
  // The CMS admin's link format (M-56), resolved by app/tin-tuc/[slug]/route.ts.
  ['/tin-tuc/xuat-khau-chanh-day-eu', ['/vi/tin-tuc/xuat-khau-chanh-day-eu']],
  ['/tin-tuc/exporting-passion-fruit-eu', ['/blog/exporting-passion-fruit-eu']],
  // The page-scoped Chinese and Korean pages: `lang` picks the page's site-locale version; a trailing slash costs one hop.
  ['/zh-cn/cassava-chips?lang=vi', ['/vi/san-pham/san-lat-kho']],
  ['/zh-cn/cassava-chips?lang=en', ['/products/dried-cassava-chips']],
  ['/zh-cn/cassava-chips/', ['/zh-cn/cassava-chips']],
  ['/ko/tapioca-chips?lang=vi', ['/vi/san-pham/san-lat-kho']],
  ['/ko/tapioca-chips?lang=en', ['/products/dried-cassava-chips']],
  ['/ko/tapioca-chips/', ['/ko/tapioca-chips']],
  // A standalone content page exists in Korean only: `lang` is dropped, the page stays.
  ['/ko/tapioca-market?lang=vi', ['/ko/tapioca-market']],
];

test('/tin-tuc/<unknown> is a 404', async ({ request }) => {
  expect((await request.get('/tin-tuc/unknown', { maxRedirects: 0 })).status()).toBe(404);
});

const sitemapEntries = xml => [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(([, body]) => ({
  loc: body.match(/<loc>([^<]+)<\/loc>/)?.[1],
  alternates: Object.fromEntries([...body.matchAll(/hreflang="([^"]+)" href="([^"]+)"/g)].map(([, l, h]) => [l, h])),
}));

// One canonical formatter for every surface: the sitemap's <loc> is the page's canonical and og:url, string for string,
// and its alternates are the page's hreflang set, string for string.
test('sitemap: every indexable URL, with exactly the page canonical, og:url and hreflang strings', async ({ request }) => {
  const entries = sitemapEntries(await (await request.get('/sitemap.xml')).text());
  expect(entries.map(e => e.loc).sort()).toEqual(URLS.map(u => abs(u.path)).sort());
  for (const { path } of URLS) {
    const h = head(await (await request.get(path)).text());
    const entry = entries.find(e => e.loc === h.canonical);
    expect(entry, path).toBeDefined();
    expect(h.ogUrl, path).toBe(h.canonical);
    expect(entry?.alternates, path).toEqual(h.hreflang);
  }
});

// Dried cassava chips: its own EN/VI/ZH-CN/KO set, never the tapioca-starch URLs. Written out, not derived from the
// route contract, so a change to the contract cannot move these URLs unnoticed.
const CASSAVA = {
  en: abs('/products/dried-cassava-chips'),
  vi: abs('/vi/san-pham/san-lat-kho'),
  'zh-CN': abs('/zh-cn/cassava-chips'),
  ko: abs('/ko/tapioca-chips'),
};
const CASSAVA_SET = { ...CASSAVA, 'x-default': CASSAVA.en };

test('dried cassava chips: one reciprocal EN/VI/zh-CN/ko/x-default set in hreflang and the sitemap, apart from tapioca starch', async ({ request }) => {
  for (const url of Object.values(CASSAVA)) {
    const h = head(await (await request.get(url.replace(abs('/'), '') || '/')).text());
    expect(h.canonical, url).toBe(url);
    expect(h.hreflang, url).toEqual(CASSAVA_SET);
  }
  const entries = sitemapEntries(await (await request.get('/sitemap.xml')).text());
  for (const url of Object.values(CASSAVA)) expect(entries.find(e => e.loc === url)?.alternates, url).toEqual(CASSAVA_SET);
  expect(entries.map(e => e.loc)).toContain(abs('/products/tapioca-starch'));
});

test('zh-CN and ko appear only on the four cassava pages: no other page and no other sitemap entry gains them', async ({ request }) => {
  const xml = await (await request.get('/sitemap.xml')).text();
  for (const lang of ['zh-CN', 'ko']) {
    const pages = [];
    for (const { path } of URLS) if (head(await (await request.get(path)).text()).hreflang[lang]) pages.push(abs(path));
    expect(pages.sort(), lang).toEqual(Object.values(CASSAVA).sort());
    expect(sitemapEntries(xml).filter(e => e.alternates[lang]).map(e => e.loc).sort(), lang).toEqual(Object.values(CASSAVA).sort());
  }
});

// The money pages (dried cassava chips and passion fruit, EN and VI). Their hreflang pairs and sitemap entries are
// checked with every URL above; here, what a search result or a link preview reads, and the crawl path to them.
const MONEY = ['/products/dried-cassava-chips', '/products/passion-fruit'];
// The golden passion fruit's buyer-segment pages are money pages too, reached from its own segment navigation.
const MONEY_PAGES = [...MONEY, '/products/passion-fruit/foodservice', '/products/passion-fruit/retail'];

test('money pages: unique title and description, self canonical, OG and Twitter tags in the server HTML', async ({ request }) => {
  const paths = LOCALES.flatMap(lang => MONEY_PAGES.map(key => localizePath(key, lang)));
  const heads = await Promise.all(paths.map(async path => head(await (await request.get(path)).text())));
  heads.forEach((h, i) => {
    expect(h.canonical, paths[i]).toBe(abs(paths[i]));
    expect(h.og, paths[i]).toMatchObject({ url: abs(paths[i]), title: h.title, description: h.description, type: 'website' });
    expect(h.twitter, paths[i]).toMatchObject({ card: 'summary_large_image', title: h.title, description: h.description });
  });
  for (const key of ['title', 'description']) expect(new Set(heads.map(h => h[key])).size, key).toBe(paths.length);
});

test('money pages: plain links from HMV Global AgriTrade, the catalogue and their product group in the server HTML', async ({ request }) => {
  const from = { '/products/dried-cassava-chips': '/products/cassava-starch', '/products/passion-fruit': '/products/fresh-fruit' };
  for (const lang of LOCALES) {
    for (const key of MONEY) {
      for (const path of ['/ecosystem/agri-trade', '/ecosystem/agri-trade/products', from[key]].map(page => localizePath(page, lang))) {
        const hrefs = tags(await (await request.get(path)).text(), 'a').map(a => a.href);
        expect(hrefs, `${path} → ${key}`).toContain(localizePath(key, lang));
      }
    }
  }
});

test('the catalogue pages are reached from every page: the footer links the catalogue, its groups and the four brands', async ({ request }) => {
  const keys = ['/ecosystem/agri-trade/products', '/products/fresh-fruit', '/products/spices-cashew-nuts', '/products/cassava-starch', '/ecosystem/agri-trade', '/logistics', '/trade-solutions', '/ecosystem/commerce-network', '/ecosystem', '/supply-chain', '/corridors'];
  for (const lang of LOCALES) {
    const html = await (await request.get(localizePath('/privacy', lang))).text();
    const hrefs = tags(html.slice(html.indexOf('data-site-footer')), 'a').map(a => a.href);
    for (const key of keys) expect(hrefs, `${lang} → ${key}`).toContain(localizePath(key, lang));
  }
});

test('robots.txt allows crawling and points to the sitemap', async ({ request }) => {
  const robots = await (await request.get('/robots.txt')).text();
  expect(robots).toMatch(/User-Agent: \*\s+Allow: \//i);
  expect(robots).toContain('Sitemap: https://www.hmv-global.com/sitemap.xml');
});

test('home pages carry Organization and WebSite structured data with confirmed facts only', async ({ request }) => {
  for (const path of ['/', '/vi']) {
    const [org, site] = head(await (await request.get(path)).text()).jsonLd['@graph'];
    expect(Object.keys(org).sort(), path).toEqual(['@id', '@type', 'address', 'alternateName', 'brand', 'legalName', 'location', 'logo', 'name', 'taxID', 'url']);
    // The four brands the page itself names, each at its landing page.
    expect(org.brand.map(b => [b['@type'], b.name, b.url]), path).toEqual([
      ['HMV Global AgriTrade', '/ecosystem/agri-trade'], ['HMV Global Logistics', '/logistics'], ['HMV Global Sourcing', '/trade-solutions'], ['HMV Global Commerce Network', '/ecosystem/commerce-network'],
    ].map(([name, key]) => ['Brand', name, abs(localizePath(key, path === '/vi' ? 'vi' : 'en'))]));
    expect(site, path).toMatchObject({ '@type': 'WebSite', url: 'https://www.hmv-global.com', publisher: { '@id': org['@id'] } });
  }
});

for (const [path, trigger, close] of [['/packaging-logistics', '.stage-media', '[data-slot="dialog-close"]']]) {
  test(`${path}: a gallery photo opens from the keyboard, Escape closes it, focus returns`, async ({ page }) => {
    await page.goto(path);
    const thumb = page.locator(trigger).first();
    const dialog = page.getByRole('dialog');
    // Before hydration the key does nothing: retry.
    await expect(async () => {
      await thumb.focus();
      await page.keyboard.press('Enter');
      await expect(dialog).toBeVisible({ timeout: 2_000 });
    }).toPass({ timeout: 15_000 });
    await expect(page.locator(close)).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(thumb).toBeFocused();
  });
}

test('the revalidation endpoint refuses requests without the secret', async ({ request }) => {
  expect((await request.post('/api/revalidate')).status()).toBe(401);
  expect((await request.post('/api/revalidate', { headers: { 'x-revalidate-secret': 'guess' } })).status()).toBe(401);
});

for (const [from, hops] of CHAINS) {
  test(`redirect ${from}`, async ({ request, baseURL }) => {
    let url = from;
    for (const expected of hops) {
      const res = await request.get(url, { maxRedirects: 0 });
      expect(res.status(), url).toBe(308);
      // Raw headers: exactly one Location (Next.js 16.4.5 can send two after an ISR regeneration; architecture §10).
      expect(res.headersArray().filter(h => h.name.toLowerCase() === 'location'), url).toHaveLength(1);
      const location = new URL(res.headers().location, baseURL);
      expect(location.host).toBe(new URL(String(baseURL)).host);
      url = location.pathname + location.search;
      expect(url).toBe(expected);
    }
    const final = await request.get(url, { maxRedirects: 0 });
    expect(final.status(), `${url} must not redirect again`).not.toBe(308);
  });
}

// Indexing (src/next/indexability.js), from the served HTTP responses. By default, the fail-safe of test and preview
// builds: every page is noindex, header and meta. With EXPECT_SITE_INDEXABLE=true, run against a build made with
// SITE_INDEXABLE=true (CI's production smoke, `--grep "robots: "`): pages carry no noindex at all. 404s are noindex in
// both. Redirect responses have no indexable body; their targets are covered here.
const EXPECT_INDEXABLE = process.env.EXPECT_SITE_INDEXABLE === 'true';

test(`robots: pages are ${EXPECT_INDEXABLE ? 'indexable (production)' : 'noindex outside production'}`, async ({ request }) => {
  for (const { path } of URLS) {
    const res = await request.get(path, { maxRedirects: 0 });
    expect(res.status(), path).toBe(200);
    const header = res.headers()['x-robots-tag'];
    const meta = head(await res.text()).robots;
    if (EXPECT_INDEXABLE) {
      expect(header ?? '', `${path} X-Robots-Tag`).not.toContain('noindex');
      expect(meta ?? '', `${path} meta robots`).not.toContain('noindex');
    } else {
      expect(header, `${path} X-Robots-Tag`).toBe('noindex, nofollow');
      expect(meta, `${path} meta robots`).toContain('noindex');
    }
  }
});

test('robots: 404s are noindex', async ({ request }) => {
  for (const path of [...NOT_FOUND, ...ARTICLE_NOT_FOUND]) {
    const res = await request.get(path, { maxRedirects: 0 });
    expect(res.status(), path).toBe(404);
    expect(head(await res.text()).robots, `${path} meta robots`).toContain('noindex');
    if (!EXPECT_INDEXABLE) expect(res.headers()['x-robots-tag'], `${path} X-Robots-Tag`).toBe('noindex, nofollow');
  }
});

// Client islands on server-rendered pages: the photo preview opens and closes without a page-level client component.
for (const path of ['/vi/packaging-logistics']) {
  test(`photo preview ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.locator('.pack-card-media').first().click();
    const preview = page.getByRole('dialog');
    await expect(preview).toBeVisible();
    // A click beside the photograph, once it has opened: the dialog hears none in its first milliseconds.
    await preview.evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)));
    await page.mouse.click(5, 5);
    await expect(preview).toHaveCount(0);
  });
}

test('the article back button returns to the previous page', async ({ page }) => {
  await page.goto('/vi/insights');
  await page.locator('a[href="/vi/tin-tuc/xuat-khau-chanh-day-eu"]').first().click();
  await expect(page).toHaveURL(/\/vi\/tin-tuc\/xuat-khau-chanh-day-eu$/);
  await page.locator('button.article-back').click();
  await expect(page).toHaveURL(/\/vi\/insights$/);
});
