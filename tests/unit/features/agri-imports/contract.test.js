import { test } from 'vitest';
import assert from 'node:assert/strict';
import { APPLICATIONS_OF, importCopy, importMeta, tradeMenu } from '@/data/agriImports.js';
import { importPhotos } from '@/data/agriImportPhotos.js';
import { ROLES, STATUSES, classifyImport } from '@/features/agri-imports/contract.js';
import { matches } from '@/features/agri-imports/search.js';
import { CLOSED, carried, importState, restored } from '@/features/agri-imports/state.js';

// The 24 cases of the owner's matrix (QA_24.csv): application × role × choice.
test('24 combinations: a buyer requires, a supplier declares, an unknown status waits for a person', () => {
  const uses = Object.values(APPLICATIONS_OF.us).flat();
  assert.deepEqual(uses, ['CORN_FOOD', 'CORN_FEED', 'SOY_FOOD', 'SOY_EDIBLE_OIL']);
  const status = { buyer: ['NON_GMO_REQUIRED', 'GMO_ACCEPTED', 'UNCONFIRMED'], supplier: ['NON_GMO', 'GMO', 'UNCONFIRMED'] };
  let cases = 0;
  for (const use of uses) for (const role of ROLES) STATUSES.forEach((choice, i) => {
    assert.deepEqual(classifyImport({ market: 'us', use, role, status: choice }), {
      type: role === 'buyer' ? 'BUYER_INTEREST' : 'SUPPLIER_INTRO', product: use, meaning: role === 'buyer' ? 'REQUIREMENT' : 'DECLARATION',
      status: status[role][i], review: choice === 'UNKNOWN' ? 'MANUAL_REVIEW' : 'PENDING_REVIEW',
    });
    cases += 1;
  });
  assert.equal(cases, 24);
  for (const wrong of [{ status: '' }, { status: 'constructor' }, { role: 'seller' }, { use: 'CASHEW' }, { market: '__proto__' }]) {
    assert.equal(classifyImport({ market: 'us', use: 'CORN_FOOD', role: 'buyer', status: 'NON', ...wrong }), null);
  }
});

test('another role, product or application starts again: no status, no draft; nothing is chosen in advance', () => {
  const run = (state, ...actions) => actions.reduce(importState, state);
  const buyer = run({ ...CLOSED, market: 'us' }, { type: 'product', product: 'soy', use: 'SOY_FOOD' });
  assert.deepEqual([buyer.role, buyer.status, buyer.open], ['buyer', '', true]);
  const filled = run(buyer, { type: 'status', status: 'NON' }, { type: 'draft', patch: { company: 'Test', evidence: 'ip' } }, { type: 'form' });
  assert.deepEqual(run(filled, { type: 'back' }).draft, { company: 'Test', evidence: 'ip' });
  for (const action of [{ type: 'role', role: 'supplier' }, { type: 'use', use: 'SOY_EDIBLE_OIL' }, { type: 'product', product: 'corn', use: 'CORN_FOOD' }]) {
    const next = run(filled, action);
    assert.deepEqual([next.status, next.draft], ['', {}], action.type);
  }
  assert.deepEqual(run(filled, { type: 'status', status: 'GM' }).draft, {});
  // The supplier's button goes straight to the supplier's side.
  assert.equal(run(CLOSED, { type: 'partner', role: 'supplier' }, { type: 'product', keepRole: true, product: 'corn', use: 'CORN_FEED' }).role, 'supplier');
});

test('the language menu carries the choices and nothing typed; what it finds is checked', () => {
  const state = { ...CLOSED, open: true, step: 'form', market: 'us', product: 'soy', use: 'SOY_EDIBLE_OIL', role: 'supplier', status: 'GM', draft: { company: 'Secret' } };
  assert.doesNotMatch(JSON.stringify(carried(state)), /Secret/);
  assert.deepEqual(restored(carried(state), 'us'), { ...state, step: 'detail', draft: {} });
  assert.deepEqual(restored({ open: true, use: 'x', role: '__proto__', status: 'y' }, 'us'), { ...CLOSED, market: 'us', step: 'choose' });
  assert.equal(restored(null, 'us').open, false);
});

test('search: with or without accents, by product, application or everyday word', () => {
  for (const lang of ['vi', 'en']) {
    const found = query => importCopy(lang, 'us').items.filter(item => matches(item, query)).map(item => item.id);
    assert.deepEqual(found('dau nanh'), ['soy']);
    assert.deepEqual(found('Đậu tương'), ['soy']);
    assert.deepEqual(found('bap'), ['corn']);
    assert.deepEqual(found('  '), ['corn', 'soy']);
    assert.deepEqual(found('cashew'), []);
  }
  assert.deepEqual(importCopy('vi', 'us').items.filter(item => matches(item, 'thuc an chan nuoi')).map(item => item.id), ['corn']);
});

test('every photograph on the page has its author, source and licence; the copy claims no stock, price, order size or certificate', () => {
  const { market, items } = importCopy('en', 'us');
  assert.deepEqual(new Set([market.hero, ...market.fields, ...items.map(item => item.photo)]), new Set(Object.keys(importPhotos)));
  for (const photo of Object.values(importPhotos)) {
    assert.ok(photo.author && photo.licence && photo.alt.vi && photo.alt.en);
    assert.match(photo.source, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
  }
  for (const lang of ['vi', 'en']) {
    const said = JSON.stringify([importCopy(lang, 'us'), importMeta(lang, 'us')]);
    assert.doesNotMatch(said, /\bMOQ\b|USD|\$|guarantee|best price|in stock now|giá tốt|cam kết|thuế suất|certified/i);
    const { title, description } = importMeta(lang, 'us');
    assert.ok(title.length <= 60 && description.length >= 70 && description.length <= 160, `${title.length} ${description.length}`);
    assert.deepEqual(tradeMenu(lang, ['us']).markets.map(entry => entry.to), ['/ecosystem/agri-trade/imports/us']);
  }
});
