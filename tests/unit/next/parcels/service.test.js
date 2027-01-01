import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { LANES } from '@/data/logistics/giftSeason';
import { INBOUND } from '@/data/logistics/parcelLanes';
import { seasonAt } from '@/features/gift-parcels/season';
import { EMPTY_ORDER, STATES, leadOf } from '@/features/parcels/contract';
import { EMPTY_PARCEL, turned } from '@/features/parcels/rules';
import { classify, destinationOf } from '@/next/inquiry/classification';
import { cellOf } from '@/next/inquiry/sheets';
import { leadMessage } from '@/next/inquiry/telegram';
import { quoteResponse, registrationResponse, registrationService, viewResponse } from '@/next/parcels/service';
import { trialStore } from '@/next/parcels/store';
import { SAMPLE } from '@/next/parcels/tariff';

const NOW = Date.parse('2027-01-10T10:00:00+07:00');
const DAY = 24 * 3_600_000;
const parcel = { ...EMPTY_PARCEL, country: 'US', vn: 'binh-duong', region: 'CA', zip: '92683', items: [{ kind: 'clothes', name: 'Áo dài', qty: '2' }], kg: '2', l: '30', w: '20', h: '20' };
const order = {
  ...EMPTY_ORDER, role: 'sender', name: 'Nguyen Van Test', phone: '+84 900 000 000', channel: 'zalo', messaging: true, recipientName: 'Tran Thi Test', recipientPhone: '+1 714 555 0100',
  street: '123 Test Street', town: 'Westminster', amount: '1.500.000', currency: 'VND', agree: true, people: true, goods: true,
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
const situation = async () => ({ now, live: true, states: { out: seasonAt(now, { lanes }), in: seasonAt(now, { season: { on: false, endsAt: '' }, lanes: INBOUND }) } });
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
});

test('an ordinary parcel to the U.S. is registered without anyone at HMV: its own kind of code, and the price the server made', async () => {
  const answer = await service()(firm, { recordType: 'TEST' });
  assert.equal(answer.status, 'accepted');
  assert.match(answer.reference, /^HMV-P-\d{4}-[2-9A-HJ-NP-Z]{6}$/);
  const [record] = kept();
  assert.deepEqual([record.state, record.total, record.priceVersion, record.recordType, record.source.cta], [STATES.registered, 1_700_000, 'SAMPLE-2027-01', 'TEST', 'home_event']);
  assert.deepEqual(record.people.recipient, { name: 'Tran Thi Test', phone: '+1 714 555 0100' });
  assert.deepEqual(record.addresses, { street: '123 Test Street', town: 'Westminster' });
  assert.deepEqual(record.declared, { amount: 1_500_000, currency: 'VND' });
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

test('where HMV prices first, the request says so, has no total and asks only for who to answer', async () => {
  const answer = await service()(inbound, {});
  assert.equal(answer.status, 'accepted');
  const [record] = kept();
  assert.deepEqual([record.state, record.total, record.open, record.reasons, record.choice.speed], [STATES.awaiting, null, ['pickup'], ['noPrice'], 'fast']);
  assert.equal(record.consent.othersInformed, 'Not asked');
  // A pickup HMV has no fee for makes an order with a priced package wait as well: 1,500,000 and a fee to come.
  const open = await service()({ ...firm, choice: { pkg: 'priority', addOns: ['pickup'], speed: '' }, seen: { at: NOW, total: 1_500_000 } }, {});
  assert.equal(open.status, 'accepted');
  assert.deepEqual([kept()[1].state, kept()[1].total, kept()[1].open], [STATES.awaiting, 1_500_000, ['pickup']]);
});

test('a firm order needs everything the parcel travels with; consent is asked for, each for itself', async () => {
  const fields = async patch => (await service()({ ...firm, order: { ...order, ...patch } }, {})).errors;
  assert.deepEqual(await fields({ recipientPhone: '', street: '', amount: '0' }), ['recipientPhone', 'street', 'amount']);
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
  assert.doesNotMatch(JSON.stringify(view), /Nguyen|Tran|714|900 000|Test Street|Westminster|Áo dài|view-key/);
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
  await service()(firm, {});
  await service()(inbound, {});
  const [registered, asked] = kept().map(record => leadOf({ ...record, ...at }));
  assert.deepEqual(classify(registered), { leadGroup: 'Logistics', brand: 'HMV Global Logistics', serviceCategory: 'International Parcels', inquiryType: 'Parcel Registration' });
  assert.equal(classify(asked).inquiryType, 'Parcel Quotation');
  assert.equal(destinationOf(registered), 'consol');
  const row = name => cellOf(registered, name);
  assert.equal(row('Origin'), 'Ho Chi Minh City (formerly Binh Duong), Vietnam');
  assert.equal(row('Destination'), 'California, United States, 92683');
  assert.equal(row('Cargo'), '2 × Áo dài (Clothing)');
  assert.equal(row('Volume'), '2 kg, 30 × 20 × 20 cm');
  assert.equal(row('CTA Source'), 'home_event');
  assert.equal(row('UTM Source'), 'facebook');
  assert.match(row('Notes'), /^PARCEL REGISTRATION · REGISTERED_AWAITING_HANDOVER · VN → US/);
  assert.match(cellOf(asked, 'Notes'), /^PARCEL QUOTATION · AWAITING_HMV_PRICE · US → VN/);
  assert.equal(cellOf(asked, 'Origin'), 'California, United States');
  assert.match(cellOf(asked, 'Requirements'), /Total shown: None: HMV prices it/);
  for (const lead of [registered, asked]) {
    assert.doesNotMatch(JSON.stringify(lead), /Tran Thi|Test Street|Westminster|1500000|1\.500\.000|view-key/);
    assert.ok(leadMessage(lead, 'sheet-id').includes('HMV-P-2027-ABC234'));
  }
});
