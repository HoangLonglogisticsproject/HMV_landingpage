import { afterEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { otherNeeds } from '@/next/otherNeeds.ts';
import { publish } from '../../support/publish.js';

const needs = env => {
  for (const [name, value] of Object.entries({ SITE_INDEXABLE: 'true', INQUIRY_DELIVERY: 'log', GIFT_PARCEL_INTAKE: '', AGRI_IMPORT_INTAKE: '', ...env })) vi.stubEnv(name, value);
  return otherNeeds().map(({ id }) => id);
};
afterEach(() => vi.unstubAllEnvs());

test('Contact names a need only while its page is public; an import needs its intake too, a gift parcel does not', () => {
  const both = { GIFT_PARCEL_INTAKE: 'on', AGRI_IMPORT_INTAKE: 'on' };
  // Neither page is published: nothing, whatever the switches say.
  publish();
  assert.deepEqual(needs({}), []);
  assert.deepEqual(needs(both), []);
  publish('/send-gifts-from-vietnam', '/ecosystem/agri-trade/imports/us');
  assert.deepEqual(needs({}), ['gift']);
  assert.deepEqual(needs({ AGRI_IMPORT_INTAKE: 'on' }), ['gift', 'importBuyer', 'importSupplier']);
  assert.deepEqual(otherNeeds().map(({ to }) => to), ['/send-gifts-from-vietnam?from=contact', '/ecosystem/agri-trade/imports/us', '/ecosystem/agri-trade/imports/us#supplier']);
  // A parcel the other way is no gift from Vietnam: its own page, once that is open.
  publish('/send-gifts-from-vietnam', '/international-parcels');
  assert.deepEqual(needs({}), ['gift', 'parcels']);
  assert.equal(otherNeeds()[1].to, '/international-parcels?from=contact');
  publish('/parcel-status');
  assert.deepEqual(needs({}), ['status']);
  publish('/ecosystem/agri-trade/imports/us');
  assert.deepEqual(needs(both), ['importBuyer', 'importSupplier']);
});
