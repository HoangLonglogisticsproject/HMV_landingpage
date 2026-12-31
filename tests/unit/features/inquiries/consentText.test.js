import { test } from 'vitest';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { PRIVACY_UPDATED, privacyCopy } from '@/data/company/privacy.js';
import { CONSENT_VERSION, consentVersionOf, consentWording } from '@/features/inquiries/consentText.js';
import { CHANNELS, consentRecord, isApp, withMessaging } from '@/features/inquiries/messaging.js';
import { messagingCopy } from '@/features/inquiries/messagingCopy.js';
import { quickRfqCopy } from '@/features/inquiries/quickRfqCopy.js';
import { deskCopy } from '@/features/trade-desk/copy.js';
import { COMMERCE_NETWORK } from '@/data/ecosystem/brandCommerceNetwork.js';
import { vnCambodiaConsolidation } from '@/data/logistics/vnCambodiaConsolidation.js';
import { COMMERCE_CARGO, SERVICE } from '@/features/route-assessment/validation.js';

test('the current version names the privacy notice the site publishes, and that notice is the text it was', () => {
  // A changed text without a new date and a new consent version fails here.
  const { privacyVersion, privacySha256 } = consentWording(CONSENT_VERSION, { locale: 'en' });
  assert.deepEqual([privacyVersion, privacySha256], [PRIVACY_UPDATED, createHash('sha256').update(JSON.stringify(privacyCopy)).digest('hex')]);
});

test('the current version is, word for word, what every form shows in both languages: a changed checkbox needs a new version', () => {
  for (const lang of ['en', 'vi']) {
    const shown = service => consentWording(CONSENT_VERSION, { locale: lang, service }).processingText;
    assert.equal(quickRfqCopy[lang].consent, shown());
    assert.equal(deskCopy[lang].consent, shown());
    assert.equal(vnCambodiaConsolidation[lang].form.consent, shown(SERVICE.id));
    assert.equal(COMMERCE_NETWORK.form.consent(lang), shown(COMMERCE_CARGO.id));
    for (const id of Object.keys(CHANNELS).filter(isApp)) {
      assert.equal(messagingCopy(lang, id).consent, consentWording(CONSENT_VERSION, { locale: lang, app: CHANNELS[id].name }).messagingText);
    }
  }
});

test('a record holds each consent with its own value, reception time and words, the version and the notice, and that the tick itself was not timed', () => {
  const at = '2026-12-24T08:00:00.000Z';
  const shown = { version: CONSENT_VERSION, locale: 'vi' };
  assert.deepEqual(consentRecord({ preference: 'zalo', messaging: '0987654321' }, at, shown), {
    inquiryProcessing: 'Yes',
    messagingContact: 'Yes',
    processingReceivedAt: at,
    messagingReceivedAt: at,
    checkboxTickedAt: 'Not recorded',
    version: CONSENT_VERSION,
    privacyVersion: PRIVACY_UPDATED,
    privacySha256: 'f4a69ad81310e6d7d415efae2c557b7f9233fa8be87cdb5ff44a8aeaaf2a1e42',
    processingText: 'Tôi đồng ý để HMV xử lý và phản hồi yêu cầu.',
    messagingText: 'Tôi đồng ý để HMV liên hệ qua Zalo về yêu cầu này.',
  });
  for (const contact of [{}, { preference: 'email' }]) {
    const record = consentRecord(contact, at, shown);
    assert.deepEqual([record.messagingContact, 'messagingReceivedAt' in record, 'messagingText' in record], ['Not provided', false, false]);
  }
});

test('a page opened before the latest notice still names the text it showed', () => {
  assert.deepEqual(consentWording('2026-12-31', { locale: 'vi' }), { privacyVersion: '2026-12-31', privacySha256: '230293e7d0ba2c4c0489fb462c4b2943ec45853dda81d41f05a384e951b06612', processingText: 'Tôi đồng ý để HMV xử lý và phản hồi yêu cầu.' });
  assert.deepEqual(consentWording('2026-12-25', { locale: 'vi' }), { privacyVersion: '2026-12-25', privacySha256: 'fb9577f4fe70b3af7a7b4a7fbb38fb87af55b400036e67bb83b9929b6bf3b041', processingText: 'Tôi đồng ý để HMV xử lý và phản hồi yêu cầu.' });
});

test('every form sends the version it shows; an unknown, missing or hostile one is recorded as such, never as a text nobody saw', () => {
  assert.equal(consentVersionOf(withMessaging({}, true)), CONSENT_VERSION);
  for (const version of [undefined, '', '2020-01-01', '__proto__', 'constructor', 20261224, ['2026-12-25'], { toString: () => CONSENT_VERSION }]) {
    assert.equal(consentVersionOf({ consent: { contact: true, version } }), '');
  }
  assert.equal(consentVersionOf(null), '');
  const record = consentRecord({}, 'now', { version: '', locale: 'en' });
  assert.deepEqual([record.version, record.processingText, record.privacyVersion], ['Not recorded', undefined, undefined]);
});
