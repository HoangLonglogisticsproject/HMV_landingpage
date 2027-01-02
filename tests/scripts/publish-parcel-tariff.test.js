import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'vitest';
import assert from 'node:assert/strict';
import { LANES } from '@/data/logistics/giftSeason';
import { seasonAt } from '@/features/gift-parcels/season';
import { EMPTY_PARCEL } from '@/features/parcels/rules';
import { packagesOf, quoteOf } from '@/next/parcels/quote';
import { leastPrice, publishTariff, run } from '../../scripts/publish-parcel-tariff.mjs';

// The rate card of the document (docs/inbound/PARCEL_JOURNEY.md): every figure of it is invented.
const DOC = readFileSync('docs/inbound/PARCEL_JOURNEY.md', 'utf8').replaceAll('\r', '').split('```json\n')[1].split('\n```')[0];
const card = () => JSON.parse(DOC);
/** The faults of the example once `change` has been at it. */
const faults = change => {
  const draft = card();
  const lane = draft.lanes['out-US'];
  change({ draft, lane, economy: lane.packages[0], priority: lane.packages[1] });
  const { faults: found, tariff } = publishTariff(draft);
  assert.equal(tariff === null, found.length > 0);
  return found.map(({ where, code }) => `${where}: ${code}`);
};

test('the least price pays for the cost, the tax and the payment, and leaves what HMV asks of an order', () => {
  const rule = { vat: 0.1, fee: 0.02, part: 0.2, least: 100_000 };
  for (const cost of [1_000, 90_000, 400_000, 3_700_000]) {
    const price = leastPrice(cost, rule);
    const left = asked => asked / 1.1 - cost - asked * 0.02;
    const isEnough = asked => left(asked) >= 100_000 && left(asked) >= (asked / 1.1) * 0.2;
    assert.equal(price % 1000, 0);
    assert.ok(isEnough(price), `${cost}`);
    assert.ok(!isEnough(price - 1000), `${cost}: a thousand đồng less is not enough`);
  }
  assert.equal(leastPrice(100_000, { ...rule, floor: 900_000 }), 900_000);
  assert.equal(leastPrice(100_000, { ...rule, agent: 950_000, floor: 900_000 }), 950_000);
  // No price leaves four fifths of itself once a quarter is paid away.
  assert.equal(leastPrice(100_000, { ...rule, part: 0.8, fee: 0.25 }), Number.POSITIVE_INFINITY);
});

test('the example of the document is published without a cost, an agent price, a floor, a margin or a rate of exchange', () => {
  const { faults: found, tariff } = publishTariff(card());
  assert.deepEqual(found, []);
  const names = new Set();
  JSON.stringify(tariff, (name, value) => { if (name && !/^\d+$/.test(name)) names.add(name); return value; });
  const PUBLIC = ['version', 'sample', 'from', 'until', 'holds', 'bears', 'lanes', 'out-US', 'zones', 'id', 'regions', 'packages', 'days', 'takes', 'kinds', 'longest', 'includes', 'suggested', 'divisor', 'rates', 'west', '*', 'promo', 'onRequest', 'surcharges', 'zips', 'price', 'addOns', 'areas', 'fees'];
  assert.deepEqual([...names].filter(name => !PUBLIC.includes(name)), []);
  const [economy, priority, premium] = tariff.lanes['out-US'].packages;
  assert.deepEqual(economy.rates.west, [[1, 500_000], [2, 700_000]]);
  // A price per kilogram becomes a row for each step: what is charged is what is listed.
  assert.deepEqual(economy.rates['*'].slice(0, 3), [[1, 600_000], [2, 800_000], [3, 1_200_000]]);
  assert.equal(economy.rates['*'].length, 10);
  assert.deepEqual(economy.promo.rates.west, [[1, 450_000], [2, 630_000]]);
  assert.deepEqual([priority.days, premium.days, premium.onRequest, premium.rates], [[7, 12], null, true, undefined]);
  // The earliest end wins: the exchange rate's here, before the package's own and the version's.
  assert.deepEqual([economy.until, priority.until], ['2027-02-20T00:00:00+07:00', '2027-03-01T00:00:00+07:00']);
});

test('the website reads it as it is: by zone, in a promotion, and never after its end', () => {
  const { tariff } = publishTariff(card());
  const lane = tariff.lanes['out-US'];
  const parcel = { ...EMPTY_PARCEL, country: 'US', vn: 'ha-noi', region: 'CA', zip: '92683', purpose: 'gift', items: [{ kind: 'clothes', name: 'Áo', qty: '1' }], kg: '1,5', l: '20', w: '20', h: '10' };
  const at = (day, over) => packagesOf(lane, { ...parcel, ...over }, Date.parse(`${day}T09:00:00+07:00`)).offered.map(({ id, price }) => [id, price]);
  assert.deepEqual(at('2027-02-05'), [['economy', 700_000], ['priority', 1_000_000], ['premium', null]]);
  assert.deepEqual(at('2027-02-05', { region: 'TX', zip: '77036' })[0], ['economy', 800_000]);
  assert.deepEqual(at('2027-02-11')[0], ['economy', 630_000]);
  // Its carrier's prices are over: it is gone, and nothing takes its place.
  assert.deepEqual(at('2027-02-21').map(([id]) => id), ['priority', 'premium']);
  // Collecting costs what the area's own line says.
  const collected = vn => quoteOf({ ...parcel, vn }, { at: Date.parse('2027-02-05T09:00:00+07:00'), tariffs: [tariff], state: seasonAt(Date.parse('2027-02-05T09:00:00+07:00'), { lanes: LANES }), season: false }).addOns;
  assert.deepEqual(['tp-ho-chi-minh', 'dong-nai', 'ha-noi'].map(vn => collected(vn)[0].price), [50_000, 110_000, null]);
  // A quotation made in the promotion ends with it.
  const now = Date.parse('2027-02-11T09:00:00+07:00');
  const quote = quoteOf(parcel, { at: now, tariffs: [tariff], state: seasonAt(now, { lanes: LANES }), season: false });
  assert.deepEqual([quote.status, quote.until], ['priced', Date.parse('2027-02-12T00:00:00+07:00')]);
});

test('one fault and nothing is published; it says where, and what would do', () => {
  assert.deepEqual(faults(() => {}), []);
  assert.deepEqual(faults(({ economy }) => { economy.rates.west[0].retail = 399_000; economy.promo = undefined; }), ['out-US economy west 1 kg: belowLeast']);
  const { faults: [{ price, least }] } = (() => {
    const draft = card();
    draft.lanes['out-US'].packages[1].rates['*'][0].retail = 700_000;
    return publishTariff(draft);
  })();
  assert.deepEqual([price, least], [700_000, 800_000]);
  assert.deepEqual(faults(({ economy }) => { economy.promo.off = 0.3; }).filter(line => line.includes('west')), ['out-US economy west 1 kg: promotionBelowLeast', 'out-US economy west 2 kg: promotionBelowLeast']);
  assert.deepEqual(faults(({ economy }) => { economy.rates['*'][0].retail = 900_000; economy.promo = undefined; }), ['out-US economy * 2 kg: falls']);
  assert.deepEqual(faults(({ economy }) => { economy.promo = undefined; economy.rates.west[1].upTo = 1; }), ['out-US economy west 1 kg: badRow']);
  for (const broken of [{ cost: undefined }, { cost: -1 }, { retail: 0 }, { retail: undefined }]) assert.ok(faults(({ priority }) => { Object.assign(priority.rates['*'][0], broken); }).includes('out-US priority * 5 kg: badRow'), JSON.stringify(broken));
  assert.deepEqual(faults(({ priority }) => { priority.rates.east = priority.rates['*']; }), ['out-US priority east: unknownZone']);
  assert.deepEqual(faults(({ draft }) => { draft.until = draft.from; }).includes('version: noPeriod'), true);
});

test('no price is made with a tax that nobody confirmed for this service, this lane and this time; there is no rate for everything', () => {
  const PRICED = ['economy', 'priority', 'remote', 'pickup', 'pickup', 'repack'].map(id => `out-US ${id}`);
  const all = code => PRICED.map(where => `${where}: ${code}`);
  // What HMV quotes by hand has no price here, so no tax either. A rate written on the lane is not read.
  assert.deepEqual(faults(({ draft }) => { delete draft.taxes; }), all('noTax'));
  assert.deepEqual(faults(({ draft, lane }) => { delete draft.taxes; lane.vat = 0.1; }), all('noTax'));
  const services = change => faults(({ draft }) => change(draft.taxes[1]));
  assert.deepEqual(services(tax => { tax.services = ['pickup']; }), ['out-US repack: noTax']);
  assert.deepEqual(services(tax => { tax.lanes = ['in-US']; }), all('noTax').slice(3));
  assert.deepEqual(services(tax => { tax.services = ['*']; }), all('noTax').slice(3));
  assert.deepEqual(services(tax => { tax.services.push('economy'); }), ['out-US economy: taxTwice']);
  for (const missing of ['rate', 'basis', 'confirmedBy', 'confirmedAt']) assert.deepEqual(services(tax => { delete tax[missing]; }), all('taxUnconfirmed').slice(3), missing);
  // Ten for a tenth, and a confirmation that is still to come.
  for (const wrong of [{ rate: 10 }, { rate: -0.1 }, { confirmedAt: '2099-01-01T00:00:00+07:00' }]) assert.deepEqual(services(tax => { Object.assign(tax, wrong); }), all('taxUnconfirmed').slice(3), JSON.stringify(wrong));
  // It has to stand as long as each price does: Economy's ends on 20 February with its exchange rate, the version's on 1 March.
  assert.deepEqual(faults(({ draft }) => { draft.taxes[0].until = '2027-02-25T00:00:00+07:00'; }), ['out-US priority: taxEnds', 'out-US remote: taxEnds']);
  // A rate that changes while the price stands: the version ends there, and the next one has the next rate.
  const next = '2027-02-25T00:00:00+07:00';
  const changed = draft => { draft.taxes[0].until = next; draft.taxes.push({ ...draft.taxes[0], rate: 0.2, from: next, until: '2027-07-01T00:00:00+07:00' }); };
  assert.deepEqual(faults(({ draft }) => changed(draft)), ['out-US priority: taxTwice', 'out-US remote: taxTwice']);
  assert.deepEqual(faults(({ draft }) => { changed(draft); draft.until = next; }), []);
});

test('the least price follows the confirmed rate of its own service, one that is zero as well', () => {
  const least = rate => {
    const draft = card();
    draft.taxes[1].rate = rate;
    draft.lanes['out-US'].fees[0] = { id: 'repack', cost: 50_000, price: 1000 };
    return publishTariff(draft).faults.map(({ where, code, least: needs }) => [where, code, needs]);
  };
  assert.deepEqual(least(0.08), [['out-US repack', 'belowLeast', 62_000]]);
  assert.deepEqual(least(0), [['out-US repack', 'belowLeast', 57_000]]);
});

test('a price that is over, that has no exchange rate, or that is for goods that come back, is no price of a parcel somebody books', () => {
  assert.deepEqual(faults(({ priority }) => { priority.rate = 'return'; }), ['out-US priority: notStandard']);
  assert.deepEqual(faults(({ priority }) => { delete priority.rate; }), ['out-US priority: notStandard']);
  assert.deepEqual(faults(({ priority }) => { priority.until = '2026-12-31T23:59:59+07:00'; }), ['out-US priority: expired']);
  assert.ok(faults(({ draft }) => { draft.fx = {}; }).includes('out-US economy: noExchangeRate'));
});

test('nothing is promised that nobody stands behind: a time in transit, a payment for a loss', () => {
  assert.deepEqual(faults(({ priority }) => { delete priority.days.confirmedBy; }), ['out-US priority: daysUnconfirmed']);
  const protection = { id: 'protection', cost: 20_000, price: 50_000 };
  // A service new to the card has neither its policy nor its tax.
  assert.deepEqual(faults(({ lane }) => { lane.addOns.push(protection); }), ['out-US protection: noPolicy', 'out-US protection: noTax']);
  assert.deepEqual(faults(({ draft, lane }) => { draft.taxes[0].services.push('protection'); lane.addOns.push({ ...protection, policy: 'PROTECT-2027-01' }); }), []);
  assert.deepEqual(faults(({ lane }) => { lane.fees[0].cost = 60_000; }), ['out-US repack: belowLeast']);
  // What a package includes is paid for by its price, at its dearest line; one the lane has no line of has no known cost.
  assert.deepEqual(faults(({ draft, lane, priority }) => { draft.taxes[1].services.push('packing'); lane.addOns.push({ id: 'packing', cost: 300_000, price: 500_000 }); priority.includes = ['packing']; }), ['out-US priority * 5 kg: belowLeast']);
  assert.deepEqual(faults(({ lane, priority }) => { lane.addOns.push({ id: 'pickup', areas: ['ca-mau'], cost: 300_000, price: 500_000 }); priority.includes = ['pickup']; }), ['out-US priority * 5 kg: belowLeast']);
  assert.deepEqual(faults(({ priority }) => { priority.includes = ['pickup']; }), []);
  assert.deepEqual(faults(({ priority }) => { priority.includes = ['packing']; }), ['out-US priority * 5 kg: badRow']);
});

test('what would be lost without a word is a fault too', () => {
  // What HMV bears after weighing comes out of the least an order leaves.
  assert.deepEqual(faults(({ draft }) => { draft.bears = 100_000; }), []);
  assert.deepEqual(faults(({ draft }) => { draft.bears = 100_001; }), ['out-US: bearsTooMuch']);
  assert.ok(faults(({ lane }) => { delete lane.keeps.least; }).includes('out-US: bearsTooMuch'));
  // A surcharge nobody would ever be asked for, and a package the website could not read.
  for (const zips of [undefined, []]) assert.deepEqual(faults(({ lane }) => { lane.surcharges[0].zips = zips; }), ['out-US remote: badRow']);
  assert.deepEqual(faults(({ priority }) => { delete priority.takes; }), ['out-US priority: badRow']);
  assert.deepEqual(faults(({ priority }) => { delete priority.divisor; }), ['out-US priority: badRow']);
  // A surcharge in dollars is counted in đồng, at a rate that lasts as long as the version: 5 USD are 100,000 đồng here.
  const inDollars = (cost, until) => faults(({ draft, lane }) => { draft.fx.USD.until = until; Object.assign(lane.surcharges[0], { cost, currency: 'USD' }); });
  assert.deepEqual(inDollars(5, '2027-03-01T00:00:00+07:00'), []);
  assert.deepEqual(inDollars(50, '2027-03-01T00:00:00+07:00'), ['out-US remote: belowLeast']);
  assert.deepEqual(inDollars(5, '2027-02-20T00:00:00+07:00'), ['out-US remote: expired']);
  assert.ok(faults(({ lane }) => { Object.assign(lane.surcharges[0], { cost: 5, currency: 'EUR' }); }).includes('out-US remote: noExchangeRate'));
});

test('the command: a real card stays outside this public repository, and a card with a fault writes nothing', () => {
  const folder = mkdtempSync(path.join(tmpdir(), 'hmv-card-'));
  try {
    const [source, target] = ['card.json', 'published.json'].map(name => path.join(folder, name));
    writeFileSync(source, DOC);
    assert.deepEqual(run([source, target]), { ok: true, lines: [`EXAMPLE-2027-02: no fault, written to ${target}`] });
    assert.equal(JSON.parse(readFileSync(target, 'utf8')).version, 'EXAMPLE-2027-02');
    writeFileSync(source, JSON.stringify({ ...card(), sample: false }));
    assert.match(run([source, 'src/next/parcels/real.json']).lines[0], /public/);
    assert.equal(run([source]).ok, true);
    const broken = card();
    broken.lanes['out-US'].packages[1].rates['*'][0].retail = 1000;
    writeFileSync(source, JSON.stringify(broken));
    rmSync(target);
    assert.deepEqual(run([source, target]), { ok: false, lines: ['out-US priority * 5 kg: belowLeast (asked 1000, needs 800000)'] });
    assert.throws(() => readFileSync(target));
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
  assert.match(run([]).lines[0], /^Usage/);
});
