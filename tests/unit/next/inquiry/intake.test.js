import { afterEach, expect, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import { classify, destinationOf, isClassified } from '@/next/inquiry/classification.js';
import { intakeAdapter, isIntakeOpen } from '@/next/inquiry/intake.js';

const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048, publicKeyEncoding: { type: 'spki', format: 'pem' }, privateKeyEncoding: { type: 'pkcs8', format: 'pem' } });
const SHEETS = {
  INQUIRY_DELIVERY: 'sheets', GOOGLE_SHEETS_CLIENT_EMAIL: 'x@example.iam.gserviceaccount.com', GOOGLE_SHEETS_PRIVATE_KEY: privateKey,
  GOOGLE_SHEETS_LEADS_ID: 'a'.repeat(44), GOOGLE_SHEETS_LEADS_TAB: 'Leads', GOOGLE_SHEETS_CONSOL_ID: 'b'.repeat(44), GOOGLE_SHEETS_CONSOL_TAB: 'Leads',
};
const open = env => ['gift', 'import'].map(name => isIntakeOpen(name, env));
afterEach(() => vi.restoreAllMocks());

test('each intake has its own switch: none, one, the other, both', () => {
  assert.deepEqual(open(SHEETS), [false, false]);
  assert.deepEqual(open({ ...SHEETS, GIFT_PARCEL_INTAKE: 'on' }), [true, false]);
  assert.deepEqual(open({ ...SHEETS, AGRI_IMPORT_INTAKE: 'on' }), [false, true]);
  assert.deepEqual(open({ ...SHEETS, GIFT_PARCEL_INTAKE: 'on', AGRI_IMPORT_INTAKE: 'on' }), [true, true]);
});

test('off for any other value, another delivery, or a configuration that is missing or wrong', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  const both = { ...SHEETS, GIFT_PARCEL_INTAKE: 'on', AGRI_IMPORT_INTAKE: 'on' };
  for (const value of ['', 'true', '1', 'ON', ' on', 'on ', 'off']) assert.deepEqual(open({ ...SHEETS, GIFT_PARCEL_INTAKE: value, AGRI_IMPORT_INTAKE: value }), [false, false], value);
  for (const change of [
    { INQUIRY_DELIVERY: undefined }, { INQUIRY_DELIVERY: 'webhook', INQUIRY_WEBHOOK_URL: 'https://example.test' }, { INQUIRY_DELIVERY: 'sheets+webhook' }, { INQUIRY_DELIVERY: 'cms' },
    { INQUIRY_DELIVERY: 'log', NODE_ENV: 'production' }, { GOOGLE_SHEETS_PRIVATE_KEY: undefined }, { GOOGLE_SHEETS_CLIENT_EMAIL: '' }, { GOOGLE_SHEETS_LEADS_ID: 'not an id' },
  ]) assert.deepEqual(open({ ...both, ...change }), [false, false], JSON.stringify(change));
  // Without its own sheet an intake is off, and the other one is not touched.
  assert.deepEqual(open({ ...both, GOOGLE_SHEETS_CONSOL_ID: '' }), [false, true]);
  assert.equal(intakeAdapter('import', both).name, 'sheets');
});

test('the rows of both intakes, from the validated contract only', () => {
  expect(classify({ service: { id: 'gift-parcel-review' } })).toEqual({ leadGroup: 'Logistics', brand: 'HMV Global', serviceCategory: 'International Gift Parcels', inquiryType: 'Gift Parcel Review' });
  assert.equal(destinationOf({ service: { id: 'gift-parcel-review' } }), 'consol');
  for (const [role, inquiryType] of [['buyer', 'Buyer Interest'], ['supplier', 'Supplier Introduction']]) {
    const record = { kind: 'agri-import', market: 'us', role };
    expect(classify(record)).toEqual({ leadGroup: 'Agricultural', brand: 'HMV AgriTrade', serviceCategory: 'United States Imports', inquiryType });
    assert.equal(destinationOf(record), 'leads');
  }
  // A market nobody added is for a person, never guessed; and no word of a note classifies anything.
  assert.equal(isClassified({ kind: 'agri-import', market: 'br', role: 'buyer' }), false);
  assert.equal(classify({ kind: 'non-catalog', sourcing: { group: 'other' }, notes: 'ngô Mỹ, gửi quà Tết' }).brand, 'HMV Sourcing');
});
