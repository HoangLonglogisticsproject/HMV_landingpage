import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { CONSENT_VERSION } from '@/features/inquiries/consentText.js';
import { giftLead, giftRecord, validateGift, GIFT_LEAD } from '@/features/gift-parcels/contract.js';
import { classify, destinationOf } from '@/next/inquiry/classification.js';
import { giftService } from '@/next/inquiry/gift-parcel.js';
import { inquiryResponse } from '@/next/inquiry/http.js';
import { createInquiryService } from '@/next/inquiry/service.js';
import { testRequest } from '../../../../scripts/send-test-lead.mjs';
import { CHATS, standIns } from '../../../support/google.js';

const NOW = Date.parse('2027-01-04T09:00:00+07:00');
const OPEN = { listed: true, status: 'open', cutoff: '2027-01-31T17:00:00+07:00', yearRound: false, waitlist: false, updatedBy: 'test', updatedAt: '2026-12-29T08:00:00+07:00' };
const lanes = { US: OPEN, AU: OPEN, CA: OPEN };
const ON = { GIFT_PARCEL_INTAKE: 'on', INQUIRY_DELIVERY: 'log' };
const gift = {
  idempotencyKey: 'gift-route-key-01', locale: 'vi', service: 'gift-parcel-review', lane: 'season', offer: 'tet', route: 'US', role: 'sender', zip: '02108', address: 'street', ready: '2027-01-08', need: '', origin: 'Đà Nẵng',
  parcels: [{ kg: '2', l: '', w: '', h: '', items: [{ kind: 'clothes', name: 'áo dài' }] }],
  contact: { name: 'Nguyen Van Test', email: 'test@example.com' }, consent: { contact: true, version: CONSENT_VERSION }, context: { page: '/x', landingPage: '/x', referrer: '', utm: {} },
};
const post = async (body, env, options) => {
  const request = new Request('https://example.test/api/gift-parcel', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const response = await inquiryResponse(request, giftService(env, { now: () => NOW, ...options }), {});
  return [response.status, await response.json()];
};
const stored = () => vi.mocked(console.info).mock.calls.length;
beforeEach(() => {
  for (const level of ['info', 'warn', 'error']) vi.spyOn(console, level).mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

test('off, a request sent straight to the endpoint or from a tab opened before is 503 and stores nothing', async () => {
  for (const env of [{}, { INQUIRY_DELIVERY: 'log' }, { ...ON, GIFT_PARCEL_INTAKE: 'true' }, { AGRI_IMPORT_INTAKE: 'on', INQUIRY_DELIVERY: 'log' }, { GIFT_PARCEL_INTAKE: 'on' }]) {
    assert.deepEqual((await post({ ...gift, GIFT_PARCEL_INTAKE: 'on', intake: true }, env, { config: { lanes } }))[0], 503);
  }
  assert.equal(stored(), 0);
  assert.equal((await post(gift, ON, { config: { lanes } }))[0], 201);
  assert.equal(stored(), 1);
});

test('operations close a lane while the intake is on: its next request is refused, the other lane goes on; off, the tab is not asked', async () => {
  let now = lanes;
  const asked = vi.fn(async () => now);
  const submit = giftService(ON, { now: () => NOW, lanes: asked });
  const send = body => submit(body, {});
  assert.equal((await send(gift)).status, 'accepted');
  now = { ...lanes, US: { ...OPEN, status: 'closed' } };
  assert.deepEqual(await send({ ...gift, idempotencyKey: 'gift-route-key-11' }), { status: 'invalid', errors: ['laneNotOpen'] });
  assert.equal((await send({ ...gift, idempotencyKey: 'gift-route-key-12', route: 'CA', zip: 'V6B 1A1' })).status, 'accepted');
  asked.mockClear();
  assert.equal((await giftService({}, { now: () => NOW, lanes: asked })(gift, {})).status, 'invalid');
  assert.equal(asked.mock.calls.length, 0);
});

test('on, the lanes and the clock are still the server’s: one lane closes without touching the others', async () => {
  // As the site stands: no lane is confirmed, so an open page is not an open lane.
  assert.deepEqual(await post(gift, ON), [400, { error: 'invalid', fields: ['laneChanged'] }]);
  assert.equal((await post({ ...gift, idempotencyKey: 'gift-route-key-00', lane: 'pending', offer: 'advice' }, ON))[0], 201);
  const shut = { ...OPEN, status: 'closed' };
  const canada = { ...gift, idempotencyKey: 'gift-route-key-02', route: 'CA', zip: 'V6B 1A1' };
  assert.deepEqual(await post(gift, ON, { config: { lanes: { ...lanes, US: shut } } }), [400, { error: 'invalid', fields: ['laneNotOpen'] }]);
  assert.equal((await post(canada, ON, { config: { lanes: { ...lanes, US: shut } } }))[0], 201);
  // Past its cut-off by the server's clock, to the minute.
  const cutoff = { ...lanes, US: { ...OPEN, cutoff: '2027-01-04T09:00:00+07:00' } };
  const today = { ...gift, ready: '2027-01-04' };
  assert.deepEqual((await post(today, ON, { config: { lanes: cutoff } }))[1].fields, ['laneChanged']);
  assert.equal((await post(today, ON, { config: { lanes: cutoff }, now: () => NOW - 60_000 }))[0], 201);
  assert.equal(stored(), 3);
});

test('HMV’s own check before any customer: a signed test session gets through on lanes nobody has opened yet, everyone else 503', async () => {
  const asked = vi.fn();
  const submit = giftService({ ...ON, GIFT_PARCEL_INTAKE: 'test' }, { now: () => NOW, lanes: asked });
  // The request HMV sends for it (scripts/send-test-lead.mjs).
  const { to, body } = testRequest('gift', 'hmv-test-key-0001');
  assert.equal(to, '/api/gift-parcel');
  assert.equal((await submit(body, {})).status, 'unavailable');
  assert.equal(stored(), 0);
  assert.equal((await submit(body, { recordType: 'TEST' })).status, 'accepted');
  assert.equal(stored(), 1);
  // And a question on a lane without a schedule.
  assert.equal((await submit(testRequest('gift-advice', 'hmv-test-key-0002').body, { recordType: 'TEST' })).status, 'accepted');
  assert.equal(stored(), 2);
  assert.equal(asked.mock.calls.length, 0);
});

test('what the message holds follows the consent version of the request: contact details for the current one only, the sheet has them all', async () => {
  for (const [version, shown] of [[CONSENT_VERSION, true], ['2026-11-01', false], [undefined, false]]) {
    const { adapter, messages, rowsOf } = standIns();
    const submit = createInquiryService({ adapter, now: () => new Date(NOW), validate: body => validateGift(body, NOW, { lanes }), record: giftRecord });
    assert.equal((await submit({ ...gift, consent: { contact: true, version } })).status, 'accepted');
    const [{ chat_id, text }] = messages;
    assert.equal(chat_id, CHATS.consol);
    assert.deepEqual([text.includes('test@example.com'), text.includes('Nguyen Van Test'), text.includes('áo dài')], [shown, shown, shown], String(version));
    assert.equal(text.includes('CHECK IN GOOGLE SHEETS'), !shown);
    const [row] = rowsOf('consol');
    assert.deepEqual([row['Contact Name'], row['Business Email'], row.Company, row['Messaging Contact Consent']], ['Nguyen Van Test', 'test@example.com', '', 'Not provided']);
  }
});

test('the site’s classification is the one the review copy shows', () => {
  const record = giftRecord(validateGift(gift, NOW, { lanes }).value, { reference: 'R', createdAt: '2027-01-04T00:00:00Z' });
  assert.deepEqual(classify(record), GIFT_LEAD);
  assert.equal(destinationOf(record), 'consol');
  for (const ask of ['advice', 'quote']) {
    const asked = giftRecord(validateGift({ ...gift, ask, lane: 'pending', offer: 'advice' }, NOW, { lanes: { US: { ...OPEN, status: 'pending' } } }).value, { reference: 'R', createdAt: '2027-01-04T00:00:00Z' });
    assert.deepEqual(classify(asked), giftLead(asked));
    assert.notEqual(giftLead(asked).inquiryType, GIFT_LEAD.inquiryType);
  }
});
