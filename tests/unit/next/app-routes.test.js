import { test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TestRouter } from '../../support/TestRouter';
import { rootMetadata } from '@/next/seo.ts';
import ZhLayout, { metadata as zhLayoutMetadata } from '../../../app/(zh)/layout.tsx';
import ZhCassavaPage, { metadata as zhCassavaMetadata } from '../../../app/(zh)/zh-cn/cassava-chips/page.tsx';
import KoLayout, { metadata as koLayoutMetadata } from '../../../app/(ko)/layout.tsx';
import KoTapiocaPage, { metadata as koTapiocaMetadata } from '../../../app/(ko)/ko/tapioca-chips/page.tsx';
import KoMarketPage, { metadata as koMarketMetadata } from '../../../app/(ko)/ko/tapioca-market/page.tsx';
import { GET as sitemap } from '../../../app/sitemap.xml/route.ts';
import EnProductPage from '../../../app/(en)/(site)/products/[id]/page.tsx';
import ViProductPage from '../../../app/(vi)/vi/(site)/san-pham/[slug]/page.tsx';

// The Next.js routes run here outside a server component environment.
vi.mock('server-only', () => ({}));

const CASSAVA = ['/products/dried-cassava-chips', '/vi/san-pham/san-lat-kho', '/zh-cn/cassava-chips', '/ko/tapioca-chips'];
const LANGUAGES = ['en', 'vi', 'zh-CN', 'ko', 'x-default'];

test('the zh and ko root layouts: the site metadata, and a zh-CN or ko document', () => {
  assert.equal(zhLayoutMetadata, rootMetadata);
  assert.equal(koLayoutMetadata, rootMetadata);
  assert.match(renderToStaticMarkup(h(ZhLayout, null, 'page')), /^<html lang="zh-CN">.*<body>.*page<\/body><\/html>$/s);
  assert.match(renderToStaticMarkup(h(KoLayout, null, 'page')), /^<html lang="ko">.*<body>.*page<\/body><\/html>$/s);
});

test('/zh-cn/cassava-chips: the Chinese title and the cassava hreflang set; the page renders the Chinese view', () => {
  const { title, alternates } = zhCassavaMetadata;
  assert.equal(title, '越南木薯干片供应商与工厂批量采购方案');
  assert.match(alternates.canonical, /\/zh-cn\/cassava-chips$/);
  assert.deepEqual(Object.keys(alternates.languages), LANGUAGES);
  assert.match(renderToStaticMarkup(h(ZhCassavaPage)), /<h1 id="scoped-title"[^>]*>由 HMV Global 管理的木薯干片批量供应方案<\/h1>/);
});

test('/ko/tapioca-chips: the Korean title and the cassava hreflang set; the page renders the Korean view', () => {
  const { title, alternates } = koTapiocaMetadata;
  assert.equal(title, '베트남 타피오카 칩 공급 - 주정·에탄올·사료 제조업체용 원료');
  assert.match(alternates.canonical, /\/ko\/tapioca-chips$/);
  assert.deepEqual(Object.keys(alternates.languages), LANGUAGES);
  assert.match(renderToStaticMarkup(h(KoTapiocaPage)), /<h1 id="scoped-title"[^>]*>HMV Global이 관리하는 제조사용 타피오카 칩 대량 공급<\/h1>/);
});

// The EN and VI product routes: the cassava page links the articles the content mode publishes (bundled: all of them);
// any other product renders without asking for the article index.
test('the EN and VI product pages: the cassava page with its article links, another product without the article index', async () => {
  // The site's router is the test double's: the pages link with it. The page's own component is async (it asks which articles
  // are published), which this renderer does not wait for: it is resolved first, as the server renderer does.
  const page = async (Page, params, path) => {
    const { type, props } = await Page({ params: Promise.resolve(params) });
    return renderToStaticMarkup(h(TestRouter, { path }, await type(props)));
  };
  const en = await page(EnProductPage, { id: 'dried-cassava-chips' }, '/products/dried-cassava-chips');
  assert.match(en, /<section id="market"[\s\S]*href="\/blog\/china-cassava-chip-imports-2026"/);
  assert.match(en, /<section id="guides"/);
  const vi = await page(ViProductPage, { slug: 'san-lat-kho' }, '/vi/san-pham/san-lat-kho');
  assert.match(vi, /<section id="market"[\s\S]*href="\/vi\/tin-tuc\/thi-truong-san-lat-trung-quoc-2026"/);
  for (const html of [await page(EnProductPage, { id: 'bananas' }, '/products/bananas'), await page(ViProductPage, { slug: 'chuoi-cavendish' }, '/vi/san-pham/chuoi-cavendish')]) {
    assert.match(html, /<h1\b/);
    assert.doesNotMatch(html, /id="market"|id="guides"/);
  }
});

test('sitemap: the four cassava URLs, each with the zh-CN and ko alternates; no other entry has either', async () => {
  const entries = (await (await sitemap()).text()).match(/<url>.*?<\/url>/g);
  const scoped = entries.filter(e => e.includes('hreflang="zh-CN"') || e.includes('hreflang="ko"'));
  assert.deepEqual(scoped.map(e => new URL(e.match(/<loc>(.*?)<\/loc>/)[1]).pathname), CASSAVA);
  for (const e of scoped) assert.ok(e.includes('hreflang="zh-CN"') && e.includes('hreflang="ko"'), e);
  assert.ok(entries.length > scoped.length);
});

// Korean-only content: its own canonical and og:locale, no hreflang set (there is no translation to point to).
test('/ko/tapioca-market: the Korean title and description, a self canonical, no alternates; the page renders', () => {
  const { title, description, alternates, openGraph } = koMarketMetadata;
  assert.equal(title, '타피오카 원료 조달 인사이트');
  assert.equal(description, '한국 제조사를 위해 베트남·캄보디아 공급, 날씨, 옥수수 가격, 수요 변화를 정리한 타피오카 칩 조달 인사이트입니다.');
  assert.equal(alternates.canonical, 'https://www.hmv-global.com/ko/tapioca-market');
  assert.deepEqual(alternates.languages, {});
  assert.deepEqual([openGraph.url, openGraph.locale, openGraph.alternateLocale], [alternates.canonical, 'ko_KR', undefined]);
  const html = renderToStaticMarkup(h(KoMarketPage));
  assert.equal(html.match(/<h1\b/g).length, 1);
  assert.match(html, /<h1 id="market-title">한국 제조사를 위한 타피오카 원료 조달 인사이트<\/h1>/);
});

test('sitemap: /ko/tapioca-market once, without alternates', async () => {
  const entries = (await (await sitemap()).text()).match(/<url>.*?<\/url>/g);
  const market = entries.filter(e => e.includes('/ko/tapioca-market'));
  assert.deepEqual(market, ['<url><loc>https://www.hmv-global.com/ko/tapioca-market</loc></url>']);
});
