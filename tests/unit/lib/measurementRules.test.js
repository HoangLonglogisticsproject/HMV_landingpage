import { test } from 'vitest';
import assert from 'node:assert/strict';
import { cleanAddress, cleanReferrer, publicAddress } from '@/lib/measurementRules.js';
import { holdsPersonalData } from '@/lib/personalData.js';

const SITE = 'https://www.hmv-global.com';
const again = (text, times) => (times ? again(encodeURIComponent(text), times - 1) : text);

// Made up: a domain reserved for examples, and numbers that are nobody's.
const PERSONAL = [
  'buyer@example.com', 'spring|buyer@example.com|2027', 'buyer＠example．com', 'buyer @ example.com', 'buyer@exam\u200Bple.com', 'người.mua@ví-dụ.vn', 'mailto:buyer@example.com',
  '0912345678', '+84912345678', '84912345678', '912345678', '0912 345 678', '0912.345.678', '(0912) 345-678', '+84 (0)912 345 678', '0912_345_678', '0912|345|678', '+1 415-555-2671', '4155552671', '+44 20 7946 0958',
  '０９１２３４５６７８', '٠٩١٢٣٤٥٦٧٨', '091\u200B2345678', 'tel0912345678x', 'Tết 2027 – 0912 345 678 – chị Lan', '0912345678 0987654321',
  'AB123456789VN', 'HMV-2027-ABC234', 'hmv-2027-abc234',
];
const CAMPAIGNS = [
  'facebook', 'google', 'zalo', 'cpc', 'paid_social', 'message', 'tet_2027', 'me_va_con', 'nguoi_than_o_xa', 'Tết 2027 – Nhật Bản', 'quà-tết_gửi-Úc', '春季|展会', '바나나 2026', 'Q4: 50%_off (EU/US) & more!',
  '2027-01-10', '10/01/2027', '2027.01.10-2027.02.05', '20270110', '2026-2027', '@hmvglobal', 'tea@2.50', 'hmv-global.com', '{{campaign.name}}', '120210000000000123', '23851234567890123', '🍌-sale',
];

test('an email address, a phone number, a parcel code or a reference is found however it is written and however many times it is encoded', () => {
  for (const text of PERSONAL) for (const times of [0, 1, 2, 3]) assert.equal(holdsPersonalData(again(text, times)), true, again(text, times));
  for (const text of CAMPAIGNS) for (const times of [0, 1, 2]) assert.equal(holdsPersonalData(again(text, times)), false, again(text, times));
  // An encoding that is none beside one that is.
  assert.equal(holdsPersonalData('50%_off buyer%2540example.com'), true);
  assert.equal(holdsPersonalData('%ZZ%E0%A4%A tet'), false);
});

test('no campaign tag, click, choice, unknown parameter, path or anchor carries one to GA4 or into the address Meta reads; the rest stays', () => {
  const names = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'gclid', 'fbclid', 'to', 'product', 'email', 'x'];
  for (const text of PERSONAL) for (const times of [1, 2, 3]) for (const name of names) {
    const href = `${SITE}/vi?utm_source=facebook&utm_medium=cpc&${name}=${again(text, times)}`;
    const left = name.startsWith('utm_s') || name.startsWith('utm_m') ? [] : ['utm_source=facebook'];
    for (const clean of [cleanAddress(href), publicAddress(href)]) {
      assert.equal(holdsPersonalData(clean), false, `${href} → ${clean}`);
      for (const tag of left) assert.ok(clean.includes(tag), clean);
    }
  }
  for (const text of ['buyer@example.com', '0912345678']) {
    assert.equal(cleanAddress(`${SITE}/vi/${again(text, 1)}`), `${SITE}/`);
    assert.equal(publicAddress(`${SITE}/vi/${again(text, 1)}`), null);
    assert.equal(publicAddress(`${SITE}/vi#${text}`), `${SITE}/vi`);
  }
  assert.equal(publicAddress(`${SITE}/vi?name=Nguyen+Van+Test&utm_source=zalo`), `${SITE}/vi?utm_source=zalo`);
});

test('the links HMV shares, and the clicks of Google and Meta, keep their attribution', () => {
  const share = (source, medium) => `${SITE}/vi/gui-qua-tu-viet-nam?to=jp&as=family&utm_source=${source}&utm_medium=${medium}&utm_campaign=tet_2027&utm_content=nguoi_than_o_xa#request`;
  for (const [source, medium] of [['facebook', 'social'], ['facebook', 'cpc'], ['zalo', 'message'], ['google', 'cpc']]) {
    assert.equal(publicAddress(share(source, medium)), share(source, medium));
    assert.equal(cleanAddress(share(source, medium)), `${SITE}/vi/gui-qua-tu-viet-nam?utm_source=${source}&utm_medium=${medium}&utm_campaign=tet_2027&utm_content=nguoi_than_o_xa`);
  }
  const click = 'EAIaIQobChMI_madeUp-click7KwIVx8LCCh0ABCDEFGH';
  for (const name of ['gclid', 'gbraid', 'wbraid']) assert.equal(cleanAddress(`${SITE}/vi?${name}=${click}`), `${SITE}/vi?${name}=${click}`);
  const ad = `${SITE}/vi?fbclid=IwY2xjawMadeUp_aem_${click}&utm_source=facebook`;
  assert.equal(publicAddress(ad), ad);
  for (const tag of CAMPAIGNS) assert.equal(new URL(cleanAddress(`${SITE}/?${new URLSearchParams({ utm_campaign: tag })}`)).searchParams.get('utm_campaign'), tag);
  for (const link of ['/contact?service=logistics&need=freight&market=US&from=logistics', '/contact?product=Dried+Cassava+Chips']) assert.equal(publicAddress(SITE + link), SITE + link);
});

test('the page before: of another site its name alone, of this one its clean address', () => {
  assert.equal(cleanReferrer('', SITE), '');
  assert.equal(cleanReferrer('not an address', SITE), '');
  assert.equal(cleanReferrer('https://mail.example.com/u/buyer@example.com?q=0912345678', SITE), 'https://mail.example.com/');
  assert.equal(cleanReferrer('android-app://com.facebook.katana/x', SITE), 'android-app://com.facebook.katana/');
  assert.equal(cleanReferrer(`${SITE}/vi?utm_source=zalo&email=buyer%40example.com`, SITE), `${SITE}/vi?utm_source=zalo`);
});
