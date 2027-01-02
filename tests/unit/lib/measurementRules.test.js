import { test } from 'vitest';
import assert from 'node:assert/strict';
import { MARKETS, NEEDS, QUOTE_SOURCES } from '@/data/logistics/freight.js';
import { CAMPAIGN_TAGS, LINK_CHOICES, STEP_PLACE } from '@/data/linkTags.js';
import { ENTRIES } from '@/features/gift-parcels/contract.js';
import { ENTRIES as PARCEL_ENTRIES } from '@/features/parcels/contract.js';
import { PLACE } from '@/features/parcels/steps.js';
import { ASKS, ROLES } from '@/features/gift-parcels/rules.js';
import { contactSelection } from '@/features/inquiries/contactParams.js';
import { cleanAddress, cleanReferrer, isRecord, publicAddress } from '@/lib/measurementRules.js';

const SITE = 'https://www.hmv-global.com';
const again = (text, times) => (times ? again(encodeURIComponent(text), times - 1) : text);
const google = href => cleanAddress(href, { tags: CAMPAIGN_TAGS });
const bar = href => publicAddress(href, { tags: CAMPAIGN_TAGS, choices: LINK_CHOICES, hasPlace: id => id === 'request' || STEP_PLACE.test(id) });

// Made up: a domain reserved for examples, and numbers that are nobody's.
const PERSONAL = [
  'buyer@example.com', 'buyer＠example．com', 'người.mua@ví-dụ.vn', 'Nguyen Van Test', 'nguyen_van_test',
  '12345678', '20270110', '0912345678', '+84 912 345 678', '0912_345_678', '٠٩١٢٣٤٥٦٧٨', '０９１２３４５６７８', '1234567890123456789012', '120210000000000123',
  'AB123456789VN', '1Z999AA10123456784', 'HMV-2027-ABC234', 'Lan-0912-345-678-HaNoi', 'ChiLan_0912_34_56_78_Tokyo', 'facebook 0912345678',
];
const NAMES = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'utm_id', 'gclid', 'gbraid', 'wbraid', 'fbclid', 'way', 'to', 'as', 'ask', 'from', 'service', 'need', 'market', 'product', 'email', 'x'];

test('nothing but listed words leaves in a link, whatever the parameter, the length or the encoding: 8 and 22 digits too', () => {
  for (const text of PERSONAL) for (const times of [1, 2, 3]) for (const name of NAMES) {
    const query = `${name}=${again(text, times)}`;
    const counted = ['utm_source', 'utm_medium', 'utm_campaign'].includes(name) ? `?${name}=unlisted` : '';
    assert.equal(google(`${SITE}/vi?${query}#${again(text, times)}`), `${SITE}/vi${counted}`, query);
    assert.equal(bar(`${SITE}/vi?${query}#${again(text, times)}`), `${SITE}/vi${counted}`, query);
  }
});

test('the links HMV shares, and the clicks of Google and Meta, keep their attribution', () => {
  const share = (source, medium) => `${SITE}/vi/gui-qua-tu-viet-nam?to=jp&as=family&utm_source=${source}&utm_medium=${medium}&utm_campaign=tet_2027&utm_content=nguoi_than_o_xa#request`;
  for (const [source, medium] of [['facebook', 'social'], ['facebook', 'cpc'], ['zalo', 'message'], ['google', 'cpc'], ['internal', 'test']]) {
    assert.equal(bar(share(source, medium)), share(source, medium));
    assert.equal(google(share(source, medium)), `${SITE}/vi/gui-qua-tu-viet-nam?utm_source=${source}&utm_medium=${medium}&utm_campaign=tet_2027&utm_content=nguoi_than_o_xa`);
  }
  assert.equal(google(`${SITE}/?utm_source=Facebook&utm_campaign=+TET_2027+`), `${SITE}/?utm_source=facebook&utm_campaign=tet_2027`);
  // A post whose words nobody has listed still counts for its network.
  assert.equal(google(`${SITE}/?utm_source=zalo&utm_medium=message&utm_campaign=he_2027&utm_content=anh_1`), `${SITE}/?utm_source=zalo&utm_medium=message&utm_campaign=unlisted`);
  const click = 'EAIaIQobChMI_madeUp-click7KwIVx8LCCh0ABCDEFGH';
  for (const name of ['gclid', 'gbraid', 'wbraid']) assert.equal(google(`${SITE}/vi?${name}=${click}`), `${SITE}/vi?${name}=${click}`);
  assert.equal(google(`${SITE}/vi?fbclid=${click}`), `${SITE}/vi`);
  assert.equal(bar(`${SITE}/vi?fbclid=IwY2xjawMadeUp_aem_${click}`), `${SITE}/vi?fbclid=IwY2xjawMadeUp_aem_${click}`);
});

test('every listed word is a plain word, and the choices are those of the forms', () => {
  for (const word of Object.values({ ...CAMPAIGN_TAGS, ...LINK_CHOICES }).flat()) assert.match(word, /^(?!.*\d{5})[a-z][a-z0-9_.-]{1,39}$/);
  assert.deepEqual([LINK_CHOICES.as, LINK_CHOICES.ask], [ROLES, ASKS]);
  assert.deepEqual([LINK_CHOICES.need, LINK_CHOICES.market], [Object.keys(NEEDS), Object.keys(MARKETS)]);
  assert.deepEqual(new Set(LINK_CHOICES.from), new Set([ENTRIES, PARCEL_ENTRIES, QUOTE_SOURCES].flatMap(Object.keys)));
  for (const service of LINK_CHOICES.service) assert.notEqual(contactSelection(new URLSearchParams({ service })).lane, 'agriculture');
  const freight = `${SITE}/contact?service=logistics&need=sea&market=us&from=logistics`;
  assert.equal(bar(freight), freight);
});

test('a parcel’s direction, country and person stay in the address with the campaign and the step; the code and the key of a registration never do', () => {
  const link = `${SITE}/vi/gui-hang-quoc-te?way=in&to=jp&as=family&from=home_family&utm_source=facebook&utm_medium=social&utm_campaign=tet_2027&utm_content=nguoi_than_o_xa`;
  for (const place of ['', ...Object.values(PLACE).filter(Boolean).map(id => `#${id}`), '#done-1', '#done-12']) assert.equal(bar(link + place), link + place);
  assert.equal(google(`${link}#confirm`), `${SITE}/vi/gui-hang-quoc-te?utm_source=facebook&utm_medium=social&utm_campaign=tet_2027&utm_content=nguoi_than_o_xa`);
  const record = '#HMV-P-2027-ABC234.0f3b6d2e-1c4a-4e8b-9a77-2f1d3c4b5a69';
  assert.equal(bar(link + record), link);
  assert.deepEqual([record, record.toLowerCase(), '#HMV-2027-ABC234', '#request', '#done-1', ''].map(isRecord), [true, true, true, false, false, false]);
});

test('the page before is the name of its site alone', () => {
  assert.equal(cleanReferrer(''), '');
  assert.equal(cleanReferrer('not an address'), '');
  assert.equal(cleanReferrer('https://mail.example.com/u/buyer@example.com?q=12345678'), 'https://mail.example.com/');
  assert.equal(cleanReferrer('android-app://com.facebook.katana/x'), 'android-app://com.facebook.katana/');
  assert.equal(cleanReferrer(`${SITE}/vi/0912345678?utm_source=zalo`), `${SITE}/`);
});
