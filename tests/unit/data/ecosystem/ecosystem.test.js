import { test } from 'vitest';
import assert from 'node:assert/strict';
import { CORRIDOR_IDS, LINE_IDS, architecture, corridorPath, linePath } from '@/data/ecosystem/architecture.js';
import { ecosystem } from '@/data/ecosystem/ecosystem.js';
import { claimsIn } from '@/data/unsupportedClaims.js';
import { PAGES, PRODUCT_PATHS } from '@/i18n/routes.js';

const LANGS = ['en', 'vi'];

/** Every string of a tree, with its path. */
const strings = (node, at = '') =>
  typeof node === 'string' ? [[at, node]] : Object.entries(node ?? {}).flatMap(([k, v]) => (typeof v === 'object' || typeof v === 'string' ? strings(v, `${at}.${k}`) : []));

test('three public business lines, Commerce Cargo under HMV Supply Chain, three corridors', () => {
  const a = architecture('en');
  assert.deepEqual(a.lines.map(l => [l.id, l.name]), [['agri-trade', 'HMV Agri Trade'], ['trade-services', 'HMV Trade Services'], ['supply-chain', 'HMV Supply Chain']]);
  assert.deepEqual([a.commerceCargo.id, a.commerceCargo.line], ['commerce-cargo', 'supply-chain']);
  assert.deepEqual(a.corridors.map(c => [c.code, c.id]), [['C1', 'us-vietnam'], ['C2', 'vietnam-cambodia-global'], ['C3', 'vietnam-cambodia']]);
  assert.deepEqual([LINE_IDS, CORRIDOR_IDS], [a.lines.map(l => l.id), a.corridors.map(c => c.id)]);
});

test('the five internal pillars map onto the three lines; Strategic Ventures (P05) is in none', () => {
  const a = architecture('en');
  assert.deepEqual(Object.fromEntries(a.lines.map(l => [l.id, l.pillars])), { 'agri-trade': ['P01'], 'trade-services': ['P02'], 'supply-chain': ['P03', 'P04'] });
  assert.deepEqual(a.commerceCargo.pillars, ['P04']);
  assert.ok(!JSON.stringify(a).includes('P05'));
});

test('which line works on which corridor, and each corridor lists exactly the lines that name it', () => {
  const a = architecture('en');
  assert.deepEqual(Object.fromEntries(a.corridors.map(c => [c.id, c.lines])), {
    'us-vietnam': ['agri-trade', 'trade-services'],
    'vietnam-cambodia-global': ['agri-trade', 'trade-services', 'supply-chain'],
    'vietnam-cambodia': ['trade-services', 'supply-chain'],
  });
});

test('every page of the architecture is in the route contract (sitemap, hreflang), and the contract has no other', () => {
  const paths = ['/ecosystem', ...LINE_IDS.map(linePath), linePath('commerce-cargo'), '/corridors', ...CORRIDOR_IDS.map(corridorPath)];
  assert.deepEqual(PAGES.filter(p => /^\/(ecosystem|corridors)(\/|$)/.test(p)).sort(), paths.sort());
  assert.equal(linePath('commerce-cargo'), '/ecosystem/supply-chain/commerce-cargo');
});

test('the copy is complete in English and Vietnamese, and the two languages differ where they should', () => {
  for (const lang of LANGS) {
    for (const [at, text] of strings(ecosystem(lang))) assert.ok(text.trim(), `${lang}${at}`);
  }
  const [en, vi] = LANGS.map(lang => ecosystem(lang));
  assert.notEqual(en.lines[0].lead, vi.lines[0].lead);
  assert.equal(strings(en).length, strings(vi).length);
});

test('the pages state no figure, no unsupported claim, no partner or customer name and no tariff rate', () => {
  for (const lang of LANGS) {
    for (const [at, text] of strings(ecosystem(lang))) {
      if (/\.(id|code|line|delivery|to|pillars\.\d|lines\.\d|corridors\.\d)$/.test(at)) continue;
      assert.deepEqual(claimsIn(text), [], `${lang}${at}`);
      // A figure is a claim of the claim registry (50+ countries, 1,000+ companies, 24/7, 30 years, 0%): only B2B and 3PL carry digits.
      assert.doesNotMatch(text.replaceAll(/\b(B2B|3PLs?)\b/g, ''), /\d/, `${lang}${at}`);
      assert.doesNotMatch(text, /hoàng long|hoang long|thg|cargill|\badm\b|bunge/i, `${lang}${at}`);
      // The consolidation page's rule: no CFS (no border warehouse is asserted).
      assert.doesNotMatch(text, /\bCFS\b/, `${lang}${at}`);
    }
  }
});

test('partner-enabled work is never presented as HMV’s own: consolidation, warehousing, transport and processing run through partners', () => {
  const c = ecosystem('en');
  const byDelivery = scope => Object.groupBy(scope, s => s.delivery);
  for (const scope of [...c.lines.map(l => l.scope), c.commerceCargo.scope]) {
    assert.ok(scope.every(s => ['hmv', 'partner'].includes(s.delivery)));
    for (const s of byDelivery(scope).hmv ?? []) assert.doesNotMatch(s.title, /warehous|truck|consolidat|freight|processing|packing|LCL|schedule/i);
  }
  const supply = c.lines.find(l => l.id === 'supply-chain');
  assert.deepEqual(byDelivery(supply.scope).partner.map(s => s.title), ['Vietnam–Cambodia consolidation', 'Warehousing & freight']);
});

test('Commerce Cargo serves fulfillment companies only: no seller lead, partner-level data, no intake form and no Trade Desk', () => {
  for (const lang of LANGS) {
    const cargo = ecosystem(lang).commerceCargo;
    // The general logistics form takes free text, where seller details could be kept: the page leads to its line instead.
    assert.equal(cargo.cta.to, '/ecosystem/supply-chain');
    assert.ok(!cargo.cta.desk);
  }
  const cargo = ecosystem('en').commerceCargo;
  assert.match(cargo.audience.items.join(' '), /does not sell to, quote or contact your sellers/);
  assert.match(cargo.data.text, /never a list of your sellers or their personal data/);
});

test('the Trade Desk (the agricultural path) is the action of the trade pages only; logistics pages link to their own forms', () => {
  const c = ecosystem('en');
  const desk = pages => pages.filter(p => p.cta.desk).map(p => p.id);
  assert.deepEqual(desk(c.lines), ['agri-trade', 'trade-services']);
  assert.deepEqual(desk(c.corridors), ['us-vietnam', 'vietnam-cambodia-global']);
  assert.equal(c.lines.find(l => l.id === 'supply-chain').cta.to, '/contact?service=logistics');
  assert.equal(c.corridors.find(l => l.id === 'vietnam-cambodia').cta.to, '/logistics/vietnam-cambodia-consolidation#route-assessment');
});

test('every related link is a page of the site', () => {
  const known = new Set([...PAGES, ...PRODUCT_PATHS]);
  const c = ecosystem('en');
  for (const { to } of [...c.lines, ...c.corridors].flatMap(p => p.related)) assert.ok(known.has(to.split('#')[0]), to);
});
