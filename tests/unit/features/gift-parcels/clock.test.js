import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';

const MINUTE = 60_000;
const SERVER = Date.parse('2027-01-20T16:50:00+07:00');
let clock;
beforeEach(async () => {
  vi.useFakeTimers();
  vi.resetModules();
  clock = await import('@/features/gift-parcels/clock.js');
});
afterEach(() => vi.useRealTimers());

test('a device set days behind or ahead tells the server’s time', () => {
  vi.setSystemTime(SERVER + 450 * 1440 * MINUTE);
  clock.heard(SERVER);
  assert.equal(clock.serverNow(), SERVER);
  vi.advanceTimersByTime(MINUTE);
  assert.equal(clock.serverNow(), SERVER + MINUTE);
  // Put right while the page is open: the next page says so.
  vi.setSystemTime(SERVER - 16 * 1440 * MINUTE);
  clock.heard(SERVER + 2 * MINUTE);
  assert.equal(clock.serverNow(), SERVER + 2 * MINUTE);
});

test('a page kept for the Back button does not turn the clock back', () => {
  vi.setSystemTime(SERVER);
  clock.heard(SERVER);
  vi.advanceTimersByTime(15 * MINUTE);
  clock.heard(SERVER);
  assert.equal(clock.serverNow(), SERVER + 15 * MINUTE);
});
