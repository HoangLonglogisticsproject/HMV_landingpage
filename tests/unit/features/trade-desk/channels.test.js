import { test } from 'vitest';
import assert from 'node:assert/strict';
import { commercialEmail, followUpChannels } from '@/features/trade-desk/channels.js';

const all = { whatsapp: '+84 909 000 000', zalo: 'https://zalo.me/0909000000', email: 'sales@hmv-sales.com' };
const sent = { reference: 'HMV-2026-7KQ4XM', subject: 'Dried Cassava Chips' };

test('English: WhatsApp first, then email; no Zalo', () => {
  const channels = followUpChannels(all, { lang: 'en', ...sent });
  assert.deepEqual(channels.map(c => c.id), ['whatsapp', 'email']);
  assert.equal(
    channels[0].href,
    `https://wa.me/84909000000?text=${encodeURIComponent('Hello HMV, I submitted inquiry HMV-2026-7KQ4XM regarding Dried Cassava Chips.')}`,
  );
  assert.equal(
    channels[1].href,
    `mailto:sales@hmv-sales.com?subject=${encodeURIComponent('HMV-2026-7KQ4XM — Dried Cassava Chips')}&body=${encodeURIComponent('Hello HMV, I submitted inquiry HMV-2026-7KQ4XM regarding Dried Cassava Chips.')}`,
  );
});

test('Vietnamese: Zalo first, then WhatsApp, then email', () => {
  const channels = followUpChannels(all, { lang: 'vi', reference: sent.reference, subject: 'Sắn lát khô' });
  assert.deepEqual(channels.map(c => c.id), ['zalo', 'whatsapp', 'email']);
  assert.equal(channels[0].href, 'https://zalo.me/0909000000');
  assert.match(decodeURIComponent(channels[1].href), /Xin chào HMV, tôi đã gửi yêu cầu HMV-2026-7KQ4XM về Sắn lát khô\.$/);
});

test('unset or malformed channels are left out, never rendered broken', () => {
  assert.deepEqual(followUpChannels({}, { lang: 'vi', ...sent }), []);
  const bad = { whatsapp: '0909', zalo: 'http://zalo.me/x', email: 'sales@hmv-sales.com?bcc=x@y.z' };
  assert.deepEqual(followUpChannels(bad, { lang: 'vi', ...sent }), []);
  assert.deepEqual(followUpChannels({ zalo: 'https://example.com/zalo' }, { lang: 'vi', ...sent }), []);
  assert.deepEqual(followUpChannels({ zalo: 'https://oa.zalo.me/123' }, { lang: 'vi', ...sent }).map(c => c.id), ['zalo']);
});

test('email: a mailbox with URL-reserved characters is refused; subject and body are encoded', () => {
  for (const email of ['sales#export@hmv-sales.com', 'sales?cc=x@hmv-sales.com', 'sales%40x@hmv-sales.com', 'sales&x@hmv-sales.com', 'a@b'])
    assert.deepEqual(followUpChannels({ email }, { lang: 'en', ...sent }), [], email);
  const [mail] = followUpChannels({ email: 'sales+export@hmv-sales.com' }, { lang: 'en', reference: 'HMV-2026-7KQ4XM', subject: 'Spices & herbs #1?' });
  const url = new URL(mail.href);
  assert.equal(url.protocol, 'mailto:');
  assert.equal(url.pathname, 'sales+export@hmv-sales.com');
  assert.equal(new URLSearchParams(url.search).get('subject'), 'HMV-2026-7KQ4XM — Spices & herbs #1?');
  assert.equal(new URLSearchParams(url.search).get('body'), 'Hello HMV, I submitted inquiry HMV-2026-7KQ4XM regarding Spices & herbs #1?.');
  assert.equal(url.hash, '');
});

test('a placeholder or retired-domain mailbox is no channel; a plain mailbox is', () => {
  for (const email of ['sales@example.com', 'sales@mail.example.org', 'sales@hmv.example', 'sales@hmv.test', 'sales@hmv.invalid', 'sales@localhost', 'sales@hmvglobal.com', 'SALES@HMVGLOBAL.COM']) {
    assert.equal(commercialEmail(email), '', email);
    assert.deepEqual(followUpChannels({ email }, { lang: 'en', ...sent }), [], email);
  }
  assert.equal(commercialEmail(' sales@hmv-global.com '), 'sales@hmv-global.com');
  assert.equal(commercialEmail(undefined), '');
});
