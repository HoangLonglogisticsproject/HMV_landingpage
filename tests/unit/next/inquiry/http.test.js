import { test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { inquiryResponse } from '@/next/inquiry/http.js';

const URL_ = 'https://www.hmv-global.com/api/gift-parcel';
const ON_VERCEL = { VERCEL_ENV: 'production' };
const submit = vi.fn(async () => ({ status: 'accepted', reference: 'R' }));
const send = async (address, env = ON_VERCEL) => {
  const headers = { 'content-type': 'application/json', ...(address && { 'x-real-ip': address }) };
  return inquiryResponse(new Request(URL_, { method: 'POST', headers, body: '{}' }), submit, env);
};

test('the eleventh request of one address in a minute is refused before anything is read or stored; others and the next minute are not', async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: Date.parse('2027-01-10T09:00:00Z') });
  for (let i = 0; i < 10; i += 1) assert.equal((await send('203.0.113.7')).status, 201);
  const refused = await send('203.0.113.7');
  assert.deepEqual([refused.status, refused.headers.get('retry-after'), submit.mock.calls.length], [429, '60', 10]);
  assert.equal((await send('203.0.113.8')).status, 201);
  // A refused request does not keep its address out.
  vi.advanceTimersByTime(60_000);
  assert.equal((await send('203.0.113.7')).status, 201);
  vi.useRealTimers();
});

test('without an address that can be trusted nobody is counted: outside Vercel the header is the sender’s own word', async () => {
  for (const [address, env] of [['203.0.113.9', {}], [undefined, ON_VERCEL]]) for (let i = 0; i < 12; i += 1) assert.equal((await send(address, env)).status, 201);
});
