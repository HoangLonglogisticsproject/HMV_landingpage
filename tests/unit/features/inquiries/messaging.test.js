import { test } from 'vitest';
import assert from 'node:assert/strict';
import { CONSENT_VERSION } from '@/features/inquiries/consentText.js';
import { CHANNELS, NO_MESSAGING, checkMessaging, chooseChannel, isApp, messagingLine, remainingErrors, withMessaging } from '@/features/inquiries/messaging.js';
import { messagingCopy } from '@/features/inquiries/messagingCopy.js';

const errors = (preference, messaging, agreed = true) => checkMessaging({ preference, messaging }, { messaging: agreed }).errors;

test('the seven channels: an app takes its own kind of account, email none', () => {
  assert.deepEqual(Object.keys(CHANNELS), ['whatsapp', 'wechat', 'zalo', 'telegram', 'line', 'kakaotalk', 'email']);
  for (const app of Object.keys(CHANNELS).filter(isApp)) {
    for (const number of ['+84 912 345 678', '0912.345.678', '(028) 3822-1234']) assert.deepEqual(errors(app, number), [], `${app} ${number}`);
    for (const bad of ['', '  ', 'call me later', 'buyer@example.com', 'https://t.me/buyer', 'x'.repeat(65), '=1+1', 912345678, ['a'], {}, null]) {
      assert.deepEqual(errors(app, bad), ['contact.messaging'], `${app} ${bad}`);
    }
  }
  for (const app of ['wechat', 'telegram', 'line', 'kakaotalk']) for (const id of ['@hmv_buyer', 'li_ming-88', 'kim.minjun']) assert.deepEqual(errors(app, id), [], `${app} ${id}`);
  for (const app of ['whatsapp', 'zalo']) for (const id of ['li_ming-88', '12345', '+84 912 345 678 901 234']) assert.deepEqual(errors(app, id), ['contact.messaging'], `${app} ${id}`);
});

test('consent on the app is the buyer\'s, exactly true; the email is never given a second time', () => {
  for (const agreed of [false, undefined, 'true', 1]) assert.deepEqual(checkMessaging({ preference: 'zalo', messaging: '0912345678' }, { messaging: agreed }).errors, ['consent.messaging']);
  assert.deepEqual(checkMessaging({ preference: 'email' }, {}), { value: { preference: 'email' }, errors: [] });
  assert.deepEqual(errors('email', 'other@example.com'), ['contact.messaging']);
});

test('no preference is nothing at all; an unknown channel, or an account without a channel, is refused', () => {
  for (const none of [undefined, null, {}, { preference: '' }, { preference: '', messaging: '' }]) assert.deepEqual(checkMessaging(none, undefined), { value: {}, errors: [] });
  for (const unknown of ['viber', 'WhatsApp', 'constructor', '__proto__', ['whatsapp'], 1]) assert.deepEqual(errors(unknown, '0912345678'), ['contact.preference'], String(unknown));
  assert.deepEqual(errors('', '0912345678'), ['contact.messaging']);
});

test('the form: another channel asks the consent again and moves only a phone number; the request holds what was chosen', () => {
  const whatsapp = { preference: 'whatsapp', messaging: '+84 912 345 678', consent: true };
  assert.deepEqual(chooseChannel(whatsapp, 'zalo'), { preference: 'zalo', messaging: '+84 912 345 678', consent: false });
  assert.deepEqual(chooseChannel(whatsapp, 'wechat'), { preference: 'wechat', messaging: '', consent: false });
  assert.deepEqual(chooseChannel({ preference: 'line', messaging: 'kim.minjun', consent: true }, 'whatsapp', '+82 10 1234 5678').messaging, '+82 10 1234 5678');
  assert.deepEqual(chooseChannel(NO_MESSAGING, 'whatsapp', 'call me').messaging, '');
  assert.deepEqual(chooseChannel(whatsapp, 'email', '0912345678'), { preference: 'email', messaging: '', consent: false });

  const contact = { company: 'Co', email: 'a@b.co' };
  assert.deepEqual(withMessaging(contact, true), { contact, consent: { contact: true, version: CONSENT_VERSION } });
  assert.deepEqual(withMessaging(contact, true, { ...NO_MESSAGING, preference: 'email' }), { contact: { ...contact, preference: 'email' }, consent: { contact: true, version: CONSENT_VERSION } });
  assert.deepEqual(withMessaging(contact, true, whatsapp), { contact: { ...contact, preference: 'whatsapp', messaging: '+84 912 345 678' }, consent: { contact: true, version: CONSENT_VERSION, messaging: true } });

  const wrong = ['contact.email', 'contact.messaging', 'consent.messaging'];
  assert.deepEqual(remainingErrors(wrong, { ...whatsapp, consent: false }), ['contact.email', 'consent.messaging']);
  assert.deepEqual(remainingErrors(wrong, NO_MESSAGING), ['contact.email']);
  assert.deepEqual([messagingLine(whatsapp), messagingLine({ ...NO_MESSAGING, preference: 'email' }), messagingLine(NO_MESSAGING)], ['WhatsApp: +84 912 345 678', 'Email', '']);
});

test('the wording names the chosen app in both languages', () => {
  for (const lang of ['en', 'vi']) for (const [id, { name }] of Object.entries(CHANNELS)) {
    const c = messagingCopy(lang, id);
    if (isApp(id)) for (const text of [c.label, c.consent, ...Object.values(c.errors)]) assert.ok(text.includes(name), `${lang} ${id}: ${text}`);
    else assert.equal(c.label, undefined);
  }
  assert.equal(messagingCopy('en', '').title, 'How would you prefer us to contact you?');
});
