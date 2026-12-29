import { afterEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { otherNeeds } from '@/next/otherNeeds.ts';
import { publish } from '../../support/publish.js';

const needs = env => {
  for (const [name, value] of Object.entries({ SITE_INDEXABLE: 'true', INQUIRY_DELIVERY: 'log', GIFT_PARCEL_INTAKE: '', AGRI_IMPORT_INTAKE: '', ...env })) vi.stubEnv(name, value);
  return otherNeeds().map(({ id }) => id);
};
afterEach(() => vi.unstubAllEnvs());

test('Contact names a need only while its page is public and its intake is on', () => {
  const both = { GIFT_PARCEL_INTAKE: 'on', AGRI_IMPORT_INTAKE: 'on' };
  // Neither page is published: nothing, whatever the switches say.
  publish();
  assert.deepEqual(needs({}), []);
  assert.deepEqual(needs(both), []);
  publish('/send-gifts-from-vietnam', '/ecosystem/agri-trade/imports/us');
  assert.deepEqual(needs({}), []);
  assert.deepEqual(needs({ GIFT_PARCEL_INTAKE: 'on' }), ['gift']);
  assert.deepEqual(needs({ AGRI_IMPORT_INTAKE: 'on' }), ['importBuyer', 'importSupplier']);
  assert.deepEqual(needs(both), ['gift', 'importBuyer', 'importSupplier']);
});
