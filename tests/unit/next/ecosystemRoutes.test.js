import { test } from 'vitest';
import assert from 'node:assert/strict';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TestRouter } from '../../support/TestRouter';
import * as EnEcosystem from '../../../app/(en)/(site)/ecosystem/page.tsx';
import * as ViEcosystem from '../../../app/(vi)/vi/(site)/ecosystem/page.tsx';
import * as EnLine from '../../../app/(en)/(site)/ecosystem/[line]/page.tsx';
import * as ViLine from '../../../app/(vi)/vi/(site)/ecosystem/[line]/page.tsx';
import * as EnCargo from '../../../app/(en)/(site)/ecosystem/[line]/commerce-cargo/page.tsx';
import * as ViCargo from '../../../app/(vi)/vi/(site)/ecosystem/[line]/commerce-cargo/page.tsx';
import * as EnCorridors from '../../../app/(en)/(site)/corridors/page.tsx';
import * as ViCorridors from '../../../app/(vi)/vi/(site)/corridors/page.tsx';
import * as EnCorridor from '../../../app/(en)/(site)/corridors/[corridor]/page.tsx';
import * as ViCorridor from '../../../app/(vi)/vi/(site)/corridors/[corridor]/page.tsx';

const SITE = 'https://www.hmv-global.com';
const ROUTES = { en: { ecosystem: EnEcosystem, line: EnLine, cargo: EnCargo, corridors: EnCorridors, corridor: EnCorridor }, vi: { ecosystem: ViEcosystem, line: ViLine, cargo: ViCargo, corridors: ViCorridors, corridor: ViCorridor } };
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

test('the lines and the corridors: static params of the known ids only, their metadata and page; any other id is the 404', async () => {
  for (const [lang, r] of Object.entries(ROUTES)) {
    assert.equal(r.line.dynamicParams, false);
    assert.equal(r.corridor.dynamicParams, false);
    assert.deepEqual(r.line.generateStaticParams(), [{ line: 'agri-trade' }, { line: 'trade-services' }, { line: 'supply-chain' }]);
    assert.deepEqual(r.corridor.generateStaticParams().map(p => p.corridor), ['us-vietnam', 'vietnam-cambodia-global', 'vietnam-cambodia']);
    for (const { line } of r.line.generateStaticParams()) {
      seo(await r.line.generateMetadata(props({ line })), lang, `/ecosystem/${line}`);
      assert.match(render(lang, `/ecosystem/${line}`, await r.line.default(props({ line }))), /<h1 id="page-title"[^>]*>HMV /);
    }
    for (const { corridor } of r.corridor.generateStaticParams()) {
      seo(await r.corridor.generateMetadata(props({ corridor })), lang, `/corridors/${corridor}`);
      assert.equal(render(lang, `/corridors/${corridor}`, await r.corridor.default(props({ corridor }))).match(/<h1\b/g).length, 1);
    }
    await assert.rejects(r.line.generateMetadata(props({ line: 'strategic-ventures' })), /NEXT_HTTP_ERROR_FALLBACK;404/);
    await assert.rejects(r.line.default(props({ line: 'commerce-cargo' })), /NEXT_HTTP_ERROR_FALLBACK;404/);
    await assert.rejects(r.corridor.default(props({ corridor: 'constructor' })), /NEXT_HTTP_ERROR_FALLBACK;404/);
  }
});

test('Commerce Cargo: under HMV Supply Chain only, its metadata and page; under another line it is the 404', async () => {
  for (const [lang, r] of Object.entries(ROUTES)) {
    assert.equal(r.cargo.dynamicParams, false);
    assert.deepEqual(r.cargo.generateStaticParams(), [{ line: 'supply-chain' }]);
    seo(r.cargo.metadata, lang, '/ecosystem/supply-chain/commerce-cargo');
    assert.match(render(lang, '/ecosystem/supply-chain/commerce-cargo', await r.cargo.default(props({ line: 'supply-chain' }))), /<h1 id="page-title"[^>]*>Commerce Cargo/);
    await assert.rejects(r.cargo.default(props({ line: 'agri-trade' })), /NEXT_HTTP_ERROR_FALLBACK;404/);
  }
});
