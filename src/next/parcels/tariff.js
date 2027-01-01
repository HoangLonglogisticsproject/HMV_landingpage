// What a parcel costs, by version: server only. Nothing here may be imported by shared code (scripts/check-boundaries.js), and no answer carries a
// cost, a floor or a margin (quote.js; tests/unit/next/parcels/quote.test.js).
//
// The one tariff in this repository, which is public, is an EXAMPLE for a review copy: invented figures, so that the journey can be tried. It is no
// price of HMV's, and its costs are invented too: they only let the margin check run. HMV's own tariff never comes here: it is to be read from a
// private place on the server, in this shape, once HMV has chosen one (docs/inbound/PARCEL_JOURNEY.md, "Before real prices").
//
// A version: `from` and `until` (Vietnam time), `holds`, how many hours a quote stands, and `lanes`, by direction and country. A lane:
// - `kinds`: the goods it prices by itself, which every package of it takes; `margin`: the least part of a price that is not its cost;
// - `packages`: `divisor` (cm³ to a kilogram) and `rates` are those of the carrier behind the package, never of every carrier. `rates`, by the
//   region of the address (`*`: any other), rows of [up to this weight, price, cost]: they are its steps, and the last is the heaviest parcel it
//   prices. `floor`, the least price; `days` after departure; `includes`, the services already in it, whose cost it carries; `suggested`, the one
//   HMV points to;
// - `surcharges`: for the postal codes that start with one of `zips`;
// - `addOns`: `areas` of Vietnam where the price holds (HMV prices it elsewhere); `season`, offered while a parcel may still arrive before Tết.

/** Rows from 2 kg to 20: one step of half a kilogram is a tenth of the first price. */
const ratesFrom = (price, cost) => Array.from({ length: 37 }, (_, i) => [2 + i / 2, price + (i * price) / 10, cost + (i * cost) / 10]);

export const SAMPLE = {
  version: 'SAMPLE-2027-01',
  sample: true,
  from: '2027-01-01T00:00:00+07:00',
  until: '2028-01-01T00:00:00+07:00',
  holds: 24,
  lanes: {
    'out-US': {
      kinds: ['clothes', 'paper', 'personal'],
      margin: 0.1,
      packages: [
        { id: 'economy', days: [10, 15], includes: [], floor: 500_000, divisor: 6000, rates: { '*': ratesFrom(1_000_000, 500_000) } },
        { id: 'priority', days: [7, 10], includes: [], floor: 500_000, divisor: 6000, rates: { '*': ratesFrom(1_500_000, 500_000) }, suggested: true },
        { id: 'premium', days: [4, 7], includes: ['packing'], floor: 500_000, divisor: 6000, rates: { '*': ratesFrom(2_000_000, 500_000) } },
      ],
      surcharges: [{ id: 'remote', zips: ['821'], price: 300_000, cost: 100_000 }],
      addOns: [
        { id: 'pickup', price: 50_000, cost: 10_000, areas: ['tp-ho-chi-minh'] },
        { id: 'packing', price: 100_000, cost: 10_000 },
        { id: 'giftWrap', price: 200_000, cost: 10_000, season: true },
      ],
    },
  },
};

/** The version in force at `at`, or null: an old quote is checked against the prices of its own day. */
export const tariffAt = (tariffs, at) => tariffs.find(({ from, until }) => Date.parse(from) <= at && at < Date.parse(until)) ?? null;

/** The ways that have prices at `at`, as the page may name them ("out-US"): no figure, no word on what they are. */
export const waysPriced = (tariffs, at) => Object.keys(tariffAt(tariffs, at)?.lanes ?? {});
