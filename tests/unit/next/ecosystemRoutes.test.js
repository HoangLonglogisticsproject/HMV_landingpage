import { test } from 'vitest';
import assert from 'node:assert/strict';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TestRouter } from '../../support/TestRouter';
import * as EnEcosystem from '../../../app/(en)/(site)/ecosystem/page.tsx';
import * as ViEcosystem from '../../../app/(vi)/vi/(site)/ecosystem/page.tsx';
import * as EnLine from '../../../app/(en)/(site)/ecosystem/[line]/page.tsx';
import * as ViLine from '../../../app/(vi)/vi/(site)/ecosystem/[line]/page.tsx';
import * as EnCargo from '../../../app/(en)/(site)/logistics/commerce-cargo/page.tsx';
import * as ViCargo from '../../../app/(vi)/vi/(site)/logistics/commerce-cargo/page.tsx';
import * as EnStrategic from '../../../app/(en)/(site)/about/strategic-projects/page.tsx';
import * as ViStrategic from '../../../app/(vi)/vi/(site)/about/strategic-projects/page.tsx';
import * as EnCorridors from '../../../app/(en)/(site)/corridors/page.tsx';
import * as ViCorridors from '../../../app/(vi)/vi/(site)/corridors/page.tsx';
import * as EnCorridor from '../../../app/(en)/(site)/corridors/[corridor]/page.tsx';
import * as ViCorridor from '../../../app/(vi)/vi/(site)/corridors/[corridor]/page.tsx';

const SITE = 'https://www.hmv-global.com';
const ROUTES = {
  en: { ecosystem: EnEcosystem, line: EnLine, cargo: EnCargo, strategic: EnStrategic, corridors: EnCorridors, corridor: EnCorridor },
  vi: { ecosystem: ViEcosystem, line: ViLine, cargo: ViCargo, strategic: ViStrategic, corridors: ViCorridors, corridor: ViCorridor },
};
const url = (lang, path) => `${SITE}${lang === 'vi' ? '/vi' : ''}${path}`;
const props = params => ({ params: Promise.resolve(params) });
const render = (lang, path, element) => renderToStaticMarkup(h(TestRouter, { path: `${lang === 'vi' ? '/vi' : ''}${path}` }, element));
/** canonical and the reciprocal hreflang set of the page at English key path `path`, in `lang`. */
const seo = (metadata, lang, path) => {
  assert.equal(metadata.alternates.canonical, url(lang, path));
  assert.deepEqual(metadata.alternates.languages, { en: url('en', path), vi: url('vi', path), 'x-default': url('en', path) });
};

test('the overviews: metadata and one h1 in each language', () => {
  for (const [lang, r] of Object.entries(ROUTES)) {
    seo(r.ecosystem.metadata, lang, '/ecosystem');
    seo(r.corridors.metadata, lang, '/corridors');
    for (const [Page, path] of [[r.ecosystem.default, '/ecosystem'], [r.corridors.default, '/corridors']]) {
      assert.equal(render(lang, path, h(Page)).match(/<h1\b/g).length, 1, `${lang} ${path}`);
    }
  }
});

test('the line under /ecosystem and the corridors: static params of the known ids only, their metadata and page; any other id is the 404', async () => {
  for (const [lang, r] of Object.entries(ROUTES)) {
    assert.equal(r.line.dynamicParams, false);
    assert.equal(r.corridor.dynamicParams, false);
    // Agricultural Trade only: Sourcing & International Trade and Logistics Services are /trade-solutions and /logistics.
    assert.deepEqual(r.line.generateStaticParams(), [{ line: 'agri-trade' }]);
    assert.deepEqual(r.corridor.generateStaticParams().map(p => p.corridor), ['us-vietnam', 'vietnam-cambodia-global', 'vietnam-cambodia']);
    for (const { line } of r.line.generateStaticParams()) {
      seo(await r.line.generateMetadata(props({ line })), lang, `/ecosystem/${line}`);
      assert.match(render(lang, `/ecosystem/${line}`, await r.line.default(props({ line }))), lang === 'en' ? /<h1 id="page-title"[^>]*>Agricultural Trade</ : /<h1 id="page-title"[^>]*>Thương mại nông sản</);
    }
    for (const { corridor } of r.corridor.generateStaticParams()) {
      seo(await r.corridor.generateMetadata(props({ corridor })), lang, `/corridors/${corridor}`);
      assert.equal(render(lang, `/corridors/${corridor}`, await r.corridor.default(props({ corridor }))).match(/<h1\b/g).length, 1);
    }
    await assert.rejects(r.line.generateMetadata(props({ line: 'strategic-ventures' })), /NEXT_HTTP_ERROR_FALLBACK;404/);
    for (const line of ['commerce-cargo', 'trade-services', 'supply-chain', 'sourcing-trade', 'logistics']) {
      await assert.rejects(r.line.default(props({ line })), /NEXT_HTTP_ERROR_FALLBACK;404/, line);
    }
    await assert.rejects(r.corridor.default(props({ corridor: 'constructor' })), /NEXT_HTTP_ERROR_FALLBACK;404/);
  }
});

test('the cargo program under Logistics Services, and the strategic projects under About: metadata and one h1', async () => {
  for (const [lang, r] of Object.entries(ROUTES)) {
    seo(r.cargo.metadata, lang, '/logistics/commerce-cargo');
    assert.match(render(lang, '/logistics/commerce-cargo', h(r.cargo.default)), lang === 'en' ? /<h1 id="page-title"[^>]*>A cargo program for fulfillment companies</ : /<h1 id="page-title"[^>]*>Chương trình cargo cho doanh nghiệp fulfillment</);
    seo(r.strategic.metadata, lang, '/about/strategic-projects');
    const strategic = render(lang, '/about/strategic-projects', h(r.strategic.default));
    assert.equal(strategic.match(/<h1\b/g).length, 1);
    assert.match(strategic, lang === 'en' ? /Exploratory/ : /Đang tìm hiểu/);
  }
});
