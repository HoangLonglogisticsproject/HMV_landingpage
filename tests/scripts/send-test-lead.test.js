import { test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { sendTest, testRequest } from '../../scripts/send-test-lead.mjs';

const answers = (...list) => vi.fn(async () => list.shift());
const granted = () => new Response('active', { status: 200, headers: { 'set-cookie': 'hmv_test_session=1.a; Path=/api; HttpOnly' } });

test('sent from a test session only: without one nothing leaves', async () => {
  const request = testRequest('gift', 'hmv-test-key-01');
  for (const refused of [new Response('', { status: 401 }), new Response('', { status: 404 }), new Response('no cookie', { status: 200 })]) {
    const fetchImpl = answers(refused);
    await assert.rejects(sendTest(request, 'https://example.test', 'x', fetchImpl), /nothing was sent/);
    assert.equal(fetchImpl.mock.calls.length, 1);
  }
  const fetchImpl = answers(granted(), Response.json({ reference: 'HMV-1', test: true }, { status: 201 }));
  assert.deepEqual(await sendTest(request, 'https://example.test', 'x', fetchImpl), { status: 201, reference: 'HMV-1', test: true });
  const [url, { headers, body }] = fetchImpl.mock.calls[1];
  assert.deepEqual([url, headers.cookie, JSON.parse(body).idempotencyKey], ['https://example.test/api/gift-parcel', 'hmv_test_session=1.a', 'hmv-test-key-01']);
});

test('three made-up requests, each to its own endpoint, and no other name', () => {
  assert.deepEqual(['gift', 'import-buyer', 'import-supplier', 'constructor'].map(name => testRequest(name, 'k')?.to), ['/api/gift-parcel', '/api/agri-import', '/api/agri-import', undefined]);
});
