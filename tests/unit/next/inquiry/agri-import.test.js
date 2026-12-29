import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { APPLICATIONS_OF } from '@/data/agriImports.js';
import { ROLES, STATUSES, importLead, importRecord, validateImport } from '@/features/agri-imports/contract.js';
import { CONSENT_VERSION } from '@/features/inquiries/consentText.js';
import { importService } from '@/next/inquiry/agri-import.js';
import { classify, destinationOf } from '@/next/inquiry/classification.js';
import { inquiryResponse } from '@/next/inquiry/http.js';
import { createInquiryService } from '@/next/inquiry/service.js';
import { testRequest } from '../../../../scripts/send-test-lead.mjs';
import { CHATS, standIns } from '../../../support/google.js';

const ON = { AGRI_IMPORT_INTAKE: 'on', INQUIRY_DELIVERY: 'log' };
const corn = {
  idempotencyKey: 'import-route-key-01', locale: 'en', kind: 'agri-import', market: 'us', use: 'CORN_FEED', role: 'supplier', status: 'GM', evidence: '', place: 'Davenport, Iowa', amount: '500', window: '', notes: '',
  contact: { company: 'Test Grain', name: 'Test Person', email: 'test@example.com' }, consent: { contact: true, version: CONSENT_VERSION }, context: { page: '/x', landingPage: '/x', referrer: '', utm: {} },
};
const post = async (body, env) => {
  const request = new Request('https://example.test/api/agri-import', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  return (await inquiryResponse(request, importService(env), {})).status;
};
const stored = () => vi.mocked(console.info).mock.calls.length;
beforeEach(() => {
  for (const level of ['info', 'warn', 'error']) vi.spyOn(console, level).mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

test('off, a request sent straight to the endpoint or from a page opened before is 503 and stores nothing', async () => {
  for (const env of [{}, { INQUIRY_DELIVERY: 'log' }, { ...ON, AGRI_IMPORT_INTAKE: 'true' }, { GIFT_PARCEL_INTAKE: 'on', INQUIRY_DELIVERY: 'log' }, { AGRI_IMPORT_INTAKE: 'on' }]) {
    assert.equal(await post({ ...corn, AGRI_IMPORT_INTAKE: 'on', intake: true }, env), 503);
  }
  assert.equal(stored(), 0);
  assert.equal(await post(corn, ON), 201);
  assert.equal(await post({ ...corn, market: 'br', idempotencyKey: 'import-route-key-02' }, ON), 400);
  assert.equal(stored(), 1);
});

test('open to HMV’s own test only: a buyer and a supplier of the test tool are recorded, a customer is told that nothing is taken', async () => {
  const TEST = { ...ON, AGRI_IMPORT_INTAKE: 'test' };
  const send = async (body, headers) => {
    const request = new Request('https://example.test/api/agri-import', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    return importService(TEST)(await request.json(), headers);
  };
  assert.equal(await post(corn, TEST), 503);
  assert.equal(stored(), 0);
  for (const name of ['import-buyer', 'import-supplier']) {
    const { to, body } = testRequest(name, `import-test-tool-${name}`);
    assert.equal(to, '/api/agri-import');
    assert.equal((await send(body, { recordType: 'TEST' })).status, 'accepted', name);
  }
  assert.equal(stored(), 2);
});

test('what the message holds follows the consent version of the request: contact details for the current one only, the sheet has them all', async () => {
  for (const [version, shown] of [[CONSENT_VERSION, true], ['2026-11-01', false], [undefined, false]]) {
    const { adapter, messages, rowsOf } = standIns();
    const submit = createInquiryService({ adapter, validate: validateImport, record: importRecord });
    assert.equal((await submit({ ...corn, consent: { contact: true, version } })).status, 'accepted');
    const [{ chat_id, text }] = messages;
    assert.equal(chat_id, CHATS.leads);
    assert.deepEqual([text.includes('test@example.com'), text.includes('Test Person')], [shown, shown], String(version));
    assert.equal(text.includes('CHECK IN GOOGLE SHEETS'), !shown);
    assert.equal(rowsOf('leads')[0]['Business Email'], 'test@example.com');
  }
});

test('the site’s classification is the one the review copy shows, for every market, application, role and status', () => {
  for (const [market, products] of Object.entries(APPLICATIONS_OF)) for (const use of Object.values(products).flat()) for (const role of ROLES) for (const status of STATUSES) {
    const record = importRecord(validateImport({ ...corn, market, use, role, status }).value, { reference: 'R', createdAt: '2027-01-04T00:00:00Z' });
    assert.deepEqual(classify(record), importLead(record));
    assert.equal(destinationOf(record), 'leads');
  }
});
