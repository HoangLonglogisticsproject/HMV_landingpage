import { test } from 'vitest';
import assert from 'node:assert/strict';
import { FEATURED } from '@/data/logistics/destinations';
import { hasLocalities, isLocality, localityLine, localityName, searchLocalities, unitName } from '@/data/logistics/localities';
import { POSTAL_EXAMPLES, hasPostalFormat, postalCode, regionOfPostal } from '@/data/logistics/postal';

const lines = (query, country = 'VN') => searchLocalities(country, query).map(id => localityLine(country, id, 'vi'));

test('Vietnam is 63 areas people know, in the 34 provinces and cities of today; each is found by both names', () => {
  const areas = searchLocalities('VN', '');
  const kept = areas.filter(id => !unitName(id, 'vi'));
  assert.deepEqual([areas.length, new Set(areas).size, kept.length], [63, 63, 34]);
  const names = kept.map(id => localityName('VN', id, 'vi'));
  for (const id of areas) {
    const unit = unitName(id, 'vi');
    // What an area became is one of the 34, never another area that is gone too.
    if (unit) assert.ok(names.includes(unit), `${id}: ${unit}`);
    assert.ok(searchLocalities('VN', localityName('VN', id, 'vi')).includes(id), id);
    assert.equal(searchLocalities('VN', localityName('VN', id, 'en'))[0], id, `${id} without accents`);
  }
});

test('what people type: a town, a short name, a title, the old province or the new one', () => {
  assert.equal(lines('sài gòn')[0], 'TP. Hồ Chí Minh');
  for (const typed of ['TP.HCM', 'tp hcm', 'Thành phố Hồ Chí Minh', 'hcm']) assert.equal(lines(typed)[0], 'TP. Hồ Chí Minh', typed);
  assert.deepEqual(lines('Hồ Chí Minh'), ['TP. Hồ Chí Minh', 'TP. Hồ Chí Minh (Bà Rịa - Vũng Tàu cũ)', 'TP. Hồ Chí Minh (Bình Dương cũ)']);
  assert.deepEqual(lines('tỉnh bình dương'), ['TP. Hồ Chí Minh (Bình Dương cũ)']);
  assert.deepEqual(lines('phu quoc'), ['An Giang (Kiên Giang cũ)']);
  assert.equal(lines('vĩnh long')[0], 'Vĩnh Long');
  assert.deepEqual(lines('atlantis'), []);
  assert.deepEqual(lines('atlantis 12345'), []);
  assert.equal(localityLine('VN', 'binh-duong', 'en'), 'Ho Chi Minh City (formerly Binh Duong)');
});

test('a district, a smaller town or a whole address leads to its area, and never comes before a province of that name', () => {
  for (const typed of ['quận 7', 'quan 12', 'Q.7', 'q7', 'Gò Vấp', 'tan binh', 'Phú Mỹ Hưng']) assert.deepEqual(lines(typed), ['TP. Hồ Chí Minh'], typed);
  assert.deepEqual(lines('cầu giấ'), ['Hà Nội']);
  assert.deepEqual([lines('thanh')[0], lines('thanh xuân')], ['Thanh Hóa', ['Hà Nội']]);
  assert.deepEqual([lines('gia la')[0], lines('gia lam')], ['Gia Lai', ['Hà Nội']]);
  assert.deepEqual(lines('nhon trach'), ['Đồng Nai']);
  assert.deepEqual(lines('Bến Lức'), ['Tây Ninh (Long An cũ)']);
  // The street has the name of a city, and the province is written last.
  assert.equal(lines('12 Nguyễn Huệ, Quận 1, TP. Hồ Chí Minh')[0], 'TP. Hồ Chí Minh');
  assert.equal(lines('Phường Ninh Kiều, Cần Thơ')[0], 'Cần Thơ');
  assert.deepEqual(lines('Điện Biên Phủ'), ['Điện Biên']);
  assert.equal(lines('Houston, TX 77036', 'US')[0], 'Texas');
});

test('each of the nine has its regions, but Singapore, which is one city; a city leads to its region', () => {
  const sizes = Object.fromEntries(FEATURED.map(country => [country, searchLocalities(country, '').length]));
  // The United States: 50 states, the capital, four territories and the three of its military mail.
  assert.deepEqual(sizes, { US: 58, GB: 4, AU: 8, CA: 13, KR: 17, JP: 47, SG: 0, DE: 16, FR: 13 });
  assert.equal(hasLocalities('SG'), false);
  assert.equal(hasLocalities('NL'), false);
  for (const [country, city, region] of [['US', 'houston', 'TX'], ['US', 'san jose', 'CA'], ['CA', 'toronto', 'ON'], ['AU', 'cabramatta', 'NSW'], ['DE', 'munich', 'bayern'], ['FR', 'paris', 'ile-de-france'], ['KR', 'ansan', 'gyeonggi'], ['JP', 'nagoya', 'aichi'], ['GB', 'london', 'england']]) {
    assert.equal(searchLocalities(country, city)[0], region, city);
  }
  assert.equal(isLocality('US', 'constructor'), false);
  assert.equal(isLocality('CA', 'TX'), false);
});

test('a postal code as its country writes it, and the state it is in', () => {
  for (const country of FEATURED) assert.equal(postalCode(country, POSTAL_EXAMPLES[country]), POSTAL_EXAMPLES[country], country);
  assert.deepEqual([postalCode('GB', 'se84pa'), postalCode('CA', 'm5v2t6'), postalCode('JP', '1600022'), postalCode('US', ' 02108 ')], ['SE8 4PA', 'M5V 2T6', '160-0022', '02108']);
  for (const [country, code] of [['US', '9268'], ['US', '00000'], ['SG', '12345'], ['GB', '12345'], ['CA', 'D1A 1A1'], ['NL', '3011 AB']]) assert.equal(postalCode(country, code), '', `${country} ${code}`);
  assert.equal(hasPostalFormat('NL'), false);
  for (const [country, code, region] of [['US', '92683', 'CA'], ['US', '77036', 'TX'], ['US', '02108', 'MA'], ['US', '96799', 'AS'], ['US', '96813', 'HI'], ['CA', 'M5V 2T6', 'ON'], ['CA', 'X0A 0H0', ''], ['AU', '2166', 'NSW'], ['AU', '2600', 'ACT'], ['AU', '0800', 'NT'], ['AU', '2620', ''], ['DE', '10365', '']]) {
    assert.equal(regionOfPostal(country, code), region, `${country} ${code}`);
  }
  // Every state a ZIP code leads to is one of the list.
  for (let i = 0; i < 1000; i += 1) {
    const state = regionOfPostal('US', `${String(i).padStart(3, '0')}01`);
    assert.ok(state === '' || isLocality('US', state), state);
  }
});
