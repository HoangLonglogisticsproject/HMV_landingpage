import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { aliasesFrom, findViolations, repositoryFiles, unusedPolicy } from '../../scripts/check-boundaries.js';

// A minimal tree with one file per layer. Each test adds the file under test and checks the violations.
const TREE = {
  'src/lib/utils.js': 'export const cn = () => {};',
  'src/i18n/routes.js': 'export const LOCALES = [];',
  'src/views/home/HomeView.jsx': 'export function HomeView() {}',
  'src/next/navigation.jsx': "export { default as Link } from 'next/link';",
  'src/next/seo.ts': "import type { Metadata } from 'next';",
  'src/next/cms.ts': "import 'server-only';\nconst origin = process.env.CMS_API_ORIGIN;",
  'app/(en)/(site)/page.tsx': "import { HomeView } from '@/views/home/HomeView';",
  'proxy.ts': "import { NextResponse } from 'next/server';",
};
const check = (file, code) => findViolations(new Map([...Object.entries(TREE), [file, code]])).filter(v => v.startsWith(file));

const SHARED = 'src/views/about/AboutView.jsx';
const NEXT = 'app/(en)/(site)/about/page.tsx';

test('the repository fixture itself has no violations', () => {
  assert.deepEqual(findViolations(new Map(Object.entries(TREE))), []);
});

test('pass: shared → shared through every import form in use, and the three ports', () => {
  const forms = [
    "import { cn } from '@/lib/utils';",
    "import { cn } from '../../lib/utils.js';",
    "import { LOCALES } from '../../i18n/routes';",
    "export { cn } from '@/lib/utils';",
    "export * from '@/i18n/routes';",
    "import '@/lib/utils';",
    "const m = await import('@/lib/utils');",
    "import {\n  cn,\n} from '@/lib/utils';",
    "import type { X } from '@/lib/utils';",
    // The ports are the only framework-dependent paths shared code may name.
    "import { Link } from '@/lib/navigation';",
    "import Image from '@/lib/image';",
    "import { sendInquiry } from '@/lib/inquiry';",
  ];
  for (const code of forms) assert.deepEqual(check(SHARED, code), [], code);
});

test('pass: next → shared and next, with its framework packages, env and fetch', () => {
  const code = [
    "import 'server-only';",
    "import { HomeView } from '@/views/home/HomeView';",
    "import { pageMetadata } from '@/next/seo';",
    "import { notFound } from 'next/navigation';",
    'const origin = process.env.CMS_API_ORIGIN;',
    'await fetch(origin);',
  ].join('\n');
  assert.deepEqual(check(NEXT, code), []);
});

test('fail: shared → next, including the port implementation and the server transport', () => {
  for (const code of [
    "import { pageMetadata } from '@/next/seo';",
    "import { Link } from '@/next/navigation';",
    "import { cmsGet } from '@/next/cms';",
    "export * from '../../next/seo';",
    "const m = import('@/next/cms');",
  ]) assert.equal(check(SHARED, code).length, 1, code);
});

test('fail: a Next.js or server-only package in shared code', () => {
  for (const code of ["import Link from 'next/link';", "import { useRouter } from 'next/navigation';", "import 'server-only';", "import { headers } from 'next/headers';"]) {
    assert.equal(check(SHARED, code).length, 1, code);
  }
});

test('fail: shared code calls fetch or reads the environment (a secret must stay in the next layer)', () => {
  assert.deepEqual(check(SHARED, 'await fetch(url);'), [`${SHARED}: shared code calls fetch`]);
  assert.deepEqual(check(SHARED, 'const o = process.env.CMS_API_ORIGIN;'), [`${SHARED}: shared code reads the environment`]);
  assert.deepEqual(check(SHARED, 'const o = process.env.INQUIRY_WEBHOOK_URL;'), [`${SHARED}: shared code reads the environment`]);
});

test('fail: a unit test or fixture left in src/ or scripts/ (Vitest collects tests/ only, so it would never run)', () => {
  for (const file of ['src/lib/utils.test.js', 'src/views/home/HomeView.test.jsx', 'src/features/articles/fixtures/cms-article.json', 'scripts/check-css-entry.test.js']) {
    assert.deepEqual(check(file, ''), [`${file}: unit tests and fixtures live in tests/ (tests/unit mirrors src/)`], file);
  }
});

test('pass: tests, fixtures and doubles under tests/, including tests/scripts/ (whose path also contains "scripts/")', () => {
  for (const file of ['tests/scripts/check-boundaries.test.js', 'tests/unit/lib/own.test.js', 'tests/fixtures/articles/cms-article.json', 'tests/support/TestRouter.jsx']) {
    assert.deepEqual(check(file, ''), [], file);
  }
});

test('fail: the retired Vite frontend does not come back, in either layer', () => {
  for (const file of [SHARED, NEXT]) {
    for (const code of [
      "import { Link } from 'react-router-dom';",
      "import { Helmet } from 'react-helmet-async';",
      "import react from '@vitejs/plugin-react';",
      "import tailwindcss from '@tailwindcss/vite';",
      "import { defineConfig } from 'vite';",
      'const on = import.meta.env.VITE_CMS_CONTENT;',
    ]) assert.ok(check(file, code).length >= 1, `${file}: ${code}`);
  }
});

// Import cycles: files added to TREE, every violation of the whole tree.
const cyclesIn = extra => findViolations(new Map([...Object.entries(TREE), ...Object.entries(extra)])).filter(v => v.startsWith('import cycle'));

test('fail: a cycle between two files (A → B → A), reported once with its path', () => {
  assert.deepEqual(cyclesIn({
    'src/lib/a.js': "import { b } from './b.js';",
    'src/lib/b.js': "import { a } from './a.js';",
  }), ['import cycle: src/lib/a.js → src/lib/b.js → src/lib/a.js']);
});

test('fail: a longer cycle (A → B → C → A): the rule is no cycle of any length', () => {
  assert.deepEqual(cyclesIn({
    'src/lib/a.js': "import { b } from './b';",
    'src/lib/b.js': "export { c } from './c';",
    'src/lib/c.js': "import { a } from './a.js';",
  }), ['import cycle: src/lib/a.js → src/lib/b.js → src/lib/c.js → src/lib/a.js']);
});

test('fail: a cycle closed by a literal dynamic import, through the @/ alias, a port or a `.js` specifier of a TypeScript file', () => {
  assert.equal(cyclesIn({
    'src/features/desk/Host.jsx': "const load = () => import('./Desk');",
    'src/features/desk/Desk.jsx': "import { openDesk } from '@/features/desk/Host';",
  }).length, 1);
  assert.equal(cyclesIn({
    'src/next/navigation.jsx': "import { cn } from '@/lib/utils';",
    'src/lib/utils.js': "import { Link } from '@/lib/navigation';",
  }).length, 1);
  assert.equal(cyclesIn({
    'src/next/a.ts': "import { b } from './b.js';",
    'src/next/b.ts': "import { a } from '@/next/a';",
  }).length, 1);
});

test('pass: one-way dependencies, a type-only import back (erased, no runtime edge) and an external package of the same name', () => {
  assert.deepEqual(cyclesIn({
    'src/lib/a.js': "import { b } from './b.js';\nimport { c } from './c.js';",
    'src/lib/b.js': "import { c } from '@/lib/c';",
    'src/lib/c.js': "import clsx from 'clsx';",
    'src/next/x.ts': "import { y } from './y';",
    'src/next/y.ts': "import type { X } from './x';",
  }), []);
});

// Data domains (scripts/data-domain-policy.json): each check returns the violations of the one file.
test('pass: inside a data folder relatively, across folders through @/data/ where the policy lists the dependency, and to code outside data/', () => {
  for (const [file, code] of [
    ['src/data/cassava/cassavaKorea.js', "import { guides } from './cassavaKoreaGuides.js';"],
    ['src/data/articles/insights.js', "import { MARKET_ARTICLE } from '@/data/cassava/cassavaChinaMarket.js';"],
    ['src/data/productPages.js', "import { marketModule } from '@/data/cassava/cassavaChinaMarket.js';\nimport { articles } from '@/data/articles/articles.js';"],
    ['src/data/company/companyFacts.js', "import { baseUrl } from '@/data/hmv';"],
    ['src/data/hmv.js', "import { productPhotos } from './productPhotos.js';"],
    ['src/data/productPages.js', "import { localizePath } from '../i18n/routes.js';"],
  ]) assert.deepEqual(check(file, code), [], `${file}: ${code}`);
});

test('fail: a dependency between data folders that the policy does not list', () => {
  for (const [file, code, edge] of [
    ['src/data/logistics/logisticsServices.js', "import { companyFacts } from '@/data/company/companyFacts.js';", 'logistics → company'],
    ['src/data/cassava/cassavaChina.js', "import { articles } from '@/data/articles/articles.js';", 'cassava → articles'],
    ['src/data/hmv.js', "import { media } from '@/data/passion-fruit/passionFruitMedia.js';", 'root → passion-fruit'],
  ]) assert.deepEqual(check(file, code), [`${file} → ${code.match(/'(.+)'/)[1]} (data ${edge} is not in scripts/data-domain-policy.json)`], code);
});

test('pass: every relative import the policy lists for a module plain Node loads, exactly as written', () => {
  const exceptions = {
    'src/data/articles/articleSlugs.js': "import { MARKET_ARTICLE } from '../cassava/cassavaChinaMarket.js';",
    'src/data/articles/commercialIntelligenceArticles.js': "import { MARKET_ARTICLE } from '../cassava/cassavaChinaMarket.js';",
    'src/data/passion-fruit/passionFruitPages.js': "import { isProductSegment } from '../../i18n/routes.js';\nimport { own } from '../../lib/own.js';\nimport { resolve } from '../localized.js';",
  };
  for (const [file, code] of Object.entries(exceptions)) assert.deepEqual(check(file, code), [], file);
});

test('fail: a relative import across data folders that the policy does not list, even between folders allowed to depend', () => {
  for (const [file, code] of [
    // another specifier in a file that has exceptions
    ['src/data/articles/articleSlugs.js', "import { film } from '../cassava/cassavaFilm.js';"],
    ['src/data/passion-fruit/passionFruitPages.js', "import { resolve } from '../localized';"],
    // another file
    ['src/data/cassava/cassavaChina.js', "import { cassavaDossier } from '../productPages.js';"],
    ['src/data/productPages.js', "import { articles } from './articles/articles.js';"],
  ]) assert.deepEqual(check(file, code).filter(v => v.includes('across data folders')).length, 1, `${file}: ${code}`);
});

test('fail: a policy entry that no import uses any more is reported', () => {
  const files = new Map([['src/data/articles/articles.js', "import { MARKET_ARTICLE } from '@/data/cassava/cassavaChinaMarket.js';"]]);
  const policy = {
    dependencies: [{ from: 'articles', to: 'cassava' }, { from: 'company', to: 'root' }],
    nodeRelativeImports: [{ file: 'src/data/articles/articles.js', specifier: '../cassava/cassavaChinaMarket.js' }],
  };
  assert.deepEqual(unusedPolicy(files, policy), [
    'data-domain-policy.json: no import uses company → root',
    'data-domain-policy.json: src/data/articles/articles.js no longer imports ../cassava/cassavaChinaMarket.js',
  ]);
});

test('the repository itself: no cycle, no undeclared data dependency, every policy entry in use', async () => {
  const files = await repositoryFiles();
  assert.ok(files.size > 200 && files.has('src/data/articles/articles.js'), 'the real source tree was read');
  assert.deepEqual([...findViolations(files), ...unusedPolicy(files)], []);
});

// Regressions found in review (PR #56).
test('a source that imports a misplaced test or fixture: the placement is reported, the cycle check does not throw', () => {
  const files = new Map([...Object.entries(TREE),
    ['src/lib/a.js', "import { t } from './a.test.js';\nimport { f } from './fixtures/f.js';"],
    ['src/lib/a.test.js', "import { a } from './a.js';"],
    ['src/lib/fixtures/f.js', "import { a } from '../a.js';"],
  ]);
  assert.deepEqual(findViolations(files), [
    'src/lib/a.test.js: unit tests and fixtures live in tests/ (tests/unit mirrors src/)',
    'src/lib/fixtures/f.js: unit tests and fixtures live in tests/ (tests/unit mirrors src/)',
  ]);
});

test('type-only imports and re-exports are no cycle edge; a mixed, default, namespace or side-effect import is', () => {
  const pair = (a, b) => cyclesIn({ 'src/next/a.ts': `${a}\nexport type A = 1;\nexport const a = 1;`, 'src/next/b.ts': `${b}\nexport type B = 1;\nexport const b = 1;` });
  const typeOnly = [
    "import type { B } from './b';",
    "import { type B } from './b';",
    "import { type B, type B as C } from './b';",
    "export type { B } from './b';",
    "export { type B } from './b';",
    "type T = typeof import('./b');",
  ];
  for (const form of typeOnly) assert.deepEqual(pair(form, "import { type A } from './a';"), [], form);
  const runtime = [
    "import { type B, b } from './b';",
    "import B from './b';",
    "import * as B from './b';",
    "import './b';",
    "export { type B, b } from './b';",
    "export * from './b';",
  ];
  for (const form of runtime) assert.equal(pair(form, "import { a } from './a';").length, 1, form);
});

test('a type-only import is still held to the layer rule: shared code names no next-layer module, even as a type', () => {
  for (const code of ["import type { X } from '@/next/seo';", "import { type X } from '@/next/seo';", "/** @type {import('@/next/seo').X} */ const x = 1;", "/** @import { X } from '@/next/seo' */", "/** @import { Metadata } from 'next' */"]) {
    assert.equal(check(SHARED, code).length, 1, code);
  }
});

test('an @/ path with . or .. segments is classified by the file it reaches', () => {
  assert.deepEqual(check('src/data/articles/insights.js', "import { companyFacts } from '@/data/cassava/../company/companyFacts.js';"),
    ['src/data/articles/insights.js → @/data/cassava/../company/companyFacts.js (data articles → company is not in scripts/data-domain-policy.json)']);
  assert.deepEqual(check('src/data/articles/insights.js', "import { x } from '@/data/./cassava/../cassava/cassavaChinaMarket.js';"), []);
  assert.equal(cyclesIn({ 'src/next/a.ts': "import { b } from '@/next/./b';", 'src/next/b.ts': "import { a } from '@/lib/../next/a';" }).length, 1);
  // ordinary, extensionless, `.js` → `.ts` and `.jsx` → `.tsx` specifiers still resolve
  assert.equal(cyclesIn({ 'src/next/a.ts': "import { b } from '@/next/b.js';", 'src/next/b.ts': "import { a } from './a';" }).length, 1);
  assert.equal(cyclesIn({ 'src/next/a.tsx': "import { b } from './b.jsx';", 'src/next/b.tsx': "import { a } from './a';" }).length, 1);
});

test('a computed import() is held to the layer rules (as the former regex did) but is no cycle edge', () => {
  for (const code of [
    "const m = await import('next/server' + suffix);",
    "const m = await import('@/next/' + name);",
    "const m = await import(`next/${name}`);",
    "const m = await import(cond ? 'server-only' : './x');",
  ]) assert.equal(check(SHARED, code).length, 1, code);
  assert.deepEqual(check(SHARED, 'const m = await import(name);'), []);
  // only the leading string is a specifier: a later piece that spells a package name is not one
  assert.deepEqual(check(SHARED, "const m = await import('./icons/' + 'next');"), []);
  assert.deepEqual(check(SHARED, "const m = await import(`./locale/${'server-only'}`);"), []);
  assert.deepEqual(cyclesIn({ 'src/lib/a.js': "const m = import('./' + 'b.js');", 'src/lib/b.js': "import { a } from './a.js';" }), []);
});

test("the ports' targets are read from tsconfig.json: the three of today, and a retargeted port is followed", () => {
  const text = readFileSync(new URL('../../tsconfig.json', import.meta.url), 'utf8');
  assert.deepEqual(aliasesFrom(text), new Map([
    ['@/lib/navigation', 'src/next/navigation.jsx'],
    ['@/lib/image', 'src/next/image.tsx'],
    ['@/lib/inquiry', 'src/next/inquiry-client.js'],
  ]));
  const aliases = aliasesFrom(text.replace('./src/next/navigation.jsx', './src/next/links.jsx'));
  const files = new Map([...Object.entries(TREE),
    ['src/next/links.jsx', "import { cn } from '@/lib/utils';"],
    ['src/lib/utils.js', "import { Link } from '@/lib/navigation';"],
  ]);
  assert.deepEqual(findViolations(files, undefined, aliases), ['import cycle: src/lib/utils.js → src/next/links.jsx → src/lib/utils.js']);
  assert.deepEqual(findViolations(files).filter(v => v.startsWith('import cycle')), [], 'with the real tsconfig the edge goes to navigation.jsx');
});

test('a new exact alias in tsconfig.json into the next layer is resolved, not a port: shared code importing it still fails', () => {
  const text = readFileSync(new URL('../../tsconfig.json', import.meta.url), 'utf8')
    .replace('"@/*": [', '"@/lib/cms": [\n        "./src/next/cms.ts"\n      ],\n      "@/*": [');
  const aliases = aliasesFrom(text);
  assert.equal(aliases.get('@/lib/cms'), 'src/next/cms.ts');
  const files = new Map([...Object.entries(TREE), [SHARED, "import { cmsGet } from '@/lib/cms';"]]);
  assert.deepEqual(findViolations(files, undefined, aliases), [`${SHARED} (shared) → @/lib/cms (next layer)`]);
});

// The direction inside shared code: views → features → components → lib, data and i18n from anywhere (Dependency rules in
// docs/architecture.md).
test('pass: shared code in its direction, as the site uses it', () => {
  const files = new Map([...Object.entries(TREE),
    ['src/views/meta.js', "import { articleCopy } from './article/copy';\nimport { productPages } from '@/data/productPages';"],
    ['src/views/article/copy.js', 'export const articleCopy = {};'],
    ['src/views/about/AboutView.jsx', "import { aboutMeta } from '../meta';"],
    ['src/views/home/sections/Hero.jsx', "import { cn } from '@/lib/utils';"],
    ['src/views/home/HomeView.jsx', "import { Hero } from './sections/Hero';\nimport { QuickRfq } from '@/features/inquiries/QuickRfq';"],
    ['src/views/products/ProductView.jsx', "import { CassavaProcurement } from './cassava/CassavaProcurement';\nimport { productMeta } from '../meta';"],
    ['src/views/products/cassava/CassavaProcurement.jsx', "import { Parts } from './parts';\nimport { MarketShares } from '@/features/cassava/MarketShares';\nimport { Button } from '@/components/ui/button';\nimport { DetailLayout } from '@/components/layout/DetailLayout';"],
    ['src/views/products/cassava/parts.jsx', "import { cassavaChina } from '@/data/cassava/cassavaChina.js';"],
    ['src/features/cassava/MarketShares.jsx', "import { marketModule } from '@/data/cassava/cassavaChinaMarket.js';\nimport { Lightbox } from '@/components/common/Lightbox';\nimport { cn } from '@/lib/utils';"],
    ['src/features/inquiries/QuickRfq.jsx', "import { open } from '@/features/trade-desk/open';\nimport { Button } from '@/components/ui/button';"],
    ['src/features/trade-desk/open.js', "import { LOCALES } from '@/i18n/routes';"],
    ['src/components/layout/DetailLayout.jsx', "import { Contact } from '@/features/inquiries/Contact';\nimport { copy } from '@/data/hmv';\nimport { BrandLogo } from '@/components/common/BrandLogo';"],
    ['src/components/common/Lightbox.jsx', "import { cn } from '@/lib/utils';\nimport Image from '@/lib/image';"],
    ['src/components/ui/button.jsx', "import { cn } from '@/lib/utils';"],
    ['src/i18n/routes.js', "import { ARTICLES } from '../data/articles/articles.js';"],
    ['src/data/cassava/cassavaChina.js', "import { cassavaDossier } from './cassavaDossier.js';"],
  ]);
  assert.deepEqual(findViolations(files), []);
});

test('fail: an import against the direction of shared code, or into the view of another route', () => {
  const cases = [
    ['src/features/trade-desk/TradeDesk.jsx', "import { HomeView } from '@/views/home/HomeView';", 'only a route file or a view imports a view'],
    ['src/components/layout/Footer.jsx', "import { aboutMeta } from '@/views/meta';", 'only a route file or a view imports a view'],
    ['src/lib/cms.js', "import { articleCopy } from '../views/article/copy.js';", 'only a route file or a view imports a view'],
    ['src/data/productPages.js', "import { productMeta } from '@/views/meta';", 'only a route file or a view imports a view'],
    ['src/data/cassava/cassavaChina.js', "import { Parts } from '../../views/products/cassava/parts.jsx';", 'only a route file or a view imports a view'],
    ['src/i18n/routes.js', "import { articleCopy } from '../views/article/copy.js';", 'only a route file or a view imports a view'],
    ['src/components/ui/card.jsx', "import { open } from '@/features/trade-desk/open';", 'only components/layout composes a feature'],
    ['src/components/common/BrandLogo.jsx', "import { open } from '../../features/trade-desk/open.js';", 'only components/layout composes a feature'],
    ['src/lib/analytics.js', "import { Button } from '@/components/ui/button';", 'lib is the bottom layer'],
    ['src/lib/own.js', "import { copy } from '@/data/hmv';", 'components/ui and lib are business-agnostic'],
    ['src/components/ui/badge.jsx', "import { articles } from '@/data/articles/articles.js';", 'components/ui and lib are business-agnostic'],
    ['src/views/about/AboutView.jsx', "import { HomeView } from '../home/HomeView';", 'a view never imports another view'],
    ['src/views/about/AboutView.jsx', "import type { Hero } from '@/views/home/sections/Hero';", 'a view never imports another view'],
    ['src/views/products/cassava/CassavaProcurement.jsx', "import { PassionFruitView } from '../passion-fruit/PassionFruitView';", 'a view never imports another view'],
    ['src/views/products/cassava/CassavaProcurement.jsx', "import { ProductView } from '../ProductView';", 'a view never imports another view'],
    ['src/features/articles/ArticleBody.jsx', "const view = await import('@/views/' + name);", 'only a route file or a view imports a view'],
    ['src/styles/example.js', "import { HomeView } from '../views/home/HomeView.jsx';", 'only a route file or a view imports a view'],
    ['src/env.js', "import { HomeView } from '@/views/home/HomeView';", 'only a route file or a view imports a view'],
    ['src/views/about/AboutView.jsx', "const m = await import('../home' + '/HomeView');", 'a view never imports another view'],
    ['src/lib/own.js', "const m = await import('@/features' + '/trade-desk/open');", 'only components/layout composes a feature'],
    ['src/features/articles/ArticleBody.jsx', "const view = await import('@/views' + '/home/HomeView');", 'only a route file or a view imports a view'],
  ];
  for (const [file, code, rule] of cases) {
    const specifier = /'([^']+)'/.exec(code)[1];
    assert.deepEqual(check(file, code), [`${file} → ${specifier} (${rule})`], code);
  }
});

test('a computed import() whose leading string names a folder without its slash is read as that folder; a valid one passes', () => {
  assert.equal(check(SHARED, "const m = await import('@/next' + '/cms');").length, 1);
  const files = new Map([...Object.entries(TREE),
    ['src/views/meta.js', 'export const meta = {};'],
    ['src/views/home/Sections.jsx', "const s = await import('./sections' + '/' + name);\nconst m = await import('../meta' + '.js');"],
    ['src/views/products/ProductView.jsx', "const p = await import('./cassava' + '/CassavaProcurement');"],
    ['src/features/cassava/Market.jsx', "const d = await import('@/data/cassava' + '/cassavaChina.js');\nconst u = await import('@/lib' + '/utils');"],
  ]);
  assert.deepEqual(findViolations(files), []);
});

test('a folder import resolves to its index.ts or index.tsx before its route is classified', () => {
  const files = new Map([...Object.entries(TREE),
    ['src/views/products/cassava/index.tsx', 'export const Cassava = () => null;'],
    ['src/views/products/cassava/parts.jsx', "import { Cassava } from '.';"],
    ['src/views/products/ProductView.jsx', "import { Cassava } from './cassava';"],
    ['src/views/home/index.ts', 'export const home = {};'],
    ['src/views/home/sections/Hero.jsx', "import { home } from '..';"],
  ]);
  assert.deepEqual(findViolations(files), []);
  const about = "import { home } from '../home';";
  assert.deepEqual(findViolations(new Map([...files, [SHARED, about]])), [`${SHARED} → ../home (a view never imports another view)`]);
  assert.deepEqual(cyclesIn({ 'src/views/home/index.ts': "import { Hero } from './sections/Hero';", 'src/views/home/sections/Hero.jsx': "import { home } from '..';" }),
    ['import cycle: src/views/home/index.ts → src/views/home/sections/Hero.jsx → src/views/home/index.ts']);
});
