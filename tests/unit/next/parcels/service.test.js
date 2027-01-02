import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { LANES } from '@/data/logistics/giftSeason';
import { INBOUND } from '@/data/logistics/parcelLanes';
import { bothWays } from '@/features/gift-parcels/season';
import { EMPTY_ORDER, STATES, leadOf } from '@/features/parcels/contract';
import { EMPTY_PARCEL, turned } from '@/features/parcels/rules';
import { classify, destinationOf } from '@/next/inquiry/classification';
import { cellOf } from '@/next/inquiry/sheets';
import { leadMessage } from '@/next/inquiry/telegram';
import { amendResponse, quoteResponse, registrationResponse, registrationService, viewResponse } from '@/next/parcels/service';
import { trialStore } from '@/next/parcels/store';
import { SAMPLE } from '@/next/parcels/tariff';
import { weighed } from '@/next/parcels/weighing';

const NOW = Date.parse('2027-01-10T10:00:00+07:00');
const DAY = 24 * 3_600_000;
const parcel = { ...EMPTY_PARCEL, country: 'US', vn: 'binh-duong', region: 'CA', zip: '92683', purpose: 'gift', items: [{ kind: 'clothes', name: 'Áo dài', qty: '2' }], kg: '2', l: '30', w: '20', h: '20' };
const order = {
  ...EMPTY_ORDER, role: 'sender', name: 'Nguyen Van Test', phone: '+84 900 000 000', channel: 'zalo', messaging: true, recipientName: 'Tran Thi Test', recipientPhone: '+1 714 555 0100',
  street: '123 Test Street', town: 'Westminster', amounts: ['1.500.000'], currency: 'VND', origin: 'here', agree: true, people: true, goods: true,
};
const PRIORITY = { pkg: 'priority', addOns: ['giftWrap'], speed: '' };
/** An order as the page sends it: what the customer saw is 1,500,000 + 200,000. */
const firm = { service: 'parcel-registration', locale: 'vi', idempotencyKey: 'parcel-key-0001', viewKey: 'view-key-0001', from: 'home', parcel, choice: PRIORITY, seen: { at: NOW, total: 1_700_000 }, order, context: { page: '/vi/gui-hang-quoc-te', landingPage: '/vi', referrer: '', utm: { source: 'facebook' } } };
const inbound = {
  ...firm, idempotencyKey: 'parcel-key-0002', parcel: { ...turned(parcel, 'in'), zip: '' }, choice: { pkg: '', addOns: ['pickup'], speed: 'fast' }, seen: { at: null, total: null },
  order: { ...EMPTY_ORDER, role: 'sender', name: 'Le Van Test', phone: '+1 714 555 0101', channel: 'email', email: 'test@example.com', currency: 'USD', agree: true },
};

let now = NOW;
let lanes = LANES;
const situation = async () => ({ now, live: true, states: bothWays(now, lanes, INBOUND) });
const service = () => registrationService({ store: trialStore, tariffs: [SAMPLE], situation });
const kept = () => [...globalThis.hmvTrialParcels.values()].map(({ record }) => record);
beforeEach(() => {
  now = NOW;
  lanes = LANES;
  globalThis.hmvTrialParcels.clear();
  for (const level of ['info', 'warn', 'error']) vi.spyOn(console, level).mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

test('an ordinary parcel to the U.S. is registered without anyone at HMV: its own kind of code, and the price the server made', async () => {
  const answer = await service()(firm, { recordType: 'TEST' });
  assert.equal(answer.status, 'accepted');
  assert.match(answer.reference, /^HMV-P-\d{4}-[2-9A-HJ-NP-Z]{6}$/);
  const [record] = kept();
  assert.deepEqual([record.state, record.total, record.recordType, record.source.cta], [STATES.registered, 1_700_000, 'TEST', 'home_event']);
  // The price as it was accepted, line by line, and the fees it was told of: what any later question is answered from.
  assert.deepEqual([record.price.version, record.price.at, record.price.package, record.price.addOns, record.price.fees.length], ['SAMPLE-2027-01', NOW, 1_500_000, [{ id: 'giftWrap', price: 200_000 }], 4]);
  assert.deepEqual(record.people.recipient, { name: 'Tran Thi Test', phone: '+1 714 555 0100' });
  assert.deepEqual(record.addresses, { street: '123 Test Street', town: 'Westminster' });
  assert.deepEqual(record.declared, { currency: 'VND', lines: [{ name: 'Áo dài', amount: 1_500_000 }], origin: 'here', madeIn: '' });
  // By what the chosen package weighs it: what the difference on HMV's own scale is measured from.
  assert.deepEqual(record.weight, { actual: 2, volume: 2, billed: 2, divisor: 6000 });
});

test('sent twice at once, again after a lost answer, or a day later, it is one order with one code', async () => {
  const submit = service();
  const [first, second] = await Promise.all([submit(firm, {}), submit(firm, {})]);
  assert.equal(first.reference, second.reference);
  // The answer was lost; meanwhile the quote has ended, the lane has closed and the server has another instance of the service.
  now = NOW + 2 * DAY;
  lanes = { ...LANES, US: { ...LANES.US, status: 'closed' } };
  const later = await service()({ ...firm, context: { ...firm.context, page: '/vi/gui-hang-quoc-te' } }, {});
  assert.deepEqual(later, { status: 'accepted', reference: first.reference });
  assert.equal(kept().length, 1);
  // The same key with another order is not the first one's answer.
  assert.deepEqual(await service()({ ...firm, order: { ...order, name: 'Somebody Else' } }, {}), { status: 'conflict' });
});

test('the browser’s total is compared, never believed', async () => {
  const fields = async body => (await service()({ ...firm, ...body }, {})).errors;
  assert.deepEqual(await fields({ seen: { at: NOW, total: 1_000 } }), ['quoteChanged']);
  assert.deepEqual(await fields({ seen: { at: NOW, total: null } }), ['quoteChanged']);
  assert.deepEqual(await fields({ choice: { ...PRIORITY, pkg: '' }, seen: { at: NOW, total: 200_000 } }), ['quoteChanged']);
  assert.deepEqual(await fields({ choice: { ...PRIORITY, addOns: ['giftWrap', 'gold-plating'] } }), ['quoteChanged']);
  // A parcel edited in another tab: the price on the screen was the old one's.
  assert.deepEqual(await fields({ parcel: { ...parcel, l: '40', w: '30', h: '25' } }), ['quoteChanged']);
  assert.equal(kept().length, 0);
});

test('a quote has an end, and is not made in the future', async () => {
  const fields = async at => (await service()({ ...firm, seen: { ...firm.seen, at } }, {})).errors;
  assert.deepEqual(await fields(NOW - DAY), ['quoteExpired']);
  assert.deepEqual(await fields(NOW + 1000), ['quoteExpired']);
  now = NOW + DAY - 1000;
  assert.equal((await service()(firm, {})).status, 'accepted');
});

test('a lane closed since, goods that are refused and the season that ended stop the order at the server too', async () => {
  const fields = async (body = {}) => (await service()({ ...firm, ...body }, {})).errors;
  lanes = { ...LANES, US: { ...LANES.US, status: 'closed' } };
  assert.deepEqual(await fields(), ['stopped', 'laneClosed']);
  lanes = LANES;
  assert.deepEqual(await fields({ parcel: { ...parcel, items: [{ kind: 'excluded', name: 'Pháo hoa', qty: '1' }] } }), ['stopped', 'excluded']);
  // Written as another country, it is the same country.
  assert.deepEqual(await fields({ parcel: { ...parcel, country: 'OTHER', place: 'California, USA', city: 'Westminster' } }), ['parcel']);
  now = Date.parse('2027-02-10T10:00:00+07:00');
  assert.deepEqual(await fields({ seen: { at: now, total: 1_700_000 } }), ['quoteChanged']);
});

/** From Vietnam to Japan, which HMV supplies and quotes parcel by parcel. */
const quoted = { ...inbound, idempotencyKey: 'parcel-key-0003', parcel: { ...parcel, country: 'JP', region: 'tokyo', zip: '' }, order: { ...inbound.order, phone: '+84 900 000 003' } };

test('where a person answers first, the request says what it is, with a price or about the route, has no total and asks only for who to answer', async () => {
  for (const [body, state, reasons] of [[inbound, STATES.route, ['route']], [quoted, STATES.awaiting, ['noPrice', 'laneCheck']]]) {
    globalThis.hmvTrialParcels.clear();
    assert.equal((await service()(body, {})).status, 'accepted');
    const [record] = kept();
    assert.deepEqual([record.state, record.total, record.open, record.reasons, record.choice.speed], [state, null, ['pickup'], reasons, 'fast']);
    assert.equal(record.consent.othersInformed, 'Not asked');
  }
  // A pickup HMV has no fee for makes an order with a priced package wait as well: 1,500,000 and a fee to come.
  const open = await service()({ ...firm, choice: { pkg: 'priority', addOns: ['pickup'], speed: '' }, seen: { at: NOW, total: 1_500_000 } }, {});
  assert.equal(open.status, 'accepted');
  assert.deepEqual([kept()[1].state, kept()[1].total, kept()[1].open], [STATES.awaiting, 1_500_000, ['pickup']]);
});

test('a firm order needs everything the parcel travels with; consent is asked for, each for itself', async () => {
  const fields = async patch => (await service()({ ...firm, order: { ...order, ...patch } }, {})).errors;
  assert.deepEqual(await fields({ recipientPhone: '', street: '', amounts: ['0'], origin: '' }), ['recipientPhone', 'street', 'amount0', 'origin']);
  assert.deepEqual(await fields({ origin: 'mixed' }), ['madeIn']);
  assert.deepEqual(await fields({ agree: false, people: false, goods: false, messaging: false }), ['messaging', 'agree', 'people', 'goods']);
  assert.deepEqual(await fields({ role: '' }), ['role']);
  assert.deepEqual(await fields({ phone: '123' }), ['phone']);
  assert.deepEqual(await fields({ note: 'x'.repeat(301) }), ['note']);
  // Who arranges it for two others names them both.
  assert.deepEqual(await fields({ role: 'other' }), ['senderName', 'senderPhone']);
});

test('the link shows the registration to whoever holds its key, and nothing of a person', async () => {
  const { reference } = await service()(firm, { recordType: 'TEST' });
  assert.equal(await trialStore.find(reference, 'another-key'), null);
  const ask = held => viewResponse(new Request('https://example.test/api/parcel-registration', { headers: { 'x-hmv-registration': held } }), {});
  for (const held of ['', reference, `${reference}.another-key`, `HMV-P-2027-AAAAAA.${firm.viewKey}`]) assert.equal((await ask(held)).status, 404, held);
  const answer = await ask(`${reference}.${firm.viewKey}`);
  assert.equal(answer.headers.get('cache-control'), 'no-store');
  const view = await answer.json();
  assert.deepEqual([view.reference, view.state, view.total, view.test, view.parcel.vn], [reference, STATES.registered, 1_700_000, true, 'binh-duong']);
  assert.doesNotMatch(JSON.stringify(view), /Nguyen|Tran|714|900 000|Test Street|Westminster|Áo dài|clothes|view-key/);
});

test('a review copy forgets a registration after a day, as the form says, whether or not another one comes', async () => {
  vi.useFakeTimers({ toFake: ['setTimeout'] });
  await service()(firm, { recordType: 'TEST' });
  vi.advanceTimersByTime(DAY - 1);
  assert.equal(kept().length, 1);
  vi.advanceTimersByTime(1);
  assert.equal(kept().length, 0);
});

test('a package HMV quotes: registered as a request, with no total; the price of another is never taken for it', async () => {
  const asked = { ...firm, choice: { pkg: 'premium', addOns: ['giftWrap'], speed: '' }, seen: { at: NOW, total: null } };
  assert.equal((await service()(asked, {})).status, 'accepted');
  assert.deepEqual([kept()[0].state, kept()[0].total, kept()[0].price.package], [STATES.awaiting, null, null]);
  assert.deepEqual((await service()({ ...asked, idempotencyKey: 'parcel-key-0003', seen: { at: NOW, total: 1_700_000 } }, {})).errors, ['quoteChanged']);
});

/** The registration of `firm`, and what the trial panel's requests do to it. */
async function weighing(body = firm) {
  const { reference } = await service()(body, { recordType: 'TEST' });
  const send = (change, env = {}, held = `${reference}.${firm.viewKey}`) => amendResponse(new Request('https://example.test/api/parcel-registration', { method: 'PATCH', headers: { 'content-type': 'application/json', 'x-hmv-registration': held }, body: JSON.stringify(change) }), env);
  const read = async change => {
    const answer = await send(change);
    const { state, total, weighed } = await answer.json();
    return [answer.status, state, total, weighed?.was];
  };
  return { send, read, reference };
}
const SIZE = { kg: '2', l: '30', w: '20', h: '20', fees: [] };

test('HMV’s scale: less is the customer’s, a little more is HMV’s, and anything above waits for their word', async () => {
  // As it was registered.
  assert.deepEqual(await (await weighing()).read(SIZE), [200, STATES.confirmed, 1_700_000, 1_700_000]);
  globalThis.hmvTrialParcels.clear();
  // 3 kg registered, 2 kg on the scale.
  const heavy = { ...firm, idempotencyKey: 'parcel-key-0011', parcel: { ...parcel, kg: '3' }, seen: { at: NOW, total: 2_000_000 } };
  assert.deepEqual(await (await weighing(heavy)).read(SIZE), [200, STATES.confirmed, 1_700_000, 2_000_000]);
  // Economy, half a kilogram more: 100,000 đồng, which HMV bears in the example.
  const light = { ...firm, idempotencyKey: 'parcel-key-0012', choice: { ...PRIORITY, pkg: 'economy' }, seen: { at: NOW, total: 1_200_000 } };
  assert.deepEqual(await (await weighing(light)).read({ ...SIZE, kg: '2,4' }), [200, STATES.confirmed, 1_200_000, 1_200_000]);
  // Priority, the same half kilogram: 150,000. The customer decides, once.
  const asked = await weighing({ ...firm, idempotencyKey: 'parcel-key-0013' });
  assert.deepEqual(await asked.read({ ...SIZE, kg: '2,4' }), [200, STATES.approval, 1_850_000, 1_700_000]);
  assert.equal((await asked.send(SIZE)).status, 409);
  assert.deepEqual(await asked.read({ answer: 'accept' }), [200, STATES.confirmed, 1_850_000, 1_700_000]);
  assert.equal((await asked.send({ answer: 'decline' })).status, 409);
});

test('a fee that came up is asked about too, if the customer was told of it; a parcel the package does not take goes back to a person', async () => {
  const fee = await weighing();
  assert.deepEqual(await fee.read({ ...SIZE, kg: '2,4', fees: ['repack', 'gold-plating'] }), [200, STATES.approval, 1_930_000, 1_700_000]);
  assert.deepEqual(kept()[0].weighed.fees, [{ id: 'repack', price: 80_000 }]);
  assert.deepEqual(await fee.read({ answer: 'decline' }), [200, STATES.declined, 1_930_000, 1_700_000]);
  const beyond = await weighing({ ...firm, idempotencyKey: 'parcel-key-0014' });
  assert.deepEqual(await beyond.read({ ...SIZE, kg: '20,5' }), [200, STATES.awaiting, null, 1_700_000]);
  // A box of 120 cm is one a person looks at before any price: the package has a price for its weight, and it is not asked for.
  const long = await weighing({ ...firm, idempotencyKey: 'parcel-key-0015' });
  assert.deepEqual(await long.read({ ...SIZE, l: '120' }), [200, STATES.awaiting, null, 1_700_000]);
  assert.deepEqual(await (await weighing({ ...firm, idempotencyKey: 'parcel-key-0016' })).read({ ...SIZE, l: '119' }), [200, STATES.approval, 3_500_000, 1_700_000]);
  // A request HMV has to price has nothing to weigh against.
  const open = await weighing({ ...inbound, viewKey: firm.viewKey });
  assert.equal((await open.send(SIZE)).status, 409);
});

test('a package that the scale makes dearer than a better one is not charged for: a person offers the other', async () => {
  await weighing({ ...firm, choice: { ...PRIORITY, pkg: 'economy' }, seen: { at: NOW, total: 1_200_000 } });
  const [economy, priority, premium] = SAMPLE.lanes['out-US'].packages;
  // Its carrier counts a light, large box for more.
  const tariffs = [{ ...SAMPLE, lanes: { 'out-US': { ...SAMPLE.lanes['out-US'], packages: [{ ...economy, divisor: 2000 }, priority, premium] } } }];
  const { kg, l, w, h } = SIZE;
  const onTheScale = size => {
    const { state, total } = weighed(kept()[0], { kg, l, w, h, fees: [], ...size }, tariffs);
    return [state, total];
  };
  assert.deepEqual(onTheScale({ w: '25' }), [STATES.awaiting, null]);
  // Dearer than it was, and still the saving one: the customer is asked as always.
  assert.deepEqual(onTheScale({ h: '10' }), [STATES.approval, 1_400_000]);
});

test('the scale is a review copy’s alone, for whoever holds the link, and takes figures only', async () => {
  const { send, reference } = await weighing();
  assert.equal((await send(SIZE, { VERCEL_ENV: 'production' })).status, 404);
  assert.equal((await send(SIZE, {}, `${reference}.another-key`)).status, 404);
  for (const body of [{}, null, { ...SIZE, kg: 'two' }, { ...SIZE, h: '' }, { ...SIZE, kg: 2 }]) assert.equal((await send(body)).status, 400, JSON.stringify(body));
  assert.equal((await send({ answer: 'maybe' })).status, 409);
  assert.equal(kept()[0].state, STATES.registered);
});

test('the endpoints are where the page is: none on the public site, and every record of a review copy a test', async () => {
  const post = (body, url = 'https://example.test/api/parcel-quote') => new Request(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  for (const env of [{ VERCEL_ENV: 'production' }, { VERCEL_ENV: 'production', SITE_INDEXABLE: 'true' }, { SITE_INDEXABLE: 'true' }]) {
    assert.equal((await quoteResponse(post(parcel), env)).status, 404);
    assert.equal((await registrationResponse(post(firm), env)).status, 404);
    assert.equal((await viewResponse(post({}), env)).status, 404);
  }
  const quote = await quoteResponse(post(parcel), {});
  assert.deepEqual([quote.status, quote.headers.get('cache-control'), (await quote.json()).status], [200, 'no-store', 'priced']);
  assert.deepEqual(await (await quoteResponse(post({ ...parcel, kg: '0', vn: 'atlantis' }), {})).json(), { error: 'invalid', fields: ['vn', 'kg'] });
  // A review address: another time, and a lane stopped in one direction alone.
  const review = async (query, body) => (await quoteResponse(post(body, `https://example.test/api/parcel-quote?${query}`), {})).json();
  assert.deepEqual((await review('closed=US', parcel)).reasons, ['laneClosed']);
  assert.equal((await review('closed=US', turned(parcel, 'in'))).status, 'confirm');
  assert.deepEqual((await review('closedIn=US', turned(parcel, 'in'))).reasons, ['laneClosed']);
  assert.ok((await review('at=2027-02-10T09:00', parcel)).addOns.every(({ id }) => id !== 'giftWrap'));
  const at = Date.parse('2027-01-10T10:00:00+07:00');
  const sent = await registrationResponse(post({ ...firm, seen: { ...firm.seen, at } }, 'https://example.test/api/parcel-registration?at=2027-01-10T10:00'), {});
  assert.deepEqual([sent.status, (await sent.json()).test], [201, true]);
  assert.equal(kept()[0].recordType, 'TEST');
  // The words of a review address are the address's: a body cannot bring its own.
  const forged = await registrationResponse(post({ ...firm, idempotencyKey: 'parcel-key-0009', review: { at: '2027-01-10T10:00' }, seen: { ...firm.seen, at } }, 'https://example.test/api/parcel-registration?at=2027-01-20T10:00'), {});
  assert.deepEqual(await forged.json(), { error: 'invalid', fields: ['quoteExpired'] });
});

test('without a store nothing is taken and no code is given', async () => {
  assert.deepEqual(await registrationService({ store: null, tariffs: [SAMPLE], situation })(firm, {}), { status: 'unavailable' });
});

test('the CRM’s row and message, prepared: who registered and what Logistics works by, and no other person, address or value', async () => {
  const at = { reference: 'HMV-P-2027-ABC234' };
  for (const body of [firm, quoted, inbound]) await service()(body, {});
  const [registered, priced, asked] = kept().map(record => leadOf({ ...record, ...at }));
  // Three things a customer may send here, and never one for another; the fourth, about a parcel HMV has, is another form's (classification.test.js).
  const type = inquiryType => ({ leadGroup: 'Logistics', brand: 'HMV Global Logistics', serviceCategory: 'International Parcels', inquiryType });
  assert.deepEqual([registered, priced, asked].map(classify), [type('Parcel Registration'), type('Parcel Quotation'), type('Parcel Route Inquiry')]);
  for (const lead of [registered, priced, asked]) assert.equal(destinationOf(lead), 'consol');
  const row = name => cellOf(registered, name);
  assert.equal(row('Origin'), 'Ho Chi Minh City (formerly Binh Duong), Vietnam');
  assert.equal(row('Destination'), 'California, United States, 92683');
  assert.equal(row('Cargo'), '2 × Áo dài (Clothing)');
  assert.equal(row('Volume'), '2 kg, 30 × 20 × 20 cm');
  assert.match(row('Requirements'), /Purpose: Gift, nobody pays for the goods/);
  assert.equal(row('CTA Source'), 'home_event');
  assert.equal(row('UTM Source'), 'facebook');
  assert.match(row('Notes'), /^PARCEL REGISTRATION · REGISTERED_AWAITING_HANDOVER · VN → US/);
  assert.match(cellOf(priced, 'Notes'), /^PARCEL QUOTATION · AWAITING_HMV_PRICE · VN → JP/);
  assert.match(cellOf(asked, 'Notes'), /^PARCEL ROUTE INQUIRY · AWAITING_ROUTE_CHECK · US → VN/);
  assert.equal(cellOf(asked, 'Origin'), 'California, United States');
  assert.match(cellOf(asked, 'Requirements'), /Total shown: None: HMV prices it/);
  for (const lead of [registered, priced, asked]) {
    assert.doesNotMatch(JSON.stringify(lead), /Tran Thi|Test Street|Westminster|1500000|1\.500\.000|view-key/);
    assert.ok(leadMessage(lead, 'sheet-id').includes('HMV-P-2027-ABC234'));
  }
});

test('nothing the customer said for whoever answers them is lost on the way: their note, the kind of address, the way to reach them, what matters more, each service and whether it has a price', async () => {
  /** The cells of the CRM's row for an order whose sender said this. */
  const row = async (body, said = {}) => {
    globalThis.hmvTrialParcels.clear();
    assert.equal((await service()({ ...body, ...said, order: { ...body.order, ...said.order }, parcel: { ...body.parcel, ...said.parcel } }, {})).status, 'accepted', JSON.stringify(said));
    const lead = leadOf(kept()[0]);
    return Object.fromEntries(['Notes', 'Requirements', 'Messaging Preference', 'Messaging Contact', 'Messaging Contact Consent', 'Business Email', 'WhatsApp / Phone', 'Raw Payload'].map(name => [name, cellOf(lead, name)]));
  };
  const note = 'Gọi sau 18 giờ';
  for (const body of [firm, quoted, inbound]) assert.ok((await row(body, { order: { note } })).Notes.endsWith(`The customer writes: ${note}`));
  assert.doesNotMatch((await row(firm)).Notes, /customer writes/);
  // The last part of the way costs more to a company than to a home.
  for (const [address, words] of [['home', 'Home'], ['business', 'Shop or company'], ['unsure', 'To be confirmed']]) assert.match((await row(inbound, { parcel: { address } })).Requirements, new RegExp(`Delivered to: ${words}`));
  // Four ways to be reached, each told from the others; only an app needs a leave of its own.
  const reached = async (channel, order) => { const cells = await row(quoted, { order: { channel, email: '', messaging: false, ...order } }); return ['Messaging Preference', 'Messaging Contact', 'Messaging Contact Consent', 'Business Email'].map(name => cells[name]); };
  const phone = quoted.order.phone;
  assert.deepEqual(await reached('phone'), ['Phone call', '', 'Not provided', '']);
  assert.deepEqual(await reached('email', { email: 'test@example.com' }), ['Email', '', 'Not provided', 'test@example.com']);
  assert.deepEqual(await reached('zalo', { messaging: true }), ['Zalo', phone, 'Yes', '']);
  assert.deepEqual(await reached('whatsapp', { messaging: true }), ['WhatsApp', phone, 'Yes', '']);
  // What HMV still owes a price for, and what the price shown stood on.
  assert.match((await row(quoted)).Requirements, /Matters more: A faster delivery; Added services: pickup \(HMV to price\); Total shown: None: HMV prices it/);
  assert.match((await row(firm)).Requirements, /Package: priority; Added services: giftWrap; Total shown: 1,700,000 VND, tariff SAMPLE-2027-01, charged for 2 kg/);
  // Their leave to be reminded of the next departures is theirs alone to give: HMV has to be able to see it.
  for (const reminders of [true, false]) assert.equal(JSON.parse((await row(firm, { order: { reminders } }))['Raw Payload']).consent.reminders, reminders ? 'Yes' : 'No');
});

const REPORT = ['Shipping Direction', 'Origin Country Code', 'Destination Country Code', 'International Market', 'Requester Role', 'Payer Role', 'Campaign', 'Service Category', 'Inquiry Type', 'UTM Source'];
test('what HMV counts its parcels by: the way, each end by its own code, the market, who asks, who pays and the campaign, a column each', async () => {
  /** The report's columns for an order, as the service records it at this moment. */
  const reported = async body => {
    globalThis.hmvTrialParcels.clear();
    assert.equal((await service()(body, {})).status, 'accepted');
    const lead = leadOf(kept()[0]);
    return REPORT.map(name => cellOf(lead, name));
  };
  const family = { ...inbound, order: { ...inbound.order, role: 'recipient', payer: 'sender', senderName: 'Le Van Test', senderPhone: '+1 714 555 0101', people: true } };
  const arranged = { ...firm, order: { ...order, role: 'other', senderName: 'Pham Thi Test', senderPhone: '+84 900 000 001', payer: 'recipient' } };
  const [PARCELS, ORDER, ASK, ROUTE, FACEBOOK] = ['International Parcels', 'Parcel Registration', 'Parcel Quotation', 'Parcel Route Inquiry', 'facebook'];
  const cases = [
    [firm, ['OUTBOUND_FROM_VN', 'VN', 'US', 'US', 'VN_SENDER', 'VN_SENDER', 'TET_2027', PARCELS, ORDER, FACEBOOK]],
    [arranged, ['OUTBOUND_FROM_VN', 'VN', 'US', 'US', 'ORGANISER', 'OVERSEAS_RECIPIENT', 'TET_2027', PARCELS, ORDER, FACEBOOK]],
    [quoted, ['OUTBOUND_FROM_VN', 'VN', 'JP', 'JP', 'VN_SENDER', 'VN_SENDER', 'TET_2027', PARCELS, ASK, FACEBOOK]],
    [inbound, ['INBOUND_TO_VN', 'US', 'VN', 'US', 'OVERSEAS_SENDER', 'OVERSEAS_SENDER', 'TET_2027', PARCELS, ROUTE, FACEBOOK]],
    [family, ['INBOUND_TO_VN', 'US', 'VN', 'US', 'VN_RECIPIENT', 'OVERSEAS_SENDER', 'TET_2027', PARCELS, ROUTE, FACEBOOK]],
  ];
  for (const [body, columns] of cases) assert.deepEqual(await reported(body), columns);
  // After Tết the same parcels, and no campaign.
  now = Date.parse('2027-02-10T10:00:00+07:00');
  assert.deepEqual((await reported(inbound))[6], 'REGULAR');
  const unwrapped = { ...firm, choice: { ...PRIORITY, addOns: [] }, seen: { at: now, total: 1_500_000 } };
  assert.deepEqual((await reported(unwrapped))[6], 'REGULAR');
});
