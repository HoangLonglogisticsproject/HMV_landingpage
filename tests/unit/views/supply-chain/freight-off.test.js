import { beforeAll, test } from 'vitest';
import assert from 'node:assert/strict';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TestRouter } from '../../../support/TestRouter';
import { assessment } from '../../../fixtures/route-assessment/assessment.js';
import { FREIGHT } from '@/data/logistics/freight';
import { validateGeneralLogistics } from '@/features/route-assessment/validation.js';

// The freight quotation switched off (data/logistics/freight.js), before any module reads the switch: the site as it was, still taking requests.
beforeAll(() => { FREIGHT.on = false; });
const html = async (path, view) => renderToStaticMarkup(h(TestRouter, { path }, await view()));

test('off: no chooser and no way to it, every link opens the form as before, which asks what it asked before', async () => {
  const { HomeView } = await import('@/views/home/HomeView.jsx');
  const { SupplyChainView } = await import('@/views/supply-chain/SupplyChainView.jsx');
  const { BorderTradeView } = await import('@/views/brands/BorderTradeView.jsx');
  const { listBundledArticles } = await import('@/features/articles/bundled');
  const { contactSelection } = await import('@/features/inquiries/contactParams.js');
  const { SERVICES } = await import('@/features/inquiries/contactServices.js');
  for (const lang of ['en', 'vi']) {
    const pages = [
      await html('/', () => h(HomeView, { lang, articles: listBundledArticles(lang, { pageSize: 3 }) })),
      await html('/supply-chain', () => h(SupplyChainView, { lang, published: new Set() })),
      await html('/logistics', () => h(BorderTradeView, { lang })),
    ];
    for (const page of pages) assert.doesNotMatch(page, /id="freight"|#freight|[?;]need=|market=|from=/, lang);
    assert.match(pages[1], /contact\?service=logistics"/);
  }
  assert.deepEqual(SERVICES.logistics.questions.map(q => q.name), ['origin', 'destination', 'cargo', 'load']);
  assert.deepEqual(contactSelection(new URLSearchParams('service=logistics&need=sea&market=us&from=home')), { lane: 'logistics', product: undefined });
});

test('off: the endpoint takes both forms, that of a page left open included', () => {
  const request = { ...assessment, service: 'general-logistics-inquiry' };
  for (const choices of [{}, { need: 'sea', market: 'us' }, { need: '', market: '' }]) assert.equal(validateGeneralLogistics({ ...request, ...choices }).ok, true);
});
