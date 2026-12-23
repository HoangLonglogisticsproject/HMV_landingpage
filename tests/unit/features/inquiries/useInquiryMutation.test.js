// @vitest-environment jsdom
import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { useQueryClient } from '@tanstack/react-query';
import { QueryProvider } from '@/components/common/QueryProvider.jsx';
import { useInquiryMutation } from '@/features/inquiries/useInquiryMutation.js';
import { InquiryRefused } from '@/features/trade-desk/submission.js';
import { sendInquiry } from '@/lib/inquiry';

// The inquiry port is the only I/O: each test decides what the API answers.
vi.mock('@/lib/inquiry', () => ({ sendInquiry: vi.fn(), contactChannels: {} }));
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const INQUIRY = { product: 'bananas', idempotencyKey: '3b241101-e2bb-4255-8caf-4136c566a962' };
let root, container, mutation, client;
const seen = (m, c) => {
  mutation = m;
  client = c;
};
beforeEach(() => {
  sendInquiry.mockReset();
  container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
});
afterEach(async () => {
  vi.restoreAllMocks();
  await act(() => root.unmount());
  container.remove();
});

function Form({ url, onRender }) {
  onRender(useInquiryMutation(url), useQueryClient());
  return null;
}
const page = url => h(QueryProvider, null, h(Form, { url, onRender: seen }));
const render = url => act(() => root.render(page(url)));
const send = async (inquiry = INQUIRY) => {
  let result;
  await act(async () => { result = await mutation.mutateAsync(inquiry).catch(error => error); });
  return result;
};

test('accepted: the reference, sent once, as given, to the endpoint of the form', async () => {
  sendInquiry.mockResolvedValue({ status: 201, body: { reference: 'HMV-2026-ABC123' } });
  await render('/api/logistics-inquiry');
  assert.deepEqual(await send(), { reference: 'HMV-2026-ABC123', test: false });
  assert.deepEqual(sendInquiry.mock.calls, [[INQUIRY, { url: '/api/logistics-inquiry' }]]);
  assert.ok(mutation.isSuccess);
  // Without an endpoint the port's own default (POST /api/inquiry) stands.
  await render();
  await send();
  assert.deepEqual(sendInquiry.mock.calls[1], [INQUIRY, undefined]);
});

test('refused, or no answer at all: an error, and never a second request by itself', async () => {
  vi.useFakeTimers();
  await render();
  for (const [answer, reason] of [
    [() => Promise.resolve({ status: 503, body: { error: 'unconfirmed' } }), 'unconfirmed'],
    [() => Promise.resolve({ status: 400, body: { error: 'invalid', fields: ['contact.email'] } }), 'invalid'],
    [() => Promise.reject(new TypeError('Failed to fetch')), undefined],
  ]) {
    sendInquiry.mockReset().mockImplementation(answer);
    const error = await send();
    assert.equal(error instanceof InquiryRefused, reason !== undefined);
    assert.equal(error.reason, reason);
    await act(() => vi.advanceTimersByTimeAsync(120_000));
    assert.equal(sendInquiry.mock.calls.length, 1, `${reason}: retrying is the buyer's choice`);
    assert.ok(mutation.isError);
  }
  vi.useRealTimers();
});

test('offline, the send is tried and fails at once: it is not held back to go out later unseen', async () => {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
  await act(() => window.dispatchEvent(new Event('offline')));
  sendInquiry.mockRejectedValue(new TypeError('Failed to fetch'));
  await render();
  assert.ok(await send() instanceof TypeError);
  assert.deepEqual([mutation.isPaused, mutation.isError], [false, true]);
  await act(() => window.dispatchEvent(new Event('online')));
  assert.equal(sendInquiry.mock.calls.length, 1);
});

test('one client for the tab, whichever form brings the provider; on the server a new one per render', async () => {
  await render();
  const first = client;
  await act(() => root.unmount());
  root = createRoot(container);
  await render();
  assert.equal(client, first);

  // Each visitor's request renders with its own client, so nothing of one can reach another.
  vi.stubGlobal('window', undefined);
  const onServer = [0, 1].map(() => {
    renderToString(page());
    return client;
  });
  vi.unstubAllGlobals();
  assert.notEqual(onServer[0], onServer[1]);
  assert.ok(onServer.every(c => c !== first));
});

test('the contact details of a send leave memory with its form', async () => {
  vi.useFakeTimers();
  sendInquiry.mockResolvedValue({ status: 201, body: { reference: 'HMV-2026-ABC123' } });
  const inquiry = { ...INQUIRY, contact: { email: 'buyer@example.com' } };
  const held = () => client.getMutationCache().getAll().filter(m => m.state.variables === inquiry).length;
  await render();
  await send(inquiry);
  assert.equal(held(), 1);
  await act(() => root.unmount());
  root = createRoot(container);
  await act(() => vi.advanceTimersByTimeAsync(2_000));
  assert.equal(held(), 0);
  vi.useRealTimers();
});
