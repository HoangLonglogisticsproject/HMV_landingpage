import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import { seasonAt } from '@/features/gift-parcels/season.js';
import { FRESH_MS, SENDING_MS, STALE_MS, hasLaneBoard, laneSource } from '@/next/inquiry/laneBoard.js';

const NOW = Date.parse('2027-01-04T09:00:00+07:00');
const OPEN = { status: 'open', cutoff: '2027-01-31T17:00:00+07:00', yearRound: true, waitlist: false, updatedBy: 'test', updatedAt: '2026-12-29T08:00:00+07:00' };
const lanes = { US: OPEN, AU: OPEN, CA: OPEN };
const ON = { GIFT_LANES_TAB: 'Lanes' };
const HEAD = ['Lane', 'Status', 'Updated By', 'Updated At'];
const board = said => [HEAD, ...Object.entries(said).map(([lane, word]) => [lane, word, 'Tester', '04/01/2027 08:30'])];
const statesOf = async (source, now = NOW, maxAge = undefined) => Object.values(seasonAt(now, { lanes: await source(maxAge) }).lanes);
const states = (rows, over = {}) => statesOf(laneSource(ON, { read: async () => rows, lanes: { ...lanes, ...over }, now: () => NOW }));

beforeEach(() => { for (const level of ['error', 'warn']) vi.spyOn(console, level).mockImplementation(() => {}); });
afterEach(() => vi.restoreAllMocks());

test('one word closes one lane, and the two others stay as they are', async () => {
  assert.deepEqual(await states(board({ US: 'open', AU: 'open', CA: 'open' })), ['season', 'season', 'season']);
  assert.deepEqual(await states(board({ US: 'closed', AU: 'open', CA: 'open' })), ['closed', 'season', 'season']);
  assert.deepEqual(await states(board({ us: ' Open ', AU: 'FULL', CA: 'open' })), ['season', 'full', 'season']);
});

test('a slip never leaves a lane open: an unknown word closes, two rows take the strictest, no row is not confirmed', async () => {
  assert.deepEqual(await states(board({ US: 'opne', AU: '', CA: 'open' })), ['closed', 'closed', 'season']);
  assert.deepEqual(await states([...board({ US: 'open', AU: 'open' }), ['US', 'closed'], ['AU', 'full', 'Tester', '2027-01-04 08:40']]), ['closed', 'full', 'pending']);
});

test('to close, one word is enough; open and full also say who wrote it and when, in Vietnam time, never ahead of the clock', async () => {
  const us = async (...row) => (await states([...board({ AU: 'open', CA: 'open' }), ['US', ...row]]))[0];
  assert.equal(await us('closed'), 'closed');
  for (const when of ['04/01/2027 09:00', '4/1/2027 9:00', '2027-01-04 09:00', '2027-01-04T08:59:59']) assert.equal(await us('open', 'Tester', when), 'season', when);
  for (const row of [['open'], ['full'], ['open', ' ', '04/01/2027 08:30'], ['open', 'Tester'], ['open', 'Tester', 'sáng nay'], ['open', 'Tester', '04/01/2027'], ['open', 'Tester', '30/02/2026 08:30'], ['open', 'Tester', '04/01/2027 09:01']]) assert.equal(await us(...row), 'pending', JSON.stringify(row));
});

test('the tab narrows only: it opens no lane the site has not confirmed or has closed', async () => {
  const all = board({ US: 'open', AU: 'open', CA: 'full' });
  assert.deepEqual(await states(all, { US: { ...OPEN, status: 'pending' }, AU: { ...OPEN, status: 'closed' }, CA: { ...OPEN, status: 'pending' } }), ['pending', 'closed', 'pending']);
  assert.deepEqual(await states(all, { US: { ...OPEN, updatedBy: '' } }), ['pending', 'season', 'full']);
  assert.deepEqual(await states(all, { US: { ...OPEN, cutoff: '2027-01-01T00:00:00+07:00' } }), ['late', 'season', 'full']);
});

test('read once for the pages of a quarter of a minute, and again for a request being sent', async () => {
  let clock = NOW;
  let rows = board({ US: 'open', AU: 'open', CA: 'open' });
  const read = vi.fn(async () => rows);
  const source = laneSource(ON, { read, lanes, now: () => clock });
  await Promise.all([source(), source(), source()]);
  rows = board({ US: 'closed', AU: 'open', CA: 'open' });
  clock += SENDING_MS;
  assert.deepEqual(await statesOf(source), ['season', 'season', 'season']);
  assert.equal(read.mock.calls.length, 1);
  // The request finds the lane closed, and from then on so does the page.
  assert.deepEqual(await statesOf(source, NOW, SENDING_MS), ['closed', 'season', 'season']);
  assert.deepEqual(await statesOf(source), ['closed', 'season', 'season']);
  assert.equal(read.mock.calls.length, 2);
  clock += FRESH_MS;
  await source();
  assert.equal(read.mock.calls.length, 3);
  // The log tells the lanes and their words, once for each change, and nobody's name.
  assert.deepEqual(vi.mocked(console.warn).mock.calls.flat(), ['gift lanes: the tab says US open, AU open, CA open', 'gift lanes: the tab says US closed, AU open, CA open']);
});

test('two server instances: each finds a closed lane by itself, for the next request it is sent', async () => {
  let clock = NOW;
  let rows = board({ US: 'open', AU: 'open', CA: 'open' });
  const [one, two] = [1, 2].map(() => laneSource(ON, { read: async () => rows, lanes, now: () => clock }));
  await Promise.all([one(SENDING_MS), two(SENDING_MS)]);
  rows = board({ US: 'closed', AU: 'open', CA: 'open' });
  clock += SENDING_MS;
  for (const source of [one, two]) assert.deepEqual(await statesOf(source, NOW, SENDING_MS), ['closed', 'season', 'season']);
});

test('unreadable: the last answer stands for a minute, then no lane takes anything; it recovers by itself', async () => {
  let clock = NOW;
  let fails = false;
  const read = vi.fn(async () => { if (fails) throw new Error('503'); return board({ US: 'open', AU: 'closed', CA: 'open' }); });
  const source = laneSource(ON, { read, lanes, now: () => clock });
  await source();
  fails = true;
  clock += STALE_MS - 1;
  assert.deepEqual(await statesOf(source, NOW, SENDING_MS), ['season', 'closed', 'season']);
  // Not asked again by every request meanwhile.
  await source(SENDING_MS);
  assert.equal(read.mock.calls.length, 2);
  clock += 1;
  assert.deepEqual(await statesOf(source, NOW, SENDING_MS), ['pending', 'pending', 'pending']);
  fails = false;
  clock += FRESH_MS;
  assert.deepEqual(await statesOf(source), ['season', 'closed', 'season']);
});

test('a tab without its columns, or a sheet that is not configured, confirms no lane', async () => {
  assert.deepEqual(await states([['US', 'open']]), ['pending', 'pending', 'pending']);
  assert.deepEqual(await states([]), ['pending', 'pending', 'pending']);
  assert.deepEqual(await statesOf(laneSource(ON, { lanes, now: () => NOW })), ['pending', 'pending', 'pending']);
});

test('without the variable, and on a Vercel Preview whatever it was given, nothing is read', async () => {
  const read = vi.fn();
  for (const env of [{}, { GIFT_LANES_TAB: '' }, { ...ON, VERCEL_ENV: 'preview' }, { ...ON, VERCEL_ENV: 'development' }]) {
    assert.equal(hasLaneBoard(env), false);
    assert.equal(await laneSource(env, { read, lanes })(), lanes);
  }
  assert.equal(read.mock.calls.length, 0);
  assert.equal(hasLaneBoard({ ...ON, VERCEL_ENV: 'production' }), true);
});

test('the tab is read from the logistics sheet with the service account of the leads', async () => {
  const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048, publicKeyEncoding: { type: 'spki', format: 'pem' }, privateKeyEncoding: { type: 'pkcs8', format: 'pem' } });
  const asked = [];
  vi.stubGlobal('fetch', async url => {
    asked.push(decodeURIComponent(String(url)));
    return Response.json(asked.length === 1 ? { access_token: 'stand-in', expires_in: 3600 } : { values: board({ US: 'full', AU: 'open', CA: 'open' }) });
  });
  const env = { ...ON, GOOGLE_SHEETS_CONSOL_ID: 'b'.repeat(44), GOOGLE_SHEETS_CLIENT_EMAIL: 'stand-in@example.iam.gserviceaccount.com', GOOGLE_SHEETS_PRIVATE_KEY: privateKey };
  assert.deepEqual(await statesOf(laneSource(env, { lanes, now: () => NOW })), ['full', 'season', 'season']);
  assert.ok(asked[1].endsWith(`/${'b'.repeat(44)}/values/'Lanes'!A1:Z50`), asked[1]);
  vi.unstubAllGlobals();
});
