// Telegram notifications for new leads, after the lead is stored in the Google Sheets lead sheet (sheets.js calls `notify` once, only for
// a newly confirmed row). Two private channels: agricultural leads and logistics leads (classification.js).
//
// Not exactly-once, and not durable: one message per stored lead, tried once more only when it certainly was not posted (a second try after
// an ambiguous answer could post it twice), nothing queued. A failure never changes the outcome of the inquiry; it is logged with the
// Reference and what is known (never the token or lead data): `not sent` when it certainly was not posted, `not confirmed` when no answer
// says either way. Such a lead is in the sheet and is looked up in the channel by its Reference (docs/inbound/TRADE_DESK_DELIVERY.md,
// "A lead without a message").

import { setTimeout as pause } from 'node:timers/promises';
import { allowsContactInTelegram } from '../../features/inquiries/consentText.js';
import { classify, destinationOf, isClassified } from './classification.js';
import { cellOf } from './sheets.js';

const API = 'https://api.telegram.org';
const TOKEN = /^\d{5,}:[\w-]{30,}$/;
// A channel's id, and nothing else: a positive id is a person and a short negative one a group, and a lead belongs in neither.
const CHAT = /^-100\d{6,}$/;
/** The Bot API refuses a longer text: the whole message would be lost, not its end. */
const MESSAGE_LIMIT = 4096;
const CUT = '… (full text in Google Sheets)';

/** One line of plain text: line breaks, control and text-direction characters become spaces, so no value can pass for another line. */
const clean = (value, max = Infinity) => String(value ?? '').replace(/[\p{Cc}\p{Zl}\p{Zp}\u202A-\u202E\u2066-\u2069]+/gu, ' ').trim().slice(0, max);

/** All that the privacy notice before the consent versions (2026-12-01) said a message holds. A sourcing request's product is free text: its group only. */
const LIMITED = new Set(['Lead Group', 'Brand', 'Service Category', 'Inquiry Type', 'Service', 'Company', 'Product', 'Product Group', 'Destination', 'Volume',
  'Source Page', 'UTM Source', 'UTM Medium', 'UTM Campaign', 'Reference', 'Language', 'Google Sheets']);
const isLimited = (record, label) => LIMITED.has(label) && !(label === 'Product' && record.kind === 'non-catalog');

/** The message's blocks, as `[label, value]`. A value is the sheet's own cell (sheets.js), so the two never differ. */
function blocksOf(record, sheetId) {
  const { leadGroup } = classify(record);
  const cell = (header, label = header) => [label, cellOf(record, header)];
  return [
    [['Lead Group', leadGroup.toUpperCase()], cell('Brand'), cell('Service Category'), cell('Inquiry Type'), ...(isClassified(record) ? [] : [cell('Service')])],
    [cell('Company'), cell('Contact Name'), cell('Business Email'), cell('WhatsApp / Phone', 'Phone'), cell('Messaging Preference'), cell('Messaging Contact'), cell('Inquiry Processing Consent'), cell('Messaging Contact Consent')],
    [
      // A shipment's cargo and frequency are its requirements: named once.
      ...(record.service ? [cell('Cargo')] : [cell('Product'), cell('Sourcing Category', 'Product Group')]),
      cell('Origin'), cell('Destination'), cell('Volume'), cell('Frequency'), cell('Application'), cell('Transport'),
      ...(record.service ? [] : [cell('Requirements')]),
      cell('Notes'),
    ],
    ['Source Page', 'Landing Page', 'CTA Source', 'Referrer', 'UTM Source', 'UTM Medium', 'UTM Campaign', 'UTM Content'].map(header => cell(header)),
    [cell('Reference'), cell('Received At'), cell('Language'), ['Google Sheets', `https://docs.google.com/spreadsheets/d/${sheetId}/edit`]],
  ];
}

/**
 * The notification text: what Sales needs to reach the customer without opening the sheet (the owner's decision, 2026-12-24):
 * the classification, the customer's contact details and consent, the requirement, the notes, the source, the reference and the
 * Google Sheets link. It holds personal data: it goes to the two private channels only, is never logged, and the privacy notice
 * (data/company/privacy.js) must say so before it is deployed. A line without a value is left out. Plain text (no parse mode),
 * one line per value. An inquiry from a page whose notice did not say this (no consent version, or one without `contactInTelegram`)
 * is announced without the contact details, and asks the manager to open the sheet, which has them. Too long for one message: the notes are cut first, then the requirements, and the line says so.
 */
export function leadMessage(record, sheetId) {
  // A TEST record (record-type.js) says so first, so nobody in Sales takes it for a lead; an unclassified one asks for a person.
  const full = allowsContactInTelegram(record.consent?.version);
  const title = `${record.recordType === 'TEST' ? 'TEST — not a lead — ' : ''}NEW HMV INQUIRY${isClassified(record) ? '' : ' — CHECK BY HAND'}${full ? '' : ' — CHECK IN GOOGLE SHEETS'}`;
  const blocks = blocksOf(record, sheetId)
    .map(lines => lines.map(([label, value]) => [label, clean(value)]).filter(([label, value]) => value && (full || isLimited(record, label))))
    .filter(lines => lines.length);
  if (!full) blocks.unshift([['Contact details', 'in Google Sheets only (sent from an older page, consent version not confirmed)']]);
  const text = () => [title, ...blocks.map(lines => lines.map(line => line.join(': ')).join('\n'))].join('\n\n');
  for (const label of ['Notes', 'Requirements', 'Cargo', 'UTM Campaign']) {
    const excess = text().length - MESSAGE_LIMIT;
    const line = blocks.flat().find(([name]) => name === label);
    // toWellFormed: a cut may fall inside an emoji.
    if (excess > 0 && line) line[1] = line[1].slice(0, Math.max(0, line[1].length - excess - CUT.length)).toWellFormed() + CUT;
  }
  return text();
}

/** One Bot API call; resolves with Telegram's JSON, rejects with the HTTP status only. */
async function call(token, method, body, fetchImpl, signal = AbortSignal.timeout(8000)) {
  const res = await fetchImpl(`${API}/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });
  const reply = await res.json().catch(() => ({}));
  if (!res.ok || reply.ok !== true) throw Object.assign(new Error(`Telegram responded ${res.status}`), { status: res.status, retryAfter: reply.parameters?.retry_after });
  return reply;
}

/** Failures before Telegram had anything: its name was not found, or no connection was made. */
const UNREACHED = new Set(['ENOTFOUND', 'EAI_AGAIN', 'ECONNREFUSED', 'UND_ERR_CONNECT_TIMEOUT']);
/** A 4xx is Telegram's refusal; after a timeout, a cut connection or a 5xx the message may be in the channel. */
const isUnposted = error => (error.status >= 400 && error.status < 500) || UNREACHED.has(error.cause?.code);
/** In how many ms an unposted message may get through: too many messages for the moment (Telegram says how long), or no connection. NaN: never by itself. */
const waitAfter = error => (error.status ? error.retryAfter * 1000 : UNREACHED.has(error.cause?.code) ? 300 : Number.NaN);

/**
 * `chats`: `{ leads, consol }` chat ids (a logistics lead with no Consol chat is not announced). `notify(record, { target })`
 * never throws, and takes `timeoutMs` at most, its second try included (the request waits for it, inside the browser's 15 s).
 */
export function telegramNotifier({ token, chats, fetchImpl = fetch, timeoutMs = 3000 }) {
  return async function notify(record, { target }) {
    const chat = chats[destinationOf(record)];
    if (!chat) {
      console.error(`Telegram notification for ${clean(record.reference, 40)} not sent (no channel configured for this lead group)`);
      return;
    }
    const until = performance.now() + timeoutMs;
    const signal = AbortSignal.timeout(timeoutMs);
    const send = () => call(token, 'sendMessage', { chat_id: chat, text: leadMessage(record, target.id), link_preview_options: { is_disabled: true } }, fetchImpl, signal);
    try {
      await send().catch(async error => {
        const wait = waitAfter(error);
        if (!(performance.now() + wait < until)) throw error;
        await pause(wait);
        await send();
      });
    } catch (error) {
      // The cause only: the status, or the error's name for a timeout or a network failure. Never the URL (it holds the token).
      console.error(`Telegram notification for ${clean(record.reference, 40)} ${isUnposted(error) ? 'not sent' : 'not confirmed'} (${error.status ?? error.cause?.code ?? error.name})`);
    }
  };
}

/**
 * The notifier of the environment, or null: TELEGRAM_NOTIFICATIONS_ENABLED must be `true`, with a bot token and the leads
 * chat id (and the Consol chat id for logistics leads). Enabled but incomplete is reported once, without values.
 */
export function telegramFromEnv(env) {
  if (env.TELEGRAM_NOTIFICATIONS_ENABLED !== 'true') return null;
  const [leads, consol] = [env.TELEGRAM_LEADS_CHAT_ID, env.TELEGRAM_CONSOL_CHAT_ID].map(id => (CHAT.test(id ?? '') ? id : undefined));
  if (!TOKEN.test(env.TELEGRAM_BOT_TOKEN ?? '') || !leads) {
    console.warn('Telegram notifications are enabled but TELEGRAM_BOT_TOKEN or TELEGRAM_LEADS_CHAT_ID is missing or malformed: none will be sent');
    return null;
  }
  // One id for both would put the logistics customers in the agricultural channel.
  const separate = consol === leads ? undefined : consol;
  if (!separate) console.warn('TELEGRAM_CONSOL_CHAT_ID is missing, malformed or the same as TELEGRAM_LEADS_CHAT_ID: logistics leads will not be announced');
  return telegramNotifier({ token: env.TELEGRAM_BOT_TOKEN, chats: { leads, consol: separate } });
}

/** The owner's setup tools (scripts/check-inquiry-sheet.mjs): a labelled test message, and the channels the bot has seen. */
export const sendTestMessage = (token, chat, text, fetchImpl = fetch) => call(token, 'sendMessage', { chat_id: chat, text }, fetchImpl);

export async function seenChannels(token, fetchImpl = fetch) {
  const { result } = await call(token, 'getUpdates', { allowed_updates: ['channel_post', 'my_chat_member'] }, fetchImpl);
  const chats = new Map();
  for (const update of result) {
    const chat = update.channel_post?.chat ?? update.my_chat_member?.chat;
    if (chat) chats.set(chat.id, clean(chat.title ?? chat.username ?? chat.type, 120));
  }
  return [...chats].map(([id, title]) => ({ id, title }));
}

/** The channels' names, as the owner created them. */
const TITLES = { leads: 'HMV Agricultural Leads', consol: 'HMV Logistics Leads' };

/**
 * What is wrong with a configured channel, read from Telegram without sending anything: `{ title, members, problems }`. Leads hold
 * customers' contact details, so a channel must be private, be the one its variable names, and let the bot post.
 * @param {'leads' | 'consol'} kind
 */
export async function inspectChannel(token, kind, chat, fetchImpl = fetch) {
  if (!CHAT.test(chat ?? '')) return { title: '', members: 0, problems: ['the id is missing or not a channel id (-100...)'] };
  const ask = async (method, body = {}) => (await call(token, method, body, fetchImpl)).result;
  const { id } = await ask('getMe');
  const channel = await ask('getChat', { chat_id: chat });
  const bot = await ask('getChatMember', { chat_id: chat, user_id: id });
  const problems = [
    channel.type !== 'channel' && 'it is not a channel',
    channel.username && 'it is PUBLIC: anyone can read it',
    channel.title !== TITLES[kind] && `its title is not "${TITLES[kind]}"`,
    channel.linked_chat_id && 'it has a discussion group, which receives every message too',
    !(bot.status === 'administrator' && bot.can_post_messages) && 'the bot is not an administrator who can post',
  ].filter(Boolean);
  return { title: clean(channel.title, 120), members: await ask('getChatMemberCount', { chat_id: chat }), problems };
}
