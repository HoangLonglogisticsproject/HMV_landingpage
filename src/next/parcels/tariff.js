// What a parcel costs the customer, by version: server only (scripts/check-boundaries.js). A version has the prices a customer may see and nothing
// they were made from: HMV's costs, its agents' prices and what an order has to leave stay in the back office, which checks them before it publishes
// one (scripts/publish-parcel-tariff.mjs). No cost ever reaches this server.
//
// The one version in this repository, which is public, is an EXAMPLE for a review copy: invented figures, so that the journey can be tried. HMV's own
// never comes here: it is to be read from a private place on the server, in this shape (docs/inbound/PARCEL_JOURNEY.md, "Before real prices").
//
// A version: `from` and `until` (Vietnam time), `holds`, how many hours a quote stands, `bears`, the difference after weighing that HMV takes on itself,
// and `lanes`, by direction and country: one is never read for the other. A lane:
// - `zones`: parts of a country with rates of their own, by the first figures of the postal code (`zips`), by region or by area of Vietnam (`areas`);
// - `packages`, only those HMV has there: `takes`, the goods and the size it accepts; `divisor` (cm³ to a kilogram) and `rates` are those of the
//   carrier behind it, never of every carrier. `rates`, by zone (`*`: everywhere else), rows of [up to this weight, price]: they are its steps, and the last is the heaviest
//   parcel it prices; `until`, when they end, whatever the version says; `promo`, other rates for a time; `onRequest`, HMV quotes it parcel by parcel; `days` after
//   departure, null until the carrier has confirmed them; `includes`, services already in it; `suggested`, the one HMV points to;
// - `surcharges`: for the postal codes that start with one of `zips`; `fees`: what may come later, said before the customer agrees;
// - `addOns`: `areas` of Vietnam where the price holds (HMV prices it elsewhere), with a line for each price: collecting costs more in one area than in another;
//   `season`, offered while a parcel may still arrive before Tết.

/** Rows from 2 kg by half a kilogram: each step adds a tenth of the first price. */
const ratesFrom = (price, upTo) => ({ '*': Array.from({ length: (upTo - 2) * 2 + 1 }, (_, i) => [2 + i / 2, price + (i * price) / 10]) });
const ORDINARY = ['clothes', 'paper', 'personal'];

export const SAMPLE = {
  version: 'SAMPLE-2027-01',
  sample: true,
  from: '2027-01-01T00:00:00+07:00',
  until: '2028-01-01T00:00:00+07:00',
  holds: 24,
  bears: 100_000,
  lanes: {
    'out-US': {
      packages: [
        { id: 'economy', takes: { kinds: ORDINARY, longest: 60, sides: 100 }, divisor: 6000, rates: ratesFrom(1_000_000, 10) },
        { id: 'priority', takes: { kinds: ORDINARY }, divisor: 6000, rates: ratesFrom(1_500_000, 20), suggested: true },
        { id: 'premium', takes: { kinds: ORDINARY }, onRequest: true },
      ],
      surcharges: [{ id: 'remote', zips: ['821'], price: 300_000 }],
      addOns: [{ id: 'pickup', price: 50_000, areas: ['tp-ho-chi-minh'] }, { id: 'packing', price: 100_000 }, { id: 'giftWrap', price: 200_000, season: true }],
      fees: [{ id: 'repack', price: 80_000 }, { id: 'address', price: 300_000 }, { id: 'again', price: 250_000 }, { id: 'back', price: 600_000 }],
    },
  },
};

/** The version in force at `at`, or null: an old quote is checked against the prices of its own day. */
export const tariffAt = (tariffs, at) => tariffs.find(({ from, until }) => Date.parse(from) <= at && at < Date.parse(until)) ?? null;

/** The ways that have a price in force at `at`, as the page may name them ("out-US"): no figure, no word on what they are. */
export const waysPriced = (tariffs, at) => Object.entries(tariffAt(tariffs, at)?.lanes ?? {})
  .filter(([, { packages }]) => packages.some(({ rates, until }) => rates && (!until || at < Date.parse(until)))).map(([way]) => way);
