import { test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { publish } from '../../support/publish.js';
import { TestRouter } from '../../support/TestRouter';
import * as EnEcosystem from '../../../app/(en)/(site)/ecosystem/page.tsx';
import * as ViEcosystem from '../../../app/(vi)/vi/(site)/ecosystem/page.tsx';
import * as EnBrand from '../../../app/(en)/(site)/ecosystem/[brand]/page.tsx';
import * as ViBrand from '../../../app/(vi)/vi/(site)/ecosystem/[brand]/page.tsx';
import * as EnBorderTrade from '../../../app/(en)/(site)/logistics/page.tsx';
import * as ViBorderTrade from '../../../app/(vi)/vi/(site)/logistics/page.tsx';
import * as EnSourcing from '../../../app/(en)/(site)/trade-solutions/page.tsx';
import * as ViSourcing from '../../../app/(vi)/vi/(site)/trade-solutions/page.tsx';
import * as EnCatalogue from '../../../app/(en)/(site)/ecosystem/agri-trade/products/page.tsx';
import * as ViCatalogue from '../../../app/(vi)/vi/(site)/ecosystem/agri-trade/products/page.tsx';
import * as EnCatalogueItem from '../../../app/(en)/(site)/products/[id]/page.tsx';
import * as ViCatalogueItem from '../../../app/(vi)/vi/(site)/san-pham/[slug]/page.tsx';
import * as EnStrategic from '../../../app/(en)/(site)/about/strategic-projects/page.tsx';
import * as ViStrategic from '../../../app/(vi)/vi/(site)/about/strategic-projects/page.tsx';
import * as EnCorridors from '../../../app/(en)/(site)/corridors/page.tsx';
import * as ViCorridors from '../../../app/(vi)/vi/(site)/corridors/page.tsx';
import * as EnCorridor from '../../../app/(en)/(site)/corridors/[corridor]/page.tsx';
import * as ViCorridor from '../../../app/(vi)/vi/(site)/corridors/[corridor]/page.tsx';
import { products } from '@/data/hmv.js';
import { CATEGORY_IDS, productCategories } from '@/data/productCategories.js';
import { CATALOGUE_SLUG_VI, localizePath } from '@/i18n/routes.js';

// The catalogue's routes ask which articles are published (src/next/content.ts, server only).
vi.mock('server-only', () => ({}));

const SITE = 'https://www.hmv-global.com';
const ROUTES = {
  en: { ecosystem: EnEcosystem, brand: EnBrand, borderTrade: EnBorderTrade, sourcing: EnSourcing, catalogue: EnCatalogue, item: EnCatalogueItem, strategic: EnStrategic, corridors: EnCorridors, corridor: EnCorridor },
  vi: { ecosystem: ViEcosystem, brand: ViBrand, borderTrade: ViBorderTrade, sourcing: ViSourcing, catalogue: ViCatalogue, item: ViCatalogueItem, strategic: ViStrategic, corridors: ViCorridors, corridor: ViCorridor },
};
const url = (lang, path) => `${SITE}${localizePath(path, lang)}`;
const props = params => ({ params: Promise.resolve(params) });
const render = (lang, path, element) => renderToStaticMarkup(h(TestRouter, { path: localizePath(path, lang) }, element));
/** canonical and the reciprocal hreflang set of the page at English key path `path`, in `lang`. */
const seo = (metadata, lang, path) => {
  assert.equal(metadata.alternates.canonical, url(lang, path));
  assert.deepEqual(metadata.alternates.languages, { en: url('en', path), vi: url('vi', path), 'x-default': url('en', path) });
};

test('the overviews: metadata and one h1 in each language', () => {
  for (const [lang, r] of Object.entries(ROUTES)) {
    for (const [route, path] of [[r.ecosystem, '/ecosystem'], [r.corridors, '/corridors'], [r.catalogue, '/ecosystem/agri-trade/products'], [r.strategic, '/about/strategic-projects']]) {
      seo(route.metadata, lang, path);
      assert.equal(render(lang, path, h(route.default)).match(/<h1\b/g).length, 1, `${lang} ${path}`);
    }
  }
});

// The four brands each have one page, at the URL it was indexed under: two of them under /ecosystem.
test('the four brand pages: one h1 that begins with the brand, their metadata; any other name under /ecosystem is the 404', async () => {
  const h1 = html => html.match(/<h1\b[^>]*>(.*?)<\/h1>/s)[1].replaceAll(/<[^<>]+>/g, '');
  for (const [lang, r] of Object.entries(ROUTES)) {
    assert.equal(r.brand.dynamicParams, false);
    assert.deepEqual(r.brand.generateStaticParams(), [{ brand: 'agri-trade' }, { brand: 'commerce-network' }]);
    for (const [brand, name] of [['agri-trade', 'HMV Global AgriTrade'], ['commerce-network', 'HMV Global Commerce Network']]) {
      seo(await r.brand.generateMetadata(props({ brand })), lang, `/ecosystem/${brand}`);
      assert.ok(h1(render(lang, `/ecosystem/${brand}`, await r.brand.default(props({ brand })))).startsWith(name), `${lang} ${brand}`);
    }
    for (const [route, path, name] of [[r.borderTrade, '/logistics', 'HMV Global Logistics'], [r.sourcing, '/trade-solutions', 'HMV Global Sourcing']]) {
      seo(route.metadata, lang, path);
      assert.ok(h1(render(lang, path, await route.default())).startsWith(name), `${lang} ${path}`);
    }
    // Neither the brands that have their page elsewhere, nor the shared capability, a retired name or an inherited one.
    for (const brand of ['border-trade', 'sourcing', 'logistics', 'supply-chain', 'commerce-cargo', 'strategic-ventures', 'constructor']) {
      await assert.rejects(r.brand.generateMetadata(props({ brand })), /NEXT_HTTP_ERROR_FALLBACK;404/, brand);
      await assert.rejects(r.brand.default(props({ brand })), /NEXT_HTTP_ERROR_FALLBACK;404/, brand);
    }
  }
});

test('the corridors: static params of the known ids only, their metadata and page; any other id is the 404', async () => {
  for (const [lang, r] of Object.entries(ROUTES)) {
    assert.equal(r.corridor.dynamicParams, false);
    assert.deepEqual(r.corridor.generateStaticParams().map(p => p.corridor), ['us-vietnam', 'vietnam-cambodia-global', 'vietnam-cambodia']);
    for (const { corridor } of r.corridor.generateStaticParams()) {
      seo(await r.corridor.generateMetadata(props({ corridor })), lang, `/corridors/${corridor}`);
      assert.equal(render(lang, `/corridors/${corridor}`, await r.corridor.default(props({ corridor }))).match(/<h1\b/g).length, 1);
    }
    await assert.rejects(r.corridor.default(props({ corridor: 'constructor' })), /NEXT_HTTP_ERROR_FALLBACK;404/);
  }
});

// HMV Global AgriTrade's page and the U.S. corridor say what the site takes at that moment (data/agriImports.js importNotice).
test('imports from the U.S. in their three states: not published, published for its specifications, taking requests', async () => {
  const states = [
    // Not published: the switch alone opens nothing.
    [{ VERCEL_ENV: 'production', AGRI_IMPORT_INTAKE: 'on', INQUIRY_DELIVERY: 'log' }, { en: /does not yet take U\.S\. sourcing requests/, vi: /chưa tiếp nhận yêu cầu nguồn hàng Hoa Kỳ/ }, false],
    [{ VERCEL_ENV: '', AGRI_IMPORT_INTAKE: '' }, { en: /is building its supply of U\.S\. corn and soybeans/, vi: /đang phát triển nguồn ngô và đậu nành Hoa Kỳ/ }, true],
    [{ VERCEL_ENV: '', AGRI_IMPORT_INTAKE: 'on', INQUIRY_DELIVERY: 'log' }, { en: /welcomes sourcing inquiries from buyers in Vietnam/, vi: /tiếp nhận nhu cầu thu mua tại Việt Nam và hồ sơ chào hàng/ }, true],
  ];
  publish();
  for (const [env, said, linked] of states) {
    for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value);
    for (const [lang, r] of Object.entries(ROUTES)) {
      const pages = [
        render(lang, '/ecosystem/agri-trade', await r.brand.default(props({ brand: 'agri-trade' }))),
        render(lang, '/corridors/us-vietnam', await r.corridor.default(props({ corridor: 'us-vietnam' }))),
      ];
      for (const html of pages) {
        assert.match(html, said[lang], JSON.stringify(env));
        assert.equal(html.includes(localizePath('/ecosystem/agri-trade/imports/us', lang)), linked, JSON.stringify(env));
        for (const [, other] of states) if (other !== said) assert.doesNotMatch(html, other[lang]);
      }
    }
    vi.unstubAllEnvs();
  }
});

// /products/<id> and /vi/san-pham/<slug>: every product and every product group of the HMV Global AgriTrade catalogue, no other name.
test('the catalogue: a page per product and per product group, at its slug in each language; any other name is the 404', async () => {
  const ids = [...products.map(p => p.id), ...CATEGORY_IDS];
  assert.equal(ids.length, 10);
  for (const [lang, r] of Object.entries(ROUTES)) {
    const param = lang === 'vi' ? 'slug' : 'id';
    assert.equal(r.item.dynamicParams, false);
    assert.deepEqual(r.item.generateStaticParams().map(p => p[param]).sort(), ids.map(id => (lang === 'vi' ? CATALOGUE_SLUG_VI[id] : id)).sort());
    for (const id of CATEGORY_IDS) {
      const params = { [param]: lang === 'vi' ? CATALOGUE_SLUG_VI[id] : id };
      seo(await r.item.generateMetadata(props(params)), lang, `/products/${id}`);
      const { type, props: own } = await r.item.default(props(params));
      const html = render(lang, `/products/${id}`, await type(own));
      const category = productCategories(lang).find(entry => entry.id === id);
      assert.equal(html.match(/<h1\b[^>]*>(.*?)<\/h1>/s)[1].replaceAll('&amp;', '&'), category.title, `${lang} ${id}`);
    }
    for (const name of ['no-such-product', 'constructor', lang === 'vi' ? 'fresh-fruit' : 'trai-cay-tuoi']) {
      await assert.rejects(r.item.generateMetadata(props({ [param]: name })), /NEXT_HTTP_ERROR_FALLBACK;404/, name);
      await assert.rejects(r.item.default(props({ [param]: name })), /NEXT_HTTP_ERROR_FALLBACK;404/, name);
    }
  }
});

test('the strategic projects under About are exploratory, in each language', () => {
  for (const [lang, r] of Object.entries(ROUTES)) {
    assert.match(render(lang, '/about/strategic-projects', h(r.strategic.default)), lang === 'en' ? /Exploratory/ : /Đang tìm hiểu/);
  }
});
