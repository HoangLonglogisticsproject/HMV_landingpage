// @vitest-environment jsdom
import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryProvider } from '@/components/common/QueryProvider.jsx';
import { IntakeAnswer } from '@/features/inquiries/IntakeAnswer.jsx';
import { useIntake } from '@/features/inquiries/useIntake.js';
import { sendInquiry } from '@/lib/inquiry';

vi.mock('@/lib/inquiry', () => ({ sendInquiry: vi.fn(), contactChannels: {} }));
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
Element.prototype.scrollIntoView ??= () => {};

let root, container, intake;
const seen = held => {
  intake = held;
};
function Form({ onRender }) {
  const held = useIntake('/api/gift-parcel');
  onRender(held);
  return h(IntakeAnswer, { lang: 'vi', result: held.result, maybeStored: held.maybeStored });
}
beforeEach(async () => {
  sendInquiry.mockReset();
  sessionStorage.clear();
  container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
  await act(() => root.render(h(QueryProvider, null, h(Form, { onRender: seen }))));
});
afterEach(async () => {
  await act(() => root.unmount());
  container.remove();
});
const send = draft => act(() => intake.send(draft));
const shown = () => container.querySelector('[data-intake]')?.dataset.intake;
const keys = () => sendInquiry.mock.calls.map(([request]) => request.idempotencyKey);

test('no answer is unconfirmed, never a success; the same content keeps its key, another content gets its own', async () => {
  sendInquiry.mockRejectedValueOnce(new TypeError('Failed to fetch'));
  assert.equal(await send({ zip: '02108' }), null);
  assert.equal(shown(), 'unconfirmed');
  assert.ok(!container.textContent.includes('đã nhận'));

  sendInquiry.mockResolvedValueOnce({ status: 502, body: { error: 'failed' } });
  await send({ zip: '02109' });
  // The first one may still be with HMV: said as long as nothing was accepted.
  assert.deepEqual([...container.querySelectorAll('[data-intake]')].map(p => p.dataset.intake), ['failed', 'maybe']);

  sendInquiry.mockResolvedValueOnce({ status: 201, body: { reference: 'HMV-2027-ABCDEF' } });
  assert.equal((await send({ zip: '02109' })).reference, 'HMV-2027-ABCDEF');
  assert.equal(shown(), 'sent');
  const [first, second, third] = keys();
  assert.notEqual(first, second);
  assert.equal(second, third);
});

test('a result that is not known is remembered through a reload, without a word of what was typed, until a request is accepted', async () => {
  sendInquiry.mockRejectedValueOnce(new TypeError('Failed to fetch'));
  await send({ zip: '02108' });
  assert.deepEqual({ ...sessionStorage }, { hmv_unconfirmed: '/api/gift-parcel' });
  // The same tab, loaded again: said before anything is sent.
  await act(() => root.unmount());
  root = createRoot(container);
  await act(() => root.render(h(QueryProvider, null, h(Form, { onRender: seen }))));
  assert.equal(shown(), 'maybe');
  sendInquiry.mockResolvedValueOnce({ status: 201, body: { reference: 'HMV-2027-ABCDEF' } });
  await send({ zip: '02108' });
  assert.equal(shown(), 'sent');
  assert.equal(sessionStorage.length, 0);
  assert.doesNotMatch(container.textContent, /an toàn|không tạo thêm/);
});

test('an intake that is off says that nothing was recorded; the server’s word on a field is kept for the form', async () => {
  sendInquiry.mockResolvedValueOnce({ status: 503, body: { error: 'unavailable' } });
  await send({ zip: '02108' });
  assert.equal(shown(), 'unavailable');
  sendInquiry.mockResolvedValueOnce({ status: 400, body: { error: 'invalid', fields: ['laneChanged'] } });
  await send({ zip: '02108' });
  assert.deepEqual(intake.result, { failure: 'invalid', fields: ['laneChanged'] });
});
