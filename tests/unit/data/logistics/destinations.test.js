import { test } from 'vitest';
import assert from 'node:assert/strict';
import { DESTINATION_IDS, FEATURED, destinationName, destinationsIn, isDestination, searchDestinations } from '@/data/logistics/destinations.js';

test('every country and territory once, named in both languages; the nine featured ones first, in the owner’s order', () => {
  assert.ok(DESTINATION_IDS.length > 230);
  assert.equal(new Set(DESTINATION_IDS).size, DESTINATION_IDS.length);
  for (const id of DESTINATION_IDS) for (const lang of ['en', 'vi']) assert.ok(destinationName(id, lang), `${id} ${lang}`);
  assert.deepEqual(FEATURED, ['US', 'GB', 'AU', 'CA', 'KR', 'JP', 'SG', 'DE', 'FR']);
  assert.deepEqual(searchDestinations('', 'vi').slice(0, 9), FEATURED);
  // Vietnam is where the gift leaves from.
  assert.equal(isDestination('VN'), false);
  for (const wrong of ['constructor', '__proto__', '', 'us', 'XX', null, 1]) assert.equal(isDestination(wrong), false, String(wrong));
});

test('found as people write it: either language, with or without accents, and the names in use', () => {
  for (const [typed, id] of [
    ['mỹ', 'US'], ['my', 'US'], ['hoa kỳ', 'US'], ['usa', 'US'], ['uc', 'AU'], ['Australia', 'AU'], ['nhat', 'JP'], ['japan', 'JP'], ['hàn', 'KR'], ['đài loan', 'TW'], ['dai loan', 'TW'], ['duc', 'DE'], ['phap', 'FR'],
    ['anh', 'GB'], ['uk', 'GB'], ['england', 'GB'], ['new zealand', 'NZ'], ['ha lan', 'NL'], ['holland', 'NL'], ['ba lan', 'PL'], ['séc', 'CZ'], ['malaysia', 'MY'], ['indonesia', 'ID'], ['thai lan', 'TH'], ['campuchia', 'KH'],
  ]) assert.equal(searchDestinations(typed, 'vi')[0], id, typed);
  assert.deepEqual(searchDestinations('xyzxyz', 'vi'), []);
});

test('a country of the list written by hand is recognised, so that a stopped lane is not reached as “somewhere else”', () => {
  for (const [text, id] of [['Mỹ', 'US'], ['California, USA', 'US'], ['Toronto, Canada', 'CA'], ['nhật bản', 'JP']]) assert.ok(destinationsIn(text).includes(id), text);
  assert.deepEqual(destinationsIn('Đảo nhỏ giữa đại dương'), []);
});
