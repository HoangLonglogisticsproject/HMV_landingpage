import { test } from 'vitest';
import assert from 'node:assert/strict';
import { EMPTY_ORDER, orderTurned } from '@/features/parcels/contract.js';

test('a parcel the other way: nobody has moved, and no address in Vietnam becomes one abroad', () => {
  const out = { ...EMPTY_ORDER, role: 'sender', payer: 'recipient', name: 'A', recipientName: 'B', recipientPhone: '+1 555', pickupStreet: '12', pickupWard: 'P', street: '1 Example St', town: 'Westminster', amounts: ['50'], currency: 'USD', origin: 'mixed', madeIn: 'toy: China', agree: true };
  const back = orderTurned(out, 'in');
  assert.deepEqual(back, { ...out, role: 'recipient', payer: 'sender', recipientName: '', recipientPhone: '', senderName: 'B', senderPhone: '+1 555', pickupStreet: '', pickupWard: '', street: '12', town: 'P', amounts: [], currency: '', origin: '', madeIn: '' });
  // Turned again, everything is where it was but the address abroad and what customs is told, which are asked again.
  assert.deepEqual(orderTurned(back, 'out'), { ...out, street: '', town: '', amounts: [], currency: '', origin: '', madeIn: '' });
  // Who arranges it for two others, or has not said who they are, is that either way.
  for (const role of ['other', '']) assert.equal(orderTurned({ ...EMPTY_ORDER, role }, 'in').role, role);
});
