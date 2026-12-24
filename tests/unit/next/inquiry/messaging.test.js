import { afterEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { CONSENT_VERSION, consentWording } from '@/features/inquiries/consentText.js';
import { assessment } from '../../../fixtures/route-assessment/assessment.js';
import { cargoRequest } from '../../../fixtures/route-assessment/cargo.js';
import { cmsPayload, memoryAdapter } from '@/next/inquiry/adapters.js';
import { classify, destinationOf } from '@/next/inquiry/classification.js';
import { inquiryResponse } from '@/next/inquiry/http.js';
import { createCommerceCargoService, createGeneralLogisticsService, createRouteAssessmentService } from '@/next/inquiry/route-assessment.js';
import { createInquiryService } from '@/next/inquiry/service.js';
import { COLUMNS } from '@/next/inquiry/sheets.js';
import { leadMessage } from '@/next/inquiry/telegram.js';

// The preferred contact channel through every endpoint's own service: request → HTTP → validation → record → sheet columns and
// Telegram message.

const context = { page: '/contact', landingPage: '/', referrer: 'https://www.linkedin.com', utm: { source: 'LinkedIn', medium: 'social', campaign: 'q1' } };
const catalog = {
  idempotencyKey: 'messaging-key-0001', locale: 'en', product: 'bananas', destination: 'Busan', volume: { amount: '20', unit: 'mt' },
  contact: { company: 'ABC Trading', email: 'buyer@example.com', name: 'Ann', phone: '' }, consent: { contact: true },
};
const { product: _product, ...rest } = catalog;
const desk = adapter => createInquiryService({ adapter });
const FORMS = [
  ['Quick RFQ and Trade Desk, a catalogue product', desk, catalog],
  ['Trade Desk, a sourcing request', desk, { ...rest, kind: 'non-catalog', sourcing: { description: 'PET flakes', category: 'other-b2b' } }],
  ['route assessment', createRouteAssessmentService, assessment],
  ['shipments and customs', createGeneralLogisticsService, { ...assessment, service: 'general-logistics-inquiry' }],
  ['partnership assessment', createCommerceCargoService, cargoRequest],
];
const APPS = [['whatsapp', 'WhatsApp', '+84 912 345 678'], ['wechat', 'WeChat', 'li_ming-88'], ['zalo', 'Zalo', '0912 345 678'], ['telegram', 'Telegram', '@hmv_buyer'], ['line', 'LINE', 'yuki.sato'], ['kakaotalk', 'KakaoTalk', 'minjun88']];
const ask = (body, contact, consent) => ({ ...body, context, contact: { ...body.contact, ...contact }, consent: { ...body.consent, version: CONSENT_VERSION, ...consent } });
const cells = (record, ...headers) => headers.map(h => [...COLUMNS.values()].find(c => c.header === h).value(record, 'key'));
const MESSAGING = ['Messaging Preference', 'Messaging Contact', 'Inquiry Processing Consent', 'Messaging Contact Consent'];

async function post(service, body) {
  const adapter = memoryAdapter();
  const request = new Request('https://www.hmv-global.com/api/inquiry', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const response = await inquiryResponse(request, service(adapter), {});
  return { status: response.status, body: await response.json(), record: adapter.records[0] };
}

afterEach(() => vi.restoreAllMocks());

test.each(FORMS)('%s: each app reaches its columns and the Raw Payload; and Telegram; the rest is unchanged', async (_, service, body) => {
  const { record: plain } = await post(service, ask(body));
  assert.deepEqual(cells(plain, ...MESSAGING), ['', '', 'Yes', 'Not provided']);
  // Without a preference the contact is what it was before the field existed, and the consent for an app is said not to be given.
  assert.deepEqual([Object.keys(plain.contact), Object.keys(plain.consent)], [['company', 'email', 'name', 'phone'], ['inquiryProcessing', 'messagingContact', 'processingReceivedAt', 'checkboxTickedAt', 'version', 'privacyVersion', 'privacySha256', 'processingText']]);
  for (const [id, name, account] of APPS) {
    const { status, record } = await post(service, ask(body, { preference: id, messaging: ` ${account} ` }, { messaging: true }));
    assert.equal(status, 201);
    assert.deepEqual(cells(record, ...MESSAGING), [name, account, 'Yes', 'Yes']);
    const raw = JSON.parse(cells(record, 'Raw Payload')[0]);
    assert.deepEqual([raw.contact.preference, raw.contact.messaging, raw.consent], [id, account, {
      inquiryProcessing: 'Yes', messagingContact: 'Yes', processingReceivedAt: record.createdAt, messagingReceivedAt: record.createdAt, checkboxTickedAt: 'Not recorded', version: CONSENT_VERSION,
      ...consentWording(CONSENT_VERSION, { locale: record.locale, service: record.service?.id, app: name }),
    }]);
    assert.ok(raw.consent.processingText && raw.consent.messagingText.includes(name) && raw.consent.privacyVersion && raw.consent.privacySha256);
    // Classification, attribution and every other column.
    assert.deepEqual([classify(record), destinationOf(record)], [classify(plain), destinationOf(plain)]);
    const other = [...COLUMNS.values()].map(c => c.header).filter(h => ![...MESSAGING, 'Raw Payload', 'Reference', 'Received At', 'Consent At'].includes(h));
    assert.deepEqual(cells(record, ...other), cells(plain, ...other));
    const message = leadMessage(record, 'sheet');
    assert.ok(message.includes(`\nMessaging Preference: ${name}\nMessaging Contact: ${account}\nInquiry Processing Consent: Yes\nMessaging Contact Consent: Yes\n`));
  }
});

test.each(FORMS)('%s: email is the business email, stored once; an app without its account or consent is a 400, nothing stored', async (_, service, body) => {
  const email = await post(service, ask(body, { preference: 'email' }));
  assert.equal(email.status, 201);
  assert.deepEqual(cells(email.record, ...MESSAGING), ['Email', '', 'Yes', 'Not provided']);
  assert.equal(JSON.stringify(email.record).split(email.record.contact.email).length, 2);
  for (const [contact, consent, fields] of [
    [{ preference: 'whatsapp' }, { messaging: true }, ['contact.messaging']],
    [{ preference: 'whatsapp', messaging: '+84 912 345 678' }, {}, ['consent.messaging']],
    [{ preference: 'viber', messaging: 'x' }, { messaging: true }, ['contact.preference']],
    [{ messaging: '+84 912 345 678' }, {}, ['contact.messaging']],
  ]) {
    const refused = await post(service, ask(body, contact, consent));
    assert.deepEqual([refused.status, refused.body.fields, refused.record], [400, fields, undefined]);
  }
});

test('a changed channel is another inquiry for the same key, not a silent retry', async () => {
  const submit = desk(memoryAdapter());
  assert.equal((await submit(ask(catalog, { preference: 'email' }))).status, 'accepted');
  assert.equal((await submit(ask(catalog, { preference: 'zalo', messaging: '0912345678' }, { messaging: true }))).status, 'conflict');
});

test('the CMS body leaves out a campaign tag its contract refuses, and says so; the inquiry goes', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const body = cmsPayload({ idempotencyKey: 'k1', product: 'bananas', volume: { amount: '' }, requirements: {}, contact: {}, context: { utm: { source: 'zalo', medium: '', campaign: 'tháng-12' } } }, 'now');
  assert.deepEqual(body.source.utm, { source: 'zalo' });
  assert.ok(warn.mock.calls.length === 1 && !warn.mock.calls[0][0].includes('tháng'));
});

test('the CMS body has no key its contract does not know', async () => {
  const contact = { company: 'Co', email: 'a@b.co', name: '', phone: '', preference: 'zalo', messaging: '0912345678' };
  const body = cmsPayload({ locale: 'en', product: 'bananas', volume: { amount: '' }, requirements: {}, contact, context: { utm: {} } }, 'now');
  assert.deepEqual(JSON.parse(JSON.stringify(body.contact)), { company: 'Co', email: 'a@b.co' });
});
