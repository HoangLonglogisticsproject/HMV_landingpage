import assert from 'node:assert/strict';
import { test } from 'vitest';
import { HANDOVER, HANDOVER_SAMPLE } from '@/data/logistics/handover';
import { openingOf, pointsFor } from '@/features/parcels/opening';

const { points, closed } = HANDOVER_SAMPLE;
const [south, north] = points;
/** A moment of Vietnam's clock. */
const at = text => Date.parse(`${text}:00+07:00`);

test('a point is open between its hours, and otherwise says when it opens next', () => {
  // 2027-01-04 is a Monday.
  assert.deepEqual(openingOf(south, closed, at('2027-01-04T08:00')), { isOpen: true, day: '2027-01-04', from: '08:00', to: '17:00' });
  assert.deepEqual(openingOf(south, closed, at('2027-01-04T07:59')), { isOpen: false, day: '2027-01-04', from: '08:00', to: '17:00' });
  assert.equal(openingOf(south, closed, at('2027-01-04T16:59')).isOpen, true);
  // At the minute it closes, the next day: nobody is sent to a closed door.
  assert.deepEqual(openingOf(south, closed, at('2027-01-04T17:00')), { isOpen: false, day: '2027-01-05', from: '08:00', to: '17:00' });
});

test('weekends and holidays are passed over, by the calendar of Vietnam', () => {
  // Saturday: the south is open until noon, the north not at all; then both on Monday.
  assert.deepEqual(openingOf(south, closed, at('2027-01-09T09:00')), { isOpen: true, day: '2027-01-09', from: '08:00', to: '12:00' });
  assert.equal(openingOf(north, closed, at('2027-01-09T09:00')).day, '2027-01-11');
  assert.equal(openingOf(south, closed, at('2027-01-09T12:00')).day, '2027-01-11');
  // The evening in the U.S. is already the next morning in Vietnam.
  assert.equal(openingOf(south, closed, Date.parse('2027-01-04T20:30:00-08:00')).day, '2027-01-05');
  // From the last afternoon before Tết to the first day after it.
  assert.deepEqual(openingOf(south, closed, at('2027-02-03T17:00')), { isOpen: false, day: '2027-02-11', from: '08:00', to: '17:00' });
  assert.equal(openingOf(south, closed, at('2027-02-10T09:00')).isOpen, false);
});

test('nobody is told a day that nobody knows', () => {
  assert.equal(openingOf({ hours: [] }, [], at('2027-01-04T09:00')), null);
  assert.equal(openingOf(south, [{ from: '2027-01-01', until: '2027-12-31' }], at('2027-01-04T09:00')), null);
});

test('the point of the sender’s own area comes first, and the public site names none until HMV confirms one', () => {
  assert.deepEqual(pointsFor(HANDOVER_SAMPLE, 'ha-noi').map(({ id }) => id), ['north', 'south']);
  assert.deepEqual(pointsFor(HANDOVER_SAMPLE, 'can-tho').map(({ id }) => id), ['south', 'north']);
  assert.deepEqual(HANDOVER, { points: [], closed: [] });
});
