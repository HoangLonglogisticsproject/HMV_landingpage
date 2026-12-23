import { test } from 'vitest';
import assert from 'node:assert/strict';
import { InquiryRefused, newKey, readAnswer, withKey } from '@/features/trade-desk/submission.js';
import { KEY } from '@/features/trade-desk/validation.js';

const draft = { locale: 'en', product: 'bananas', contact: { company: 'Example', email: 'a@example.com' }, website: '' };

test('only a 201 with a reference is an accepted inquiry; a TEST submission says so', () => {
  assert.deepEqual(readAnswer({ status: 201, body: { reference: 'HMV-2026-ABC123' } }), { reference: 'HMV-2026-ABC123', test: false });
  assert.deepEqual(readAnswer({ status: 201, body: { reference: 'HMV-2026-ABC123', test: true } }), { reference: 'HMV-2026-ABC123', test: true });
  for (const answer of [
    { status: 201, body: {} }, { status: 201, body: null }, { status: 201, body: { reference: 7 } },
    { status: 200, body: { reference: 'HMV-2026-ABC123' } }, { status: 503, body: { reference: 'HMV-2026-ABC123' } },
  ]) assert.throws(() => readAnswer(answer), InquiryRefused, JSON.stringify(answer));
});

test('a refused inquiry says why: the fields to correct, a used key, a safe retry only, or a failure', () => {
  const refused = answer => {
    try {
      return readAnswer(answer);
    } catch (error) {
      return [error.status, error.reason, error.fields];
    }
  };
  assert.deepEqual(refused({ status: 400, body: { error: 'invalid', fields: ['contact.email'] } }), [400, 'invalid', ['contact.email']]);
  assert.deepEqual(refused({ status: 409, body: { error: 'conflict' } }), [409, 'conflict', []]);
  assert.deepEqual(refused({ status: 503, body: { error: 'unavailable' } }), [503, 'unavailable', []]);
  // Whatever the status: the request may be stored, so only a retry with the same key is offered.
  assert.deepEqual(refused({ status: 503, body: { error: 'unconfirmed' } }), [503, 'unconfirmed', []]);
  assert.deepEqual(refused({ status: 502, body: null }), [502, 'failed', []]);
});

test('keys are valid for the server and never repeat', () => {
  assert.match(newKey(), KEY);
  assert.notEqual(newKey(), newKey());
});

test('an exact retry keeps the key; a changed content, the honeypot aside, takes a new one', () => {
  const first = withKey(draft, null);
  assert.match(first.inquiry.idempotencyKey, KEY);
  const last = { fingerprint: first.fingerprint, key: first.inquiry.idempotencyKey };
  assert.equal(withKey({ ...draft }, last).inquiry.idempotencyKey, last.key);
  // Key order and the honeypot do not make a different inquiry; any value does.
  assert.equal(withKey({ website: 'spam', contact: draft.contact, product: 'bananas', locale: 'en' }, last).inquiry.idempotencyKey, last.key);
  assert.notEqual(withKey({ ...draft, product: 'spices' }, last).inquiry.idempotencyKey, last.key);
  assert.notEqual(withKey({ ...draft, contact: { ...draft.contact, company: 'Example 2' } }, last).inquiry.idempotencyKey, last.key);
});
