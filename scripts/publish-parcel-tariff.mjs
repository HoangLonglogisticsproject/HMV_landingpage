/* global process */
// From HMV's own rate card to what the website may hold: node scripts/publish-parcel-tariff.mjs <draft.json> [<published.json>]
//
// The DRAFT is management's: what a parcel costs HMV, what an agent pays, what a customer pays, and what every order has to leave. It stays on a
// computer or in a back office of HMV's. The PUBLISHED version has the prices a customer may see and nothing they were made from: it is all the
// website ever reads (src/next/parcels/tariff.js). With one fault nothing is published; each fault names its row and the least price it could have.
// This repository is public: a draft that is no sample, or anything made from one, is refused inside its folder.
// The draft's fields, with an example of invented figures: docs/inbound/PARCEL_JOURNEY.md, "A rate card".
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const DONG = 1000;
/** Up to the next thousand đồng; a hair above one is the machine's arithmetic. */
const up = amount => Math.ceil(amount / DONG - 1e-6) * DONG;
const earliest = times => times.filter(Boolean).sort((a, b) => Date.parse(a) - Date.parse(b))[0];

/**
 * The least a customer may be asked, VAT in it, for what costs `cost`: it leaves `part` of the price without its VAT and at least `least` đồng, once
 * `fee`, the part of a price that taking the payment costs, is paid. Never below `floor`, nor below what an agent pays. Infinity: no price does.
 */
export function leastPrice(cost, { vat, fee, part, least = 0, floor = 0, agent = 0 }) {
  const net = 1 / (1 + vat);
  const kept = net * (1 - part) - fee;
  return kept > 0 ? up(Math.max(cost / kept, (cost + least) / (net - fee), floor, agent)) : Number.POSITIVE_INFINITY;
}

/** The rows of a table one by one: as they are written, or a price per kilogram from `from` to `upTo`, charged by `step`, as carriers price heavy parcels. */
const rowsOf = table => table.flatMap(({ from, step, perKg, ...row }) => {
  if (!perKg) return [row];
  return Array.from({ length: Math.floor((row.upTo - from) / step + 1e-9) + 1 }, (_, i) => {
    const kg = from + i * step;
    return { upTo: kg, ...Object.fromEntries(Object.entries(perKg).map(([name, price]) => [name, price * kg])) };
  });
});

/** What an accountant has to have said of a tax before a price is made with it: how much, on what ground (one that is zero, or none at all, too), who, and when. */
const isConfirmed = ({ rate, basis, confirmedBy, confirmedAt }, now) => rate >= 0 && rate < 1 && Boolean(basis && confirmedBy) && Date.parse(confirmedAt) <= now;

/**
 * @param {any} draft @param {number} [now]
 * @returns {{ faults: { where: string, code: string, price?: number, least?: number }[], tariff: any }} `tariff`: the version as the website reads it, or null while there is a fault
 */
export function publishTariff(draft, now = Date.now()) {
  const { version, sample = false, from, until, holds, bears = 0, fee, fx = {}, taxes = [] } = draft;
  const faults = [];
  const fault = (where, code, figures) => { faults.push({ where, code, ...figures }); };
  if (!(Date.parse(from) < Date.parse(until)) || !(holds > 0) || !version) fault('version', 'noPeriod');

  /** What is asked of a customer, once it is known to be enough. */
  const sold = (where, price, cost, rule, code = 'belowLeast') => {
    const asked = up(price);
    const least = leastPrice(cost, { fee, ...rule });
    // Written so that what is missing, no number, is a fault as well. Without its tax a price is not known to be enough: that fault is told already.
    if (!(asked > 0 && cost >= 0)) fault(where, 'badRow');
    else if (rule.vat === null) return asked;
    else if (!(asked >= least)) fault(where, code, { price: asked, least });
    return asked;
  };

  /** A currency in đồng, and until when HMV may count on it. */
  const moneyOf = (where, currency = 'VND') => {
    if (currency !== 'VND' && !fx[currency]) fault(where, 'noExchangeRate');
    return fx[currency] ?? { rate: 1 };
  };
  /**
   * The tax of `service` on the lane `at`, in force until `ends`: the one entry of `taxes` that names both, and stands as long as the price does. There is
   * no rate by default and none for everything: what nobody confirmed for this service, this lane and this time is a fault (null).
   */
  const taxOf = (where, at, service, ends) => {
    const during = taxes.filter(tax => tax.services?.includes(service) && tax.lanes?.includes(at) && Date.parse(tax.from) < Date.parse(ends) && Date.parse(tax.until) > Date.parse(from));
    const [tax] = during;
    const wrong = [
      [!tax, 'noTax'],
      // Two for one time, or a change while the price stands: the version ends where the tax changes.
      [during.length > 1, 'taxTwice'],
      [tax && (Date.parse(tax.from) > Date.parse(from) || Date.parse(tax.until) < Date.parse(ends)), 'taxEnds'],
      [tax && !isConfirmed(tax, now), 'taxUnconfirmed'],
    ].find(([isWrong]) => isWrong);
    if (!wrong) return tax.rate;
    fault(where, wrong[1]);
    return null;
  };
  const packageOf = (at, { keeps, zones = [], addOns = [] }, pack) => {
    const { id, rate, days, takes, divisor, currency, fuel = 0, floor, includes = [], suggested = false, onRequest = false, rates = {}, promo } = pack;
    const where = `${at} ${id}`;
    const money = moneyOf(where, currency);
    const ends = earliest([until, pack.until, money.until]);
    // The price of goods that come back is the carrier's for a refused parcel: nobody may book a parcel at it.
    if (rate !== 'standard') fault(where, 'notStandard');
    if (days && !days.confirmedBy) fault(where, 'daysUnconfirmed');
    const isOver = !(Date.parse(ends) > Date.parse(from));
    if (isOver) fault(where, 'expired');
    if (!takes?.kinds?.length || !(onRequest || divisor > 0)) fault(where, 'badRow');
    const vat = onRequest || isOver ? null : taxOf(where, at, id, ends);
    // What it includes is paid for by its price, at the dearest line of that service. One the lane has no line of has no cost (-Infinity): every row is a fault.
    const carried = includes.reduce((total, service) => total + Math.max(...addOns.filter(addOn => addOn.id === service).map(line => line.cost * moneyOf(where, line.currency).rate)), 0);
    const table = (off, code) => Object.fromEntries(Object.entries(rates).map(([zone, rows]) => {
      if (zone !== '*' && !zones.some(known => known.id === zone)) fault(`${where} ${zone}`, 'unknownZone');
      const list = rowsOf(rows).map(({ upTo, cost, agent, retail }) =>
        [upTo, sold(`${where} ${zone} ${upTo} kg`, retail * (1 - off), cost * money.rate * (1 + fuel) + carried, { vat, ...keeps, floor, agent }, code)]);
      for (const [i, [kg, price]] of list.entries()) {
        if (i && !(kg > list[i - 1][0])) fault(`${where} ${zone} ${kg} kg`, 'badRow');
        else if (i && price < list[i - 1][1]) fault(`${where} ${zone} ${kg} kg`, 'falls');
      }
      return [zone, list];
    }));
    return {
      id, until: ends, days: days ? [days.least, days.most] : null, takes, includes, suggested,
      ...(onRequest ? { onRequest } : { divisor, rates: table(0) }),
      ...(promo && !onRequest && { promo: { from: promo.from, until: promo.until, rates: table(promo.off, 'promotionBelowLeast') } }),
    };
  };
  /** A service, a surcharge or a later fee: it pays for itself and keeps its part; the least sum is asked of the parcel alone. */
  const lineOf = (at, { keeps }, { cost, currency, price, policy, ...line }) => {
    const where = `${at} ${line.id}`;
    const money = moneyOf(where, currency);
    // It is asked for as long as the version is in force, so its exchange rate has to last as long.
    if (Date.parse(money.until) < Date.parse(until)) fault(where, 'expired');
    // A promise to pay for a loss is one HMV can keep: it names the policy it stands on.
    if (line.id === 'protection' && !policy) fault(where, 'noPolicy');
    return { ...line, price: sold(where, price, cost * money.rate, { vat: taxOf(where, at, line.id, until), part: keeps.part }) };
  };
  const laneOf = (at, lane) => {
    // What HMV bears after weighing comes out of what the order leaves: no more than that, or the order is a loss.
    if (bears > (lane.keeps.least ?? 0)) fault(at, 'bearsTooMuch');
    // A surcharge without its postal codes would never be asked for.
    for (const { id, zips } of lane.surcharges ?? []) if (!zips?.length) fault(`${at} ${id}`, 'badRow');
    return {
      zones: lane.zones ?? [],
      packages: lane.packages.map(pack => packageOf(at, lane, pack)),
      ...Object.fromEntries(['surcharges', 'addOns', 'fees'].map(list => [list, (lane[list] ?? []).map(line => lineOf(at, lane, line))])),
    };
  };
  const lanes = Object.fromEntries(Object.entries(draft.lanes).map(([at, lane]) => [at, laneOf(at, lane)]));
  return { faults, tariff: faults.length ? null : { version, sample, from, until, holds, bears, lanes } };
}

const REPOSITORY = path.resolve(import.meta.dirname, '..');
const isInside = file => {
  const way = path.relative(REPOSITORY, path.resolve(file));
  return !way.startsWith('..') && !path.isAbsolute(way);
};

/** The command: what it has to say, and whether the version may be used. @param {string[]} files the draft, and where the published version goes */
export function run([source, target]) {
  if (!source) return { ok: false, lines: ['Usage: node scripts/publish-parcel-tariff.mjs <draft.json> [<published.json>]'] };
  const draft = JSON.parse(readFileSync(source, 'utf8'));
  if (!draft.sample && [source, target].some(file => file && isInside(file))) {
    return { ok: false, lines: ['This repository is public: keep a real rate card, and what is made from it, outside its folder.'] };
  }
  const { faults, tariff } = publishTariff(draft);
  if (!tariff) return { ok: false, lines: faults.map(({ where, code, price, least }) => `${where}: ${code}${least === undefined ? '' : ` (asked ${price}, needs ${least})`}`) };
  if (target) writeFileSync(target, `${JSON.stringify(tariff)}\n`);
  return { ok: true, lines: [`${tariff.version}: no fault${target ? `, written to ${target}` : ''}`] };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { ok, lines } = run(process.argv.slice(2));
  for (const line of lines) console.log(line);
  process.exitCode = ok ? 0 : 1;
}
