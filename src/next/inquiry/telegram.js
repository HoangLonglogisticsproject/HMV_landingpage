// Telegram notifications for new leads, after the lead is stored in the CRM sheet (sheets.js calls `notify` once, only for
// a newly confirmed row). Two private channels: agricultural leads and logistics (Consol) leads.
//
// Not exactly-once, and not durable: one attempt per stored lead, no retry (a retry after an ambiguous answer could send
// the message twice), nothing queued. A failure is logged (status only, never the token or lead data) and never changes
// the outcome of the inquiry. A missed notification is a lead that is in the CRM sheet and was not announced; a duplicate
// is possible after a simultaneous double submit (sheets.js keeps both rows). See docs/inbound/TRADE_DESK_DELIVERY.md.

const API = 'https://api.telegram.org';
const TOKEN = /^\d{5,}:[\w-]{30,}$/;
const CHAT = /^-?\d{5,}$/;

/** One line of plain text from lead data: control characters (line breaks included) become spaces, the length is bounded. */
const clean = (value, max = 120) => String(value ?? '').replace(/\p{Cc}+/gu, ' ').trim().slice(0, max);

/** The origin of a referrer URL (never its path or query), or ''. */
const origin = referrer => {
  try {
    return new URL(referrer).origin;
  } catch {
    return '';
  }
};

/**
 * The notification text: the stored reference, product or service, company, destination, volume, locale, the source
 * attribution that exists and the link to the restricted CRM spreadsheet. No email address, phone number, name or notes:
 * those stay in the CRM. Sent as plain text (no parse mode), so nothing in it is interpreted as markup.
 */
export function leadMessage(record, sheetId) {
  const consol = Boolean(record.service);
  // A sourcing request outside the catalogue: its product group only. The buyer's description is free text (like the
  // notes) and stays in the CRM.
  const sourcing = !consol && record.kind === 'non-catalog';
  const kind = consol ? 'logistics lead' : sourcing ? 'sourcing request (not in catalogue)' : 'agricultural lead';
  const subject = consol ? `Service: ${clean(record.service.name)}` : sourcing ? `Category: ${clean(record.sourcing.category.name)}` : `Product: ${clean(record.product.name)}`;
  const { page, cta, utm = {}, referrer } = record.source;
  const attribution = [
    ['Page', page],
    ['CTA', cta],
    ['UTM source', utm.source],
    ['UTM medium', utm.medium],
    ['UTM campaign', utm.campaign],
    ['Referrer', origin(referrer)],
  ].filter(([, value]) => clean(value));
  return [
    // A TEST record (record-type.js) says so first, so nobody in Sales takes it for a lead.
    `${record.recordType === 'TEST' ? 'TEST — not a lead — ' : ''}New ${kind} ${clean(record.reference, 40)}`,
    subject,
    `Company: ${clean(record.contact.company)}`,
    `Destination: ${clean(record.destination)}`,
    `Volume: ${clean(record.volume)}`,
    `Locale: ${clean(record.locale, 10)}`,
    ...attribution.map(([label, value]) => `${label}: ${clean(value)}`),
    `CRM: https://docs.google.com/spreadsheets/d/${sheetId}/edit`,
  ].join('\n');
}

/** One Bot API call; resolves with Telegram's JSON, rejects with the HTTP status only. */
async function call(token, method, body, fetchImpl, timeoutMs) {
  const res = await fetchImpl(`${API}/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });
  const reply = await res.json().catch(() => ({}));
  if (!res.ok || reply.ok !== true) throw Object.assign(new Error(`Telegram responded ${res.status}`), { status: res.status });
  return reply;
}

/**
 * `chats`: `{ leads, consol }` chat ids (a route assessment with no Consol chat is not announced). `notify(record, { target })`
 * never throws: one attempt, `timeoutMs` at most (the request waits for it, inside the browser's 15 s), no retry.
 */
export function telegramNotifier({ token, chats, fetchImpl = fetch, timeoutMs = 3000 }) {
  return async function notify(record, { target }) {
    const chat = record.service ? chats.consol : chats.leads;
    if (!chat) return;
    try {
      await call(token, 'sendMessage', { chat_id: chat, text: leadMessage(record, target.id), link_preview_options: { is_disabled: true } }, fetchImpl, timeoutMs);
    } catch (error) {
      // The cause only: the status, or the error's name for a timeout or a network failure. Never the URL (it holds the token).
      console.error(`Telegram notification for ${clean(record.reference, 40)} not sent (${error.status ?? error.name})`);
    }
  };
}

/**
 * The notifier of the environment, or null: TELEGRAM_NOTIFICATIONS_ENABLED must be `true`, with a bot token and the leads
 * chat id (and the Consol chat id for route assessments). Enabled but incomplete is reported once, without values.
 */
export function telegramFromEnv(env) {
  if (env.TELEGRAM_NOTIFICATIONS_ENABLED !== 'true') return null;
  const [leads, consol] = [env.TELEGRAM_LEADS_CHAT_ID, env.TELEGRAM_CONSOL_CHAT_ID].map(id => (CHAT.test(id ?? '') ? id : undefined));
  if (!TOKEN.test(env.TELEGRAM_BOT_TOKEN ?? '') || !leads) {
    console.warn('Telegram notifications are enabled but TELEGRAM_BOT_TOKEN or TELEGRAM_LEADS_CHAT_ID is missing or malformed: none will be sent');
    return null;
  }
  if (!consol) console.warn('TELEGRAM_CONSOL_CHAT_ID is missing or malformed: route assessments will not be announced');
  return telegramNotifier({ token: env.TELEGRAM_BOT_TOKEN, chats: { leads, consol } });
}

/** The owner's setup tools (scripts/check-inquiry-sheet.mjs): a labelled test message, and the channels the bot has seen. */
export const sendTestMessage = (token, chat, text, fetchImpl = fetch) => call(token, 'sendMessage', { chat_id: chat, text }, fetchImpl, 8000);

export async function seenChannels(token, fetchImpl = fetch) {
  const { result } = await call(token, 'getUpdates', { allowed_updates: ['channel_post', 'my_chat_member'] }, fetchImpl, 8000);
  const chats = new Map();
  for (const update of result) {
    const chat = update.channel_post?.chat ?? update.my_chat_member?.chat;
    if (chat) chats.set(chat.id, clean(chat.title ?? chat.username ?? chat.type));
  }
  return [...chats].map(([id, title]) => ({ id, title }));
}
