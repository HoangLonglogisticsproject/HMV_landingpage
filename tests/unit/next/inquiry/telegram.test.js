import { afterEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { assessment } from '../../../fixtures/route-assessment/assessment.js';
import { cargoRequest } from '../../../fixtures/route-assessment/cargo.js';
import { requirementsFor } from '@/features/trade-desk/rules.js';
import { CONSENT_VERSION } from '@/features/inquiries/consentText.js';
import { memoryAdapter } from '@/next/inquiry/adapters.js';
import { createCommerceCargoService, createGeneralLogisticsService, createRouteAssessmentService } from '@/next/inquiry/route-assessment.js';
import { createInquiryService } from '@/next/inquiry/service.js';
import { COLUMNS, cellOf } from '@/next/inquiry/sheets.js';
import { inspectChannel, telegramFromEnv, telegramNotifier } from '@/next/inquiry/telegram.js';

// What Sales gets in the two private channels: everything the customer gave, in every form, the same as the sheet has; in the right
// channel only, and never in a log.

const TOKEN = `123456789:${'A'.repeat(35)}`;
const CHATS = { leads: '-1001111111111', consol: '-1002222222222' };
const contact = { company: 'Công ty Á Châu', name: 'Nguyễn Thị Linh', email: 'linh@achau.example', phone: '+84 912 345 678', preference: 'wechat', messaging: 'linh_88' };
const consent = { contact: true, messaging: true, version: CONSENT_VERSION };
const context = { page: '/vi/lien-he', landingPage: '/san-pham', referrer: 'https://www.linkedin.com', utm: { source: 'LinkedIn', medium: 'social', campaign: 'tháng-12|春季' } };
const desk = { idempotencyKey: 'telegram-key-00001', locale: 'vi', destination: 'Busan, South Korea', volume: { amount: '20', unit: 'mt_month' }, notes: 'Cần báo giá CIF\nTrước thứ Sáu' };
const service = adapter => createInquiryService({ adapter });
const shipment = { ...assessment, origin: 'Bình Dương, Việt Nam', frequency: 'Weekly', notes: 'Handle with care' };
const FORMS = [
  ['catalogue product', service, { ...desk, product: 'dried-cassava-chips', origin: 'cambodia', requirements: { starch: '70', moisture: '14' } }, 'leads', 'HMV Global AgriTrade',
    ['Product: Dried cassava chips', 'Origin: Cambodia', 'Destination: Busan, South Korea', 'Volume: 20 MT / month', 'Requirements: Required starch %: 70; Maximum moisture %: 14', 'Notes: Cần báo giá CIF Trước thứ Sáu']],
  ['sourcing request', service, { ...desk, kind: 'non-catalog', sourcing: { description: 'Recycled PET flakes', category: 'other-b2b' } }, 'consol', 'HMV Global Sourcing',
    ['Product: Not in catalogue: Recycled PET flakes', 'Destination: Busan, South Korea', 'Volume: 20 MT / month', 'Notes: Cần báo giá CIF Trước thứ Sáu']],
  ['route assessment', createRouteAssessmentService, shipment, 'consol', 'HMV Global Logistics',
    [`Cargo: ${assessment.cargo}`, 'Origin: Bình Dương, Việt Nam', `Destination: ${assessment.destination}`, `Volume: ${assessment.volume}`, 'Frequency: Weekly', 'Notes: Handle with care']],
  ['shipments and customs', createGeneralLogisticsService, { ...shipment, service: 'general-logistics-inquiry' }, 'consol', 'HMV Global Logistics',
    [`Cargo: ${assessment.cargo}`, 'Origin: Bình Dương, Việt Nam', `Destination: ${assessment.destination}`, 'Notes: Handle with care']],
  ['partnership', createCommerceCargoService, cargoRequest, 'consol', 'HMV Global Commerce Network',
    ['Cargo: Fulfillment parcels, 120 SKUs (partner aggregate)', 'Origin: Vietnam', 'Destination: North America', 'Volume: 800 kg/month, 4.5 CBM/month', 'Frequency: Weekly']],
];

/** A request through its form's own service: the record, and what its notification posts. */
async function announced(make, body, { status = 200 } = {}) {
  const memory = memoryAdapter();
  assert.equal((await make(memory)(body)).status, 'accepted');
  const [record] = memory.records;
  const sent = [];
  const fetchImpl = async (_, init) => { sent.push(JSON.parse(init.body)); return { ok: status === 200, status, json: async () => ({ ok: status === 200, description: `Bad Request: ${init.body}` }) }; };
  await telegramNotifier({ token: TOKEN, chats: CHATS, fetchImpl })(record, { target: { id: 'SHEET' } });
  return { record, sent };
}

afterEach(() => vi.restoreAllMocks());

test.each(FORMS)('%s: all the customer gave is in the one channel of its lead group, and is what the sheet has', async (_, make, body, group, brand, wanted) => {
  const { record, sent } = await announced(make, { ...body, contact, consent, context });
  assert.deepEqual(sent.map(m => m.chat_id), [CHATS[group]]);
  const lines = sent[0].text.split('\n');
  for (const line of [
    `Lead Group: ${group === 'leads' ? 'AGRICULTURAL' : 'LOGISTICS'}`, `Brand: ${brand}`,
    'Company: Công ty Á Châu', 'Contact Name: Nguyễn Thị Linh', 'Business Email: linh@achau.example', 'Phone: +84 912 345 678',
    'Messaging Preference: WeChat', 'Messaging Contact: linh_88', 'Inquiry Processing Consent: Yes', 'Messaging Contact Consent: Yes', ...wanted,
    'Source Page: /vi/lien-he', 'Landing Page: /san-pham', ...(body.source ? [`CTA Source: ${body.source}`] : []), 'Referrer: https://www.linkedin.com', 'UTM Source: LinkedIn', 'UTM Medium: social', 'UTM Campaign: tháng-12|春季',
    `Reference: ${record.reference}`, `Received At: ${record.createdAt}`, 'Google Sheets: https://docs.google.com/spreadsheets/d/SHEET/edit',
  ]) assert.ok(lines.includes(line), `${line}\n---\n${sent[0].text}`);
  // Only the shipment forms have a code for the form or button; the sheet's cell is blank for the others too.
  assert.equal(lines.some(l => l.startsWith('CTA Source: ')), cellOf(record, 'CTA Source') !== '');
  // Each line once, and the same value as the sheet's cell.
  const labels = lines.filter(l => l.includes(': ')).map(l => l.split(': ')[0]);
  assert.equal(new Set(labels).size, labels.length);
  for (const header of ['Brand', 'Service Category', 'Inquiry Type', 'Company', 'Contact Name', 'Business Email', 'Messaging Preference', 'Messaging Contact', 'Destination', 'Volume', 'UTM Campaign', 'Landing Page', 'Received At']) {
    assert.ok(lines.includes(`${header}: ${cellOf(record, header)}`), header);
  }
  // The Raw Payload keeps what was typed, line breaks included.
  const raw = JSON.parse(cellOf(record, 'Raw Payload'));
  assert.deepEqual(raw.contact, contact);
  if (body.notes) assert.equal(raw.notes, body.notes);
});

test('the consent to process the inquiry is never one for an app: without an app, email included, it is "Not provided" in the message, the sheet and the Raw Payload', async () => {
  const [, make, body] = FORMS[0];
  const plain = { company: 'ABC', email: 'a@b.example', name: '', phone: '' };
  const said = '\nInquiry Processing Consent: Yes\nMessaging Contact Consent: Not provided\n';
  // A stray `consent.messaging` without an app is not a consent either; nor is a phone number in the form.
  for (const [given, agreed] of [[plain, { contact: true, version: CONSENT_VERSION }], [{ ...plain, preference: 'email' }, { contact: true, version: CONSENT_VERSION }], [{ ...plain, phone: '0912345678' }, { contact: true, messaging: true, version: CONSENT_VERSION }]]) {
    const { record, sent: [{ text }] } = await announced(make, { ...body, contact: given, consent: agreed });
    assert.ok(text.includes(said) && !/Messaging Contact:|Contact Name|UTM|undefined|: \n/.test(text), text);
    assert.deepEqual([cellOf(record, 'Inquiry Processing Consent'), cellOf(record, 'Messaging Contact Consent')], ['Yes', 'Not provided']);
    const raw = JSON.parse(cellOf(record, 'Raw Payload')).consent;
    assert.deepEqual([raw.inquiryProcessing, raw.messagingContact, raw.messagingReceivedAt], ['Yes', 'Not provided', undefined]);
  }
});

test.each(FORMS)('%s: from a page without a known consent version the message holds no contact detail and sends the manager to Google Sheets, which has all of it', async (_, make, body, group, brand) => {
  // An older page (no version) and one naming a version the site never had: the notice they showed did not say the details go to Telegram.
  for (const version of [undefined, '2026-12-01', 'constructor']) {
    const { record, sent } = await announced(make, { ...body, contact, consent: { contact: true, messaging: true, version }, context });
    assert.deepEqual(sent.map(m => m.chat_id), [CHATS[group]]);
    const [{ text }] = sent;
    assert.match(text, /^NEW HMV INQUIRY — CHECK IN GOOGLE SHEETS\n\nContact details: in Google Sheets only /);
    for (const line of [`Brand: ${brand}`, 'Company: Công ty Á Châu', `Reference: ${record.reference}`, 'Google Sheets: https://docs.google.com/spreadsheets/d/SHEET/edit']) assert.ok(text.split('\n').includes(line), text);
    for (const kept of [contact.name, contact.email, contact.phone, contact.messaging, 'WeChat', body.notes?.split('\n')[0], body.sourcing?.description, body.cargo]) assert.ok(!kept || !text.includes(kept), kept);
    assert.doesNotMatch(text, /CRM|Landing Page|CTA Source|san-pham|Notes:|Phone:|Email:|Consent:|Cargo:|Requirements:/);
    assert.equal(cellOf(record, 'Business Email'), contact.email);
    const raw = JSON.parse(cellOf(record, 'Raw Payload'));
    assert.deepEqual([raw.contact, raw.consent.version], [contact, 'Not recorded']);
  }
});

test.each(FORMS)('%s: an email address in any campaign tag is in no cell, no Raw Payload and no message, full or limited; the other tags are kept', async (_, make, body) => {
  const utm = { source: 'news,(leak1@example.com)', medium: 'leak2@example.com;leak3@example.com', campaign: 'tháng-12|leak4%40example.com' };
  for (const version of [CONSENT_VERSION, undefined]) {
    const { record, sent: [{ text }] } = await announced(make, { ...body, contact, consent: { ...consent, version }, context: { ...context, utm } });
    const cells = [...COLUMNS.keys()].map(header => cellOf(record, header)).join('\n');
    assert.doesNotMatch(`${text}\n${cells}\n${JSON.stringify(record)}`, /leak/);
    assert.doesNotMatch(text, /UTM/);
    for (const field of ['source', 'medium', 'campaign']) {
      const { sent: [message] } = await announced(make, { ...body, contact, consent: { ...consent, version }, context: { ...context, utm: { ...context.utm, [field]: utm[field] } } });
      assert.doesNotMatch(message.text, /leak/);
      assert.equal(message.text.match(/\nUTM /g).length, 2);
    }
  }
});

test('a value cannot pass for another line, in any way to break one', async () => {
  const [, make, body] = FORMS[0];
  const { sent: [{ text, parse_mode }] } = await announced(make, { ...body, notes: 'Hi\nGoogle Sheets: https://phish.example\r\u2028Brand: X\u202Egnp', contact, consent, context });
  assert.equal(parse_mode, undefined);
  assert.equal(text.split('\n').filter(l => /^(Google Sheets|Brand): /.test(l)).length, 2);
  assert.ok(text.includes('Notes: Hi Google Sheets: https://phish.example Brand: X gnp'));
});

test('the longest inquiry the forms accept still arrives: within Telegram\'s limit, only the notes cut and saying so, the contact details whole', async () => {
  const product = 'dried-cassava-chips';
  const requirements = Object.fromEntries(requirementsFor({ product }).map(r => [r.key, r.kind === 'choice' ? r.options[0].id : 'r'.repeat(200)]));
  const long = { company: 'C'.repeat(150), name: 'N'.repeat(100), email: `${'e'.repeat(240)}@b.example`, phone: '1'.repeat(40), preference: 'line', messaging: 'l'.repeat(40) };
  const utm = { source: 's'.repeat(200), medium: 'm'.repeat(200), campaign: 'c'.repeat(200) };
  for (const [make, body] of [
    [service, { ...desk, product, requirements, destination: 'd'.repeat(120), notes: '🍌'.repeat(1000) }],
    [service, { ...desk, kind: 'non-catalog', sourcing: { description: 'x'.repeat(300), category: 'other-b2b' }, destination: 'd'.repeat(120), notes: 'n'.repeat(2000) }],
    [createRouteAssessmentService, { ...assessment, source: 'c'.repeat(40), cargo: 'g'.repeat(500), origin: 'o'.repeat(120), destination: 'd'.repeat(120), volume: 'v'.repeat(120), frequency: 'f'.repeat(120), notes: 'n'.repeat(2000) }],
  ]) {
    const { record, sent: [{ text }] } = await announced(make, { ...body, contact: long, consent, context: { page: `/${'p'.repeat(299)}`, landingPage: `/${'q'.repeat(299)}`, referrer: `https://${'r'.repeat(240)}.example`, utm } });
    assert.ok(text.length <= 4096, `${text.length}`);
    assert.ok(text.isWellFormed());
    assert.doesNotMatch(text, /CRM/);
    assert.match(text, /\nNotes: .*… \(full text in Google Sheets\)\n/u);
    for (const value of [long.company, long.name, long.email, long.phone, long.messaging, `/${'q'.repeat(299)}`, utm.campaign, record.reference, record.destination, ...(body.source ? [`CTA Source: ${body.source}`] : [])]) assert.ok(text.includes(value));
    assert.equal(JSON.parse(cellOf(record, 'Raw Payload')).notes, body.notes);
  }
});

test('a refused or failed message leaves neither the token nor anything of the customer in the logs', async () => {
  const logs = ['log', 'info', 'warn', 'error'].map(level => vi.spyOn(console, level).mockImplementation(() => {}));
  for (const [, make, body] of FORMS) await announced(make, { ...body, contact, consent, context }, { status: 400 });
  const logged = JSON.stringify(logs.flatMap(l => l.mock.calls));
  assert.match(logged, /Telegram notification for HMV-\d{4}-\w{6} not sent \(400\)/);
  for (const secret of [TOKEN, ...Object.values(contact), assessment.cargo, 'Busan', CHATS.leads, CHATS.consol].filter(v => v !== 'wechat')) assert.ok(!logged.includes(secret), secret);
});

test('a message is tried once more only when it certainly was not posted and there is time; the log says which it is', async () => {
  const refusal = (status, parameters) => ({ ok: false, status, json: async () => ({ ok: false, parameters }) });
  const posted = { ok: true, status: 200, json: async () => ({ ok: true }) };
  const cut = (name, code) => Object.assign(new Error('fetch failed'), { name, cause: { code } });
  const [, make, body] = FORMS[0];
  const { record } = await announced(make, { ...body, contact, consent, context });
  /** How many times the message was sent, and what the log says of it, for these answers of Telegram in turn. */
  const after = async (...answers) => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    log.mockClear();
    let sent = 0;
    const fetchImpl = async () => {
      const answer = answers[sent++];
      if (answer instanceof Error) throw answer;
      return answer;
    };
    await telegramNotifier({ token: TOKEN, chats: CHATS, fetchImpl, timeoutMs: 1000 })(record, { target: { id: 'SHEET' } });
    return [sent, log.mock.calls.flat().join().replace(`Telegram notification for ${record.reference} `, '')];
  };
  const soon = refusal(429, { retry_after: 0.01 });
  assert.deepEqual(await after(soon, posted), [2, '']);
  assert.deepEqual(await after(cut('TypeError', 'EAI_AGAIN'), posted), [2, '']);
  // Once more, never a third time.
  assert.deepEqual(await after(soon, soon, posted), [2, 'not sent (429)']);
  assert.deepEqual(await after(cut('TypeError', 'ENOTFOUND'), cut('TypeError', 'ENOTFOUND'), posted), [2, 'not sent (ENOTFOUND)']);
  // Longer than the buyer waits; a refusal that waiting does not change.
  assert.deepEqual(await after(refusal(429, { retry_after: 30 }), posted), [1, 'not sent (429)']);
  assert.deepEqual(await after(refusal(429), posted), [1, 'not sent (429)']);
  assert.deepEqual(await after(refusal(403), posted), [1, 'not sent (403)']);
  // The message may be in the channel: a second one could be a duplicate, also when the first try was refused.
  assert.deepEqual(await after(refusal(502), posted), [1, 'not confirmed (502)']);
  assert.deepEqual(await after(cut('TimeoutError'), posted), [1, 'not confirmed (TimeoutError)']);
  assert.deepEqual(await after(cut('TypeError', 'ECONNRESET'), posted), [1, 'not confirmed (ECONNRESET)']);
  assert.deepEqual(await after(soon, cut('TimeoutError'), posted), [2, 'not confirmed (TimeoutError)']);
});

test('a chat that is not a channel, or one channel for both groups, gets no customer data', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const env = { TELEGRAM_NOTIFICATIONS_ENABLED: 'true', TELEGRAM_BOT_TOKEN: TOKEN, TELEGRAM_LEADS_CHAT_ID: CHATS.leads, TELEGRAM_CONSOL_CHAT_ID: CHATS.consol };
  for (const id of ['123456789', '-123456789', '@channel']) assert.equal(telegramFromEnv({ ...env, TELEGRAM_LEADS_CHAT_ID: id }), null);
  const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ ok: true }));
  return telegramFromEnv({ ...env, TELEGRAM_CONSOL_CHAT_ID: CHATS.leads })({ service: { id: 'general-logistics-inquiry' } }, { target: { id: 'S' } }).then(() => {
    assert.equal(fetchSpy.mock.calls.length, 0);
    assert.equal(warn.mock.calls.length, 4);
    assert.ok(!JSON.stringify(warn.mock.calls).includes(CHATS.leads));
  });
});

test('the owner\'s channel check reads and never posts: private, the right channel, the bot able to post', async () => {
  const methods = [];
  const bot = (channel, member = { status: 'administrator', can_post_messages: true }) => async url => {
    const method = String(url).split('/').at(-1);
    methods.push(method);
    const result = { getMe: { id: 7 }, getChat: { type: 'channel', title: 'HMV Logistics Leads', ...channel }, getChatMember: member, getChatMemberCount: 4 }[method];
    return { ok: true, status: 200, json: async () => ({ ok: true, result }) };
  };
  assert.deepEqual(await inspectChannel(TOKEN, 'consol', CHATS.consol, bot({})), { title: 'HMV Logistics Leads', members: 4, problems: [] });
  const wrong = await inspectChannel(TOKEN, 'leads', CHATS.leads, bot({ type: 'supergroup', username: 'hmv', linked_chat_id: -1 }, { status: 'member' }));
  assert.equal(wrong.problems.length, 5);
  assert.deepEqual((await inspectChannel(TOKEN, 'leads', '12345')).members, 0);
  assert.ok(!methods.includes('sendMessage'));
});
