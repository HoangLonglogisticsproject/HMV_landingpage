import { generateKeyPairSync } from 'node:crypto';
import { sheetsAdapter } from '@/next/inquiry/sheets.js';
import { telegramNotifier } from '@/next/inquiry/telegram.js';

// Google Sheets and Telegram in memory, for the real delivery adapter and the real notifier: the intakes are run through
// them, and nothing leaves the process. `failure`: 'append' (Google refuses the row), 'lost' (the row is stored and nothing
// answers from then on), 'telegram' (the row is stored and the notification fails).
const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048, publicKeyEncoding: { type: 'spki', format: 'pem' }, privateKeyEncoding: { type: 'pkcs8', format: 'pem' } });
const COMMON = ['Received At', 'Reference', 'Lead Group', 'Brand', 'Service Category', 'Inquiry Type', 'Service', 'Product', 'Origin', 'Destination', 'Volume', 'Application', 'Requirements', 'Cargo', 'Company', 'Contact Name',
  'Business Email', 'WhatsApp / Phone', 'Messaging Preference', 'Messaging Contact', 'Inquiry Processing Consent', 'Messaging Contact Consent', 'Source Page', 'CTA Source', 'Referrer', 'UTM Source', 'UTM Medium', 'UTM Campaign', 'Notes', 'Record Type',
  'Idempotency Key', 'Raw Payload', 'Status'];
export const TARGETS = { leads: { id: 'a'.repeat(44), tab: 'Leads' }, consol: { id: 'b'.repeat(44), tab: 'Leads' } };
export const CHATS = { leads: '-1000000000001', consol: '-1000000000002' };

const column = letters => [...letters].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;
const reply = (status, body) => ({ ok: status < 400, status, json: async () => body });

/** `extra`: optional columns that somebody added at the end of the sheets. */
export function standIns(extra = []) {
  const HEAD = [...COMMON, ...extra];
  const books = { [TARGETS.leads.id]: [HEAD], [TARGETS.consol.id]: [HEAD] };
  const messages = [];
  const state = { failure: '' };
  let cut = false;
  const google = async (url, init = {}) => {
    cut &&= state.failure === 'lost';
    if (cut) throw new DOMException('timed out', 'TimeoutError');
    const u = new URL(url);
    if (u.host === 'oauth2.googleapis.com') return reply(200, { access_token: 'stand-in', expires_in: 3600 });
    const [, id, kind] = /spreadsheets\/([^/]+)\/(.*)$/.exec(decodeURIComponent(u.pathname));
    const rows = books[id];
    if (kind.endsWith(':append')) {
      if (state.failure === 'append') return reply(403, { error: { status: 'PERMISSION_DENIED' } });
      rows.push(...JSON.parse(init.body).values);
      cut = state.failure === 'lost';
      if (cut) throw new DOMException('timed out', 'TimeoutError');
      return reply(200, { updates: { updatedRows: 1, updatedRange: `'Leads'!A${rows.length}:ZZ${rows.length}` } });
    }
    if (kind === 'values:batchGet') {
      return reply(200, { valueRanges: u.searchParams.getAll('ranges').map(range => ({ values: [rows.slice(1).map(row => row[column(/!([A-Z]+)2:/.exec(range)[1])] ?? '')] })) });
    }
    const target = kind.slice(kind.indexOf('!') + 1);
    const whole = /^(\d+):\d+$/.exec(target);
    if (whole) return reply(200, rows[whole[1] - 1] ? { values: [rows[whole[1] - 1]] } : {});
    const [, letters, n] = /^([A-Z]+)(\d+)$/.exec(target);
    return reply(200, { values: [[rows[n - 1]?.[column(letters)] ?? '']] });
  };
  const telegram = async (_url, init) => {
    if (state.failure === 'telegram') return reply(500, { ok: false });
    messages.push(JSON.parse(init.body));
    return reply(200, { ok: true, result: {} });
  };
  const adapter = sheetsAdapter({ email: 'stand-in@example.iam.gserviceaccount.com', privateKey, targets: TARGETS, fetchImpl: google, notify: telegramNotifier({ token: `12345:${'x'.repeat(35)}`, chats: CHATS, fetchImpl: telegram }) });
  /** The stored rows of a sheet, by header. */
  const rowsOf = name => books[TARGETS[name].id].slice(1).map(row => Object.fromEntries(HEAD.map((header, i) => [header, row[i]])));
  return { adapter, messages, rowsOf, state };
}
