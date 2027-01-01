import { test } from 'vitest';
import assert from 'node:assert/strict';
import { EMPTY_ORDER, amountOf, currenciesOf, declaredOf, fieldsOf, isOrderField, namesOthers, orderErrors, readOrder } from '@/features/parcels/contract';
import { EMPTY_PARCEL, elsewhere, orderOf, parcelErrors, readParcel, standing, turned, wayOf } from '@/features/parcels/rules';

const parcel = { ...EMPTY_PARCEL, country: 'US', vn: 'ha-noi', region: 'TX', zip: '77036', purpose: 'gift', items: [{ kind: 'clothes', name: 'Áo dài', qty: '3' }], kg: '1,2', l: '30', w: '20', h: '5' };
const errors = patch => parcelErrors({ ...parcel, ...patch });

test('a link that names no direction is one from Vietnam', () => {
  assert.deepEqual([null, undefined, '', 'out', 'in', 'IN', 'home'].map(wayOf), ['out', 'out', 'out', 'out', 'in', 'out', 'out']);
});

test('nothing unknown passes for zero, and nothing missing for right', () => {
  assert.deepEqual(errors({}), {});
  assert.deepEqual(Object.keys(parcelErrors(EMPTY_PARCEL)), ['country', 'vn', 'i0-kind', 'i0-name', 'purpose', 'kg', 'l']);
  // Why it is sent is asked of every parcel, and never guessed.
  for (const purpose of ['', 'present']) assert.deepEqual(errors({ purpose }), { purpose: 'purpose' });
  for (const kg of ['', '0', '-1', 'two', '1e3', '2.5555']) assert.deepEqual(errors({ kg }), { kg: 'kg' }, kg);
  assert.deepEqual(errors({ h: '0' }), { h: 'dims' });
  // Not measured yet, and said so: what is given is checked all the same.
  assert.deepEqual(errors({ unsized: true, kg: '', l: '', w: '', h: '' }), {});
  assert.deepEqual(errors({ unsized: true, l: '', w: '20', h: '5' }), { l: 'dims' });
  assert.deepEqual(errors({ items: [] }), { items: 'items' });
  assert.deepEqual(errors({ items: [{ kind: 'gold', name: 'x', qty: '0' }] }), { 'i0-kind': 'kind', 'i0-name': 'name', 'i0-qty': 'qty' });
});

test('the place at the other end: a list where there is one, the postal code where the price needs it', () => {
  assert.deepEqual(errors({ region: '', zip: '' }), { region: 'region', zip: 'zipMissing' });
  assert.deepEqual(errors({ zip: '7703' }), { zip: 'zip' });
  // To Vietnam the code abroad is a help, not a condition.
  assert.deepEqual(errors({ way: 'in', zip: '' }), {});
  assert.deepEqual(errors({ country: 'KR', region: 'seoul', zip: '' }), {});
  assert.deepEqual(errors({ country: 'SG', region: '', zip: '' }), {});
  assert.deepEqual(errors({ country: 'NL', region: '', zip: '', city: '' }), { city: 'city' });
  assert.deepEqual(errors({ country: 'OTHER', region: '', zip: '', place: 'Sealand', city: 'Roughs' }), {});
  // A country of the list under another name is chosen in the list, where a lane that is stopped is stopped.
  assert.deepEqual(errors({ country: 'OTHER', region: '', zip: '', place: 'Texas, Hoa Kỳ', city: 'Houston' }), { place: 'placeListed' });
  assert.deepEqual(errors({ country: 'VN' }), { country: 'country' });
});

test('the other way round, both ends stay; a group of goods that direction does not have is asked again', () => {
  const home = turned({ ...parcel, address: 'box', items: [{ kind: 'clothes', name: 'Áo', qty: '1' }, { kind: 'animal', name: 'Chà bông', qty: '1' }] }, 'in');
  assert.deepEqual([home.way, home.country, home.vn, home.region, home.zip, home.address], ['in', 'US', 'ha-noi', 'TX', '77036', 'home']);
  assert.deepEqual(home.items, [{ kind: 'clothes', name: 'Áo', qty: '1' }, { kind: '', name: 'Chà bông', qty: '1' }]);
  const moved = elsewhere(parcel, 'CA');
  assert.deepEqual([moved.region, moved.zip, moved.vn, moved.kg], ['', '', 'ha-noi', '1,2']);
  assert.equal(elsewhere(parcel, 'US'), parcel);
});

test('whatever a request holds, a parcel is texts and nothing else', () => {
  for (const input of [null, 'x', 7, [], { items: 'x' }, { items: [null, 7, { name: {} }], kg: 2, country: ['US'], __proto__: { way: 'in' } }]) {
    const read = readParcel(input);
    assert.deepEqual(Object.keys(read).sort(), Object.keys(EMPTY_PARCEL).sort());
    assert.ok(Object.keys(parcelErrors(read)).length > 0);
  }
});

test('a choice stands while the answer still offers it, and is never replaced by another', () => {
  const quote = { status: 'priced', packages: [{ id: 'economy', price: 100, includes: [] }], surcharges: [], addOns: [{ id: 'packing', price: 10 }] };
  assert.deepEqual(standing(quote, { pkg: 'priority', addOns: ['giftWrap', 'packing'], speed: 'fast' }), { pkg: '', addOns: ['packing'], speed: '' });
  assert.deepEqual(orderOf(quote, { pkg: 'priority', addOns: ['packing'], speed: '' }).total, null);
  assert.deepEqual(orderOf(quote, { pkg: 'economy', addOns: ['packing'], speed: '' }).total, 110);
});

test('who is asked about: only the people who do not register it themselves, and where HMV collects only when it does', () => {
  assert.deepEqual(fieldsOf('sender', parcel, []), ['recipientName', 'recipientPhone', 'street', 'town']);
  assert.deepEqual(fieldsOf('recipient', parcel, ['pickup']), ['senderName', 'senderPhone', 'pickupStreet', 'pickupWard', 'street', 'town']);
  // Somebody in the U.S. who books for the family in Vietnam is no sender in the U.S.: the parcel's direction is its own.
  assert.deepEqual(fieldsOf('sender', { ...parcel, way: 'in' }, ['pickup']), ['recipientName', 'recipientPhone', 'street', 'town']);
  assert.deepEqual(fieldsOf('sender', { ...parcel, country: 'SG' }, []), ['recipientName', 'recipientPhone', 'street']);
  assert.equal(namesOthers({ ...EMPTY_ORDER, role: 'sender' }, parcel, [], false), false);
  assert.equal(namesOthers({ ...EMPTY_ORDER, role: 'sender', recipientName: 'An' }, parcel, [], false), true);
});

test('an order HMV prices first needs who to answer and no more; what it gives is checked', () => {
  const at = { parcel, addOns: [], firm: false };
  const asked = { ...EMPTY_ORDER, role: 'sender', name: 'An Test', phone: '+84 900 000 000', currency: 'VND', agree: true };
  assert.deepEqual(orderErrors(asked, at), {});
  assert.deepEqual(orderErrors({ ...asked, recipientName: 'B', recipientPhone: '12' }, at), { recipientName: 'recipientName', recipientPhone: 'recipientPhone', people: 'people' });
  assert.deepEqual(orderErrors({ ...asked, channel: 'email' }, at), { email: 'email' });
  assert.deepEqual(orderErrors({ ...asked, currency: 'KRW' }, at), { currency: 'currency' });
  // Sixty dollars with the currency left at đồng, and a million and a half without its thousands: a slip, and a wrong declaration to customs.
  for (const amount of ['60', '1.500', '1.500.000.000.000']) assert.deepEqual(orderErrors({ ...asked, amounts: [amount] }, at), { amount0: 'amount0' }, amount);
  assert.deepEqual(orderErrors({ ...asked, amounts: ['60'], currency: 'USD' }, at), {});
});

test('customs reads the value of each line and where the goods were made; the whole is known once every line is', () => {
  const two = { ...parcel, items: [...parcel.items, { kind: 'paper', name: 'Thiệp', qty: '1' }] };
  const order = { ...EMPTY_ORDER, role: 'sender', name: 'An Test', phone: '+84 900 000 000', currency: 'USD', amounts: ['80'], origin: 'here', street: '1 Example St', town: 'Houston', recipientName: 'B Test', recipientPhone: '+1 5550100001', agree: true, people: true, goods: true };
  const firm = { parcel: two, addOns: [], firm: true };
  assert.deepEqual(orderErrors(order, firm), { amount1: 'amount1' });
  assert.ok(Number.isNaN(declaredOf(two, order)));
  const whole = { ...order, amounts: ['80', '20,5'] };
  assert.deepEqual([orderErrors(whole, firm), declaredOf(two, whole)], [{}, 100.5]);
  assert.deepEqual(orderErrors({ ...whole, origin: 'mixed', madeIn: '' }, firm), { madeIn: 'madeIn' });
  assert.deepEqual(orderErrors({ ...whole, origin: 'Mars' }, firm), { origin: 'origin' });
  // From anywhere: a list of texts, as long as a parcel can be, and nothing else.
  assert.deepEqual(readOrder({ amounts: [' 5 ', 7, null], origin: ['here'] }).amounts, ['5', '', '']);
  assert.deepEqual([readOrder({ amounts: 'x' }).amounts, readOrder(null).amounts, readOrder({ amounts: Array(40).fill('1') }).amounts.length], [[], [], 10]);
  assert.deepEqual(['amount0', 'street', 'amount10', 'idempotencyKey', 'toString'].map(isOrderField), [true, true, false, false, false]);
});

test('a declared value as people write it', () => {
  for (const [typed, amount] of [['1.500.000', 1_500_000], ['1,500,000', 1_500_000], ['1 500 000', 1_500_000], ['50', 50], ['49.90', 49.9], ['49,9', 49.9]]) assert.equal(amountOf(typed), amount, typed);
  for (const typed of ['', '0', '-5', '1.50.000', 'abc', '5 USD', '1e6']) assert.ok(Number.isNaN(amountOf(typed)), typed);
  // The money of the place it leaves from is the one the form begins with.
  assert.deepEqual(currenciesOf({ way: 'out', country: 'JP' }), ['VND', 'JPY', 'USD', 'EUR']);
  assert.deepEqual(currenciesOf({ way: 'in', country: 'US' }), ['USD', 'EUR', 'VND']);
  assert.deepEqual(currenciesOf({ way: 'in', country: 'OTHER' }), ['USD', 'EUR', 'VND']);
});
