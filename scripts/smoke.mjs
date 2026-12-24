/* global process */
// Read-only check of a deployment (docs/SMOKE_TEST.md): node scripts/smoke.mjs <base URL>. GET requests only: it sends no inquiry
// and counts no visit, so it may run against production. What it expects comes from the route contract.
import { INDEX_ALIASES, localizePath, PAGES, PRODUCT_PATHS } from '../src/i18n/routes.js';

const SITE = 'https://www.hmv-global.com';
const LANGS = ['en', 'vi'];
const base = new URL(process.argv[2] ?? 'http://localhost:4175').origin;
const production = base === SITE;
// A protected preview (never production): the same variable as playwright.next.config.js.
const bypass = !production && process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
const get = path => fetch(base + path, { redirect: 'manual', headers: bypass ? { 'x-vercel-protection-bypass': bypass } : {} });

const failures = [];
const check = (ok, message) => ok || failures.push(message);
/** `task` over `items`, eight at a time. */
const each = async (items, task) => {
  const queue = [...items];
  await Promise.all(Array.from({ length: 8 }, async () => { while (queue.length) await task(queue.shift()); }));
};

// Every page of the sitemap: there, its own canonical, one h1, indexable on production only.
const sitemap = [...(await (await get('/sitemap.xml')).text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, loc]) => loc);
for (const path of [...PAGES, ...PRODUCT_PATHS]) for (const lang of LANGS) {
  const url = SITE + localizePath(path, lang).replace(/^\/$/, '');
  check(sitemap.includes(url), `${url}: not in the sitemap`);
}
await each(sitemap, async url => {
  const res = await get(url.slice(SITE.length) || '/');
  const html = await res.text();
  check(res.status === 200, `${url}: ${res.status}`);
  check(html.includes(`<link rel="canonical" href="${url}"`), `${url}: another canonical, or none`);
  check(html.split('<h1').length === 2, `${url}: ${html.split('<h1').length - 1} h1`);
  check(/<meta name="robots" content="[^"]*noindex/.test(html) !== production, `${url}: ${production ? 'noindex on production' : 'indexable outside production'}`);
});

// Every redirect: one 308 to a page.
const redirects = [
  ...Object.entries(INDEX_ALIASES).flatMap(([from, to]) => LANGS.map(lang => [localizePath(from, lang), localizePath(to, lang)])),
  ['/products?lang=vi', localizePath(INDEX_ALIASES['/products'], 'vi')], ['/about?lang=vi', '/vi/about'], ['/en/about', '/about'],
];
await each(redirects, async ([from, to]) => {
  const res = await get(from);
  const location = res.headers.get('location');
  check(res.status === 308 && new URL(location, base).pathname === to, `${from}: ${res.status} to ${location}, not 308 to ${to}`);
  check(sitemap.includes(SITE + to), `${from}: ${to} is not in the sitemap`);
});

for (const path of ['/products/unknown', '/vi/san-pham/khong-co', '/unknown']) check((await get(path)).status === 404, `${path}: not a 404`);
// The endpoints are there (a GET is refused); nothing is sent to them.
for (const name of ['inquiry', 'route-assessment', 'logistics-inquiry', 'commerce-cargo']) check((await get(`/api/${name}`)).status === 405, `/api/${name}: not there`);
check((await get('/og-image.png')).headers.get('content-type') === 'image/png', '/og-image.png: no image');

console.log(failures.length ? failures.join('\n') : `${base}: ${sitemap.length} pages, ${redirects.length} redirects, 3 unknown addresses, 4 endpoints and the share image are as expected`);
process.exitCode = failures.length ? 1 : 0;
