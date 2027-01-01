import { expect, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { FEATURED } from '@/data/logistics/destinations';
import { LANES } from '@/data/logistics/giftSeason';
import { INBOUND } from '@/data/logistics/parcelLanes';
import { searchLocalities } from '@/data/logistics/localities';
import { seasonAt } from '@/features/gift-parcels/season';
import { EMPTY_PARCEL, orderOf, parcelErrors, turned } from '@/features/parcels/rules';
import { chargeable, quoteOf } from '@/next/parcels/quote';
import { SAMPLE } from '@/next/parcels/tariff';

const NOW = Date.parse('2027-01-10T10:00:00+07:00');
const AFTER_TET = Date.parse('2027-02-10T10:00:00+07:00');
/** The brief's parcel: clothes, 2 kg, 30 × 20 × 20 cm, to California. */
const PARCEL = { ...EMPTY_PARCEL, country: 'US', vn: 'tp-ho-chi-minh', region: 'CA', zip: '92683', items: [{ kind: 'clothes', name: 'Áo dài', qty: '2' }], kg: '2', l: '30', w: '20', h: '20' };
/** One of each country, with what its address needs. */
const PLACE = {
  US: { region: 'CA', zip: '92683' }, GB: { region: 'england', zip: 'SE8 4PA' }, AU: { region: 'NSW', zip: '2166' }, CA: { region: 'ON', zip: 'M5V 2T6' }, KR: { region: 'seoul' },
  JP: { region: 'tokyo' }, SG: {}, DE: { region: 'berlin' }, FR: { region: 'ile-de-france' },
};
const ask = (parcel, { at = NOW, now = at, tariffs = [SAMPLE], lanes, season = seasonAt(now).season } = {}) => {
  const state = parcel.way === 'in' ? seasonAt(now, { season: { on: false, endsAt: '' }, lanes: lanes ?? INBOUND }) : seasonAt(now, { lanes: lanes ?? LANES });
  return quoteOf(parcel, { at, tariffs, state, season: parcel.way === 'out' && season });
};
/** The example with one lane changed. */
const tariff = lane => ({ ...SAMPLE, lanes: { 'out-US': { ...SAMPLE.lanes['out-US'], ...lane } } });

test('the example: three packages, and Priority with a pickup and the Tết wrap is 1,750,000 đồng', () => {
  const quote = ask(PARCEL);
  assert.equal(quote.status, 'priced');
  assert.deepEqual(quote.packages.map(({ id, price }) => [id, price]), [['economy', 1_000_000], ['priority', 1_500_000], ['premium', 2_000_000]]);
  assert.deepEqual(quote.addOns, [{ id: 'pickup', price: 50_000 }, { id: 'packing', price: 100_000 }, { id: 'giftWrap', price: 200_000 }]);
  assert.equal(orderOf(quote, { pkg: 'priority', addOns: ['pickup', 'giftWrap'] }).total, 1_750_000);
  assert.equal(quote.sample, true);
  assert.equal(quote.until - quote.at, 24 * 3_600_000);
});

test('the charged weight is the greater of the weight and the volume by the package’s divisor, up to the next weight of its rates', () => {
  const halves = Array.from({ length: 40 }, (_, i) => [(i + 1) / 2]);
  const billed = (kg, l, w, h, divisor = 6000, rows = halves) => chargeable({ kg, l, w, h }, divisor, rows).billed;
  assert.equal(billed('2', '30', '20', '20'), 2);
  assert.equal(billed('2', '40', '30', '25'), 5);
  assert.equal(billed('2,1', '30', '20', '20'), 2.5);
  assert.equal(billed('0,2', '10', '10', '10'), 0.5);
  assert.equal(billed('2', '41', '30', '25'), 5.5);
  assert.equal(billed('2', '40', '30', '25', 5000), 6);
  // 5.500000000000001 to the machine: no step is added by its arithmetic.
  assert.equal(billed('2', '35,2', '25', '37,5'), 5.5);
  // Steps that grow on the way, as carriers' do; nothing beyond the last.
  const growing = [[20], [20.5], [21], [22]];
  assert.deepEqual(['20,2', '20,6', '21,2', '22,1'].map(kg => billed(kg, '1', '1', '1', 6000, growing)), [20.5, 21, 22, null]);
  const [economy] = ask({ ...PARCEL, l: '40', w: '30', h: '25' }).packages;
  assert.equal(economy.price, 1_600_000);
});

test('packages of different carriers weigh the same box each its own way, and one that does not take so much leaves the others', () => {
  const [economy, priority] = SAMPLE.lanes['out-US'].packages;
  const tariffs = [tariff({ packages: [{ ...economy, divisor: 5000, rates: { '*': [[2, 900_000, 500_000], [2.4, 950_000, 500_000]] } }, priority] })];
  assert.deepEqual(ask(PARCEL, { tariffs }).packages.map(({ price, weight }) => [price, weight.billed, weight.divisor]), [[950_000, 2.4, 5000], [1_500_000, 2, 6000]]);
  assert.deepEqual(ask({ ...PARCEL, kg: '3' }, { tariffs }).packages.map(({ id }) => id), ['priority']);
  assert.deepEqual(ask({ ...PARCEL, kg: '21' }, { tariffs }).reasons, ['heavy']);
});

test('what a package already has is not charged again, and comes back when the customer takes another', () => {
  const quote = ask(PARCEL);
  const of = pkg => orderOf(quote, { pkg, addOns: ['packing'] });
  assert.equal(of('premium').total, 2_000_000);
  assert.deepEqual(of('premium').extras, []);
  assert.equal(of('priority').total, 1_600_000);
});

test('HMV collects at a known price in one area of Vietnam; anywhere else the fee is HMV’s to say, and the order waits for it', () => {
  for (const vn of searchLocalities('VN', '')) {
    const { addOns } = ask({ ...PARCEL, vn });
    assert.equal(addOns.find(({ id }) => id === 'pickup').price, vn === 'tp-ho-chi-minh' ? 50_000 : null, vn);
  }
  const quote = ask({ ...PARCEL, vn: 'binh-duong' });
  const order = orderOf(quote, { pkg: 'priority', addOns: ['pickup'] });
  assert.deepEqual([order.total, order.open, order.asks], [1_500_000, ['pickup'], true]);
  assert.equal(orderOf(quote, { pkg: 'priority', addOns: [] }).asks, false);
});

test('a surcharge is part of the total and says what it is', () => {
  const quote = ask({ ...PARCEL, region: 'WY', zip: '82190' });
  assert.deepEqual(quote.surcharges, [{ id: 'remote', price: 300_000 }]);
  assert.equal(orderOf(quote, { pkg: 'economy', addOns: [] }).total, 1_300_000);
});

test('the Tết wrap is offered only while a parcel may still arrive before Tết, and never on the way to Vietnam', () => {
  const offered = (parcel, at) => ask(parcel, { at }).addOns.some(({ id }) => id === 'giftWrap');
  assert.equal(offered(PARCEL, NOW), true);
  assert.equal(offered(PARCEL, AFTER_TET), false);
  assert.equal(offered({ ...PARCEL, country: 'KR', region: 'seoul', zip: '' }, NOW), true);
  assert.equal(offered(turned(PARCEL, 'in'), NOW), false);
});

test('nine countries, both ways: a price from Vietnam to the U.S. alone; HMV confirms every other, and none has a price of nothing', () => {
  for (const country of FEATURED) {
    for (const way of ['out', 'in']) {
      const parcel = { ...turned(PARCEL, way), country, region: '', zip: '', ...PLACE[country] };
      assert.deepEqual(parcelErrors(parcel), {}, `${way} ${country}`);
      const quote = ask(parcel);
      const priced = way === 'out' && country === 'US';
      assert.equal(quote.status, priced ? 'priced' : 'confirm', `${way} ${country}`);
      if (priced) continue;
      assert.deepEqual([quote.reasons, quote.packages], [['noPrice'], []], `${way} ${country}`);
      assert.ok(quote.addOns.every(({ price }) => price === null));
      assert.equal(orderOf(quote, { pkg: 'priority', addOns: ['pickup'] }).total, null);
    }
  }
});

test('any other country is asked about, both ways; one HMV stopped is not, each direction by its own word', () => {
  const dutch = { ...PARCEL, country: 'NL', region: '', city: 'Rotterdam', zip: '3011' };
  assert.equal(ask(dutch).status, 'confirm');
  assert.equal(ask(turned(dutch, 'in')).status, 'confirm');
  assert.equal(ask({ ...dutch, country: 'OTHER', place: 'Sealand' }).status, 'confirm');
  const closed = { ...LANES, US: { ...LANES.US, status: 'closed' } };
  assert.deepEqual(ask(PARCEL, { lanes: closed }).reasons, ['laneClosed']);
  assert.equal(ask(turned(PARCEL, 'in')).status, 'confirm');
  const shut = { ...INBOUND, US: { ...INBOUND.US, status: 'closed' } };
  assert.deepEqual(ask(turned(PARCEL, 'in'), { lanes: shut }).reasons, ['laneClosed']);
  assert.equal(ask(PARCEL).status, 'priced');
});

test('what HMV does not take stops, in every country and under any name of it', () => {
  const reasons = patch => ask({ ...PARCEL, ...patch }).reasons;
  const held = kind => [{ kind, name: 'Món hàng', qty: '1' }];
  assert.deepEqual(reasons({ items: [...PARCEL.items, ...held('excluded')] }), ['excluded']);
  assert.deepEqual(reasons({ country: 'OTHER', place: 'Sealand', city: 'Roughs', items: held('excluded') }), ['excluded']);
  assert.deepEqual(reasons({ items: held('animal') }), ['animalUS']);
  assert.deepEqual(reasons({ address: 'box' }), ['box']);
  assert.deepEqual(reasons({ region: 'HI', zip: '96813' }), ['area']);
  assert.deepEqual(reasons({ kg: '40' }), ['oversize']);
  // A rule of the U.S. service: no reason to refuse the same parcel elsewhere, where HMV looks at it.
  assert.equal(ask({ ...PARCEL, country: 'DE', region: 'berlin', zip: '', items: held('animal') }).status, 'confirm');
  // The way to Vietnam starts in Hawaii as well.
  assert.equal(ask({ ...turned(PARCEL, 'in'), region: 'HI', zip: '96813' }).status, 'confirm');
});

test('a person looks at what the price does not know', () => {
  const reasons = patch => ask({ ...PARCEL, ...patch }).reasons;
  const named = name => ({ items: [{ kind: 'clothes', name, qty: '1' }] });
  assert.deepEqual(reasons({ unsized: true, l: '', w: '', h: '' }), ['size']);
  assert.deepEqual(reasons({ kg: '21' }), ['heavy']);
  assert.deepEqual(reasons({ kg: '23' }), ['sizeCheck']);
  assert.deepEqual(reasons({ address: 'unsure' }), ['address']);
  assert.deepEqual(reasons({ region: 'PR', zip: '00901' }), ['areaCheck']);
  assert.deepEqual(reasons({ region: 'TX' }), ['region']);
  assert.deepEqual(reasons({ items: [{ kind: 'dry', name: 'Mứt dừa', qty: '1' }] }), ['kind']);
  for (const name of ['Đồ chơi có pin', 'sac du phong', 'Son môi', '2 lipstick']) assert.deepEqual(reasons(named(name)), ['words'], name);
  // Colours, covers and bedding are not gold, beer or gas.
  for (const name of ['Áo vàng', 'Bìa sổ tay', 'Bộ ga gối', 'Áo đào', 'Khăn trùng màu']) assert.equal(ask({ ...PARCEL, ...named(name) }).status, 'priced', name);
});

test('no price is shown that is missing, below its floor or without its margin; the log gives no figure', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const [economy] = SAMPLE.lanes['out-US'].packages;
  const sold = change => ask(PARCEL, { tariffs: [tariff({ packages: [{ ...economy, ...change }] })] });
  assert.equal(sold({}).status, 'priced');
  for (const change of [
    { rates: { '*': [[2, 1_000_000, 900_001]] } }, // one đồng under the 10% the lane asks for
    { rates: { '*': [[2, 1_000_000, undefined]] } },
    { rates: { '*': [[2, undefined, 500_000]] } },
    { rates: { '*': [[2, 0, 0]] } },
    { rates: {} },
    { floor: 1_000_001 },
    { includes: ['packing'], rates: { '*': [[2, 1_000_000, 899_999]] } }, // the packing it carries takes the margin
  ]) assert.deepEqual([sold(change).status, sold(change).reasons], ['confirm', ['noPrice']], JSON.stringify(change));
  assert.equal(ask({ ...PARCEL, region: 'WY', zip: '82190' }, { tariffs: [tariff({ surcharges: [{ id: 'remote', zips: ['821'], price: 200_000, cost: 210_000 }] })] }).status, 'confirm');
  // A service without a sound price is one HMV prices.
  assert.deepEqual(ask(PARCEL, { tariffs: [tariff({ addOns: [{ id: 'packing', price: 100_000, cost: 120_000 }] })] }).addOns, [{ id: 'packing', price: null }]);
  assert.ok(warn.mock.calls.length > 0);
  for (const [line] of warn.mock.calls) expect(line).not.toMatch(/\d{3}[\d_.,]*\d{3}/);
  warn.mockRestore();
});

test('a rate may be of one region; the others take the common one', () => {
  const [economy] = SAMPLE.lanes['out-US'].packages;
  const tariffs = [tariff({ packages: [{ ...economy, rates: { CA: [[2, 900_000, 500_000]], '*': [[2, 950_000, 500_000]] } }] })];
  assert.equal(ask(PARCEL, { tariffs }).packages[0].price, 900_000);
  assert.equal(ask({ ...PARCEL, region: 'TX', zip: '77036' }, { tariffs }).packages[0].price, 950_000);
});

test('a quote is of its own day: the version in force then, and never longer than that version', () => {
  const next = { ...tariff({}), version: 'SAMPLE-2027-02', from: '2027-01-10T12:00:00+07:00' };
  const before = { ...SAMPLE, until: '2027-01-10T12:00:00+07:00' };
  const quote = ask(PARCEL, { tariffs: [before, next] });
  assert.deepEqual([quote.version, quote.until], ['SAMPLE-2027-01', Date.parse('2027-01-10T12:00:00+07:00')]);
  assert.equal(ask(PARCEL, { tariffs: [before, next], at: NOW + 3 * 3_600_000 }).version, 'SAMPLE-2027-02');
  assert.deepEqual(ask(PARCEL, { tariffs: [] }).reasons, ['noPrice']);
});

test('on a real tariff the lane has to be confirmed by operations', () => {
  const real = [{ ...SAMPLE, sample: false }];
  assert.deepEqual(ask(PARCEL, { tariffs: real }).reasons, ['laneCheck']);
  const open = { ...LANES, US: { ...LANES.US, yearRound: true, updatedBy: 'ops', updatedAt: '2027-01-02T09:00:00+07:00' } };
  assert.equal(ask(PARCEL, { tariffs: real, lanes: open }).status, 'priced');
});

test('an answer holds these fields and no other: never a cost, a floor or a margin', () => {
  const PUBLIC = new Set(['status', 'reasons', 'version', 'sample', 'at', 'until', 'weight', 'actual', 'volume', 'billed', 'divisor', 'packages', 'id', 'price', 'days', 'includes', 'suggested', 'surcharges', 'addOns']);
  for (const parcel of [PARCEL, { ...PARCEL, region: 'WY', zip: '82190' }, turned(PARCEL, 'in'), { ...PARCEL, address: 'box' }]) {
    const names = new Set();
    JSON.stringify(ask(parcel), (name, value) => { if (name && !/^\d+$/.test(name)) names.add(name); return value; });
    assert.deepEqual([...names].filter(name => !PUBLIC.has(name)), []);
  }
});
