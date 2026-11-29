import { Buffer } from 'node:buffer';
import { createSign } from 'node:crypto';

// Google Sheets delivery adapter: an accepted inquiry becomes one row of the lead sheet, written server to server with
// a service account (no automation platform in between). The sheet's own header row is the column mapping: each header
// the adapter recognises is filled, every other column (Status, Owner, ...) stays blank for the sales team. A sheet
// without the headers the adapter needs for deduplication is refused (the delivery fails), never guessed at.

const SHEETS = 'https://sheets.googleapis.com/v4/spreadsheets';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const SCOPE = 'https://www.googleapis.com/auth/spreadsheets';
const REFERENCE = /^HMV-\d{4}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$/;
const SHEET_ID = /^[\w-]{20,100}$/;

const normalise = header => String(header).toLowerCase().replace(/[^a-z0-9]/g, '');
const requirement = key => record => record.requirements.find(r => r.key === key)?.value ?? '';

/**
 * The columns the adapter knows, by header (matched ignoring case, spaces and punctuation). The first block is the
 * Consol sheet's documented layout (docs/inbound/TRADE_DESK_DELIVERY.md); the rest adds what a commodity inquiry has.
 * `Raw Payload` keeps the whole record as sent, `Idempotency Key` is what retries are matched on.
 */
export const COLUMNS = new Map(Object.entries({
  'Received At': r => r.createdAt,
  'Reference': r => r.reference,
  'Language': r => r.locale,
  'Service': r => r.service?.name ?? '',
  'Product': r => r.product.name,
  'Origin': r => r.origin,
  'Destination': r => r.destination,
  'Volume': r => r.volume,
  'Application': r => r.application,
  'Transport': r => r.transport,
  'Requirements': r => r.requirements.map(q => `${q.label}: ${q.value}`).join('; '),
  'Cargo': requirement('cargo'),
  'Frequency': requirement('frequency'),
  'Company': r => r.contact.company,
  'Contact Name': r => r.contact.name,
  'Business Email': r => r.contact.email,
  'WhatsApp / Phone': r => r.contact.phone,
  'Source Page': r => r.source.page,
  'Landing Page': r => r.source.landingPage,
  'CTA Source': r => r.source.cta ?? '',
  'Referrer': r => r.source.referrer,
  'UTM Source': r => r.source.utm?.source ?? '',
  'UTM Medium': r => r.source.utm?.medium ?? '',
  'UTM Campaign': r => r.source.utm?.campaign ?? '',
  'Notes': r => r.notes,
  'Consent At': r => r.consent.contactAcceptedAt,
  'Idempotency Key': (r, key) => key,
  'Raw Payload': r => JSON.stringify(r),
}).map(([header, value]) => [normalise(header), { header, value }]));

const KEY = normalise('Idempotency Key');
const REF = normalise('Reference');

/** Column letters of a zero-based index: 0 → A, 26 → AA. */
export const columnLetter = index => (index >= 26 ? columnLetter(Math.floor(index / 26) - 1) : '') + String.fromCharCode(65 + (index % 26));

/** A1 reference to a range of a tab; a quote in the tab name is doubled. */
const range = (tab, cells) => `'${tab.replaceAll("'", "''")}'!${cells}`;

/** Status and Google's error code only, never the response body. */
async function checked(res, what) {
  if (res.ok) return res.json();
  const reply = await res.json().catch(() => ({}));
  throw Object.assign(new Error(`${what} responded ${res.status} ${reply.error?.status ?? reply.error ?? ''}`.trim()), { status: res.status });
}

/** An OAuth access token for the service account (signed JWT, RS256), reused until a minute before it expires. */
function tokenSource({ email, privateKey, fetchImpl, now }) {
  let cached = { token: '', expires: 0 };
  return async signal => {
    if (cached.expires > now()) return cached.token;
    const issued = Math.floor(now() / 1000);
    const part = value => Buffer.from(JSON.stringify(value)).toString('base64url');
    const unsigned = `${part({ alg: 'RS256', typ: 'JWT' })}.${part({ iss: email, scope: SCOPE, aud: TOKEN_URL, iat: issued, exp: issued + 3600 })}`;
    const assertion = `${unsigned}.${createSign('RSA-SHA256').update(unsigned).sign(privateKey, 'base64url')}`;
    const body = new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion });
    const reply = await checked(await fetchImpl(TOKEN_URL, { method: 'POST', body, signal }), 'Google token endpoint');
    cached = { token: reply.access_token, expires: now() + (reply.expires_in - 60) * 1000 };
    return cached.token;
  };
}

/**
 * One row per inquiry in `targets.leads` (commodity inquiries) or `targets.consol` (route assessments, told apart by
 * `record.service`), each `{ id, tab }`. A retry of an inquiry whose idempotency key is already in the sheet appends
 * nothing and answers with the reference stored in that row, so the buyer is shown the reference the sales team has.
 * Values are written RAW: a phone number keeps its leading zero and a "+", and "=..." is text, never a formula.
 * ponytail: check-then-append, so two instances handling the same key within milliseconds could both append (the
 * Idempotency Key column makes such a pair visible); a lock or Apps Script dedup if that ever shows up.
 */
export function sheetsAdapter({ email, privateKey, targets, fetchImpl = fetch, timeoutMs = 10_000, now = Date.now }) {
  const token = tokenSource({ email, privateKey, fetchImpl, now });
  return {
    name: 'sheets',
    async deliver(record, inquiry) {
      const target = record.service ? targets.consol : targets.leads;
      if (!target) throw new Error('no sheet is configured for this kind of inquiry');
      const signal = AbortSignal.timeout(timeoutMs);
      const auth = { authorization: `Bearer ${await token(signal)}` };
      const call = async (path, what, init = {}) => checked(await fetchImpl(`${SHEETS}/${target.id}${path}`, { ...init, headers: { ...auth, 'content-type': 'application/json' }, signal }), what);

      const [header = []] = (await call(`/values/${encodeURIComponent(range(target.tab, '1:1'))}`, 'Sheets header read')).values ?? [];
      const names = header.map(normalise);
      const [keyAt, refAt] = [KEY, REF].map(name => names.indexOf(name));
      if (keyAt < 0 || refAt < 0) throw new Error(`sheet "${target.tab}" needs the headers "Reference" and "Idempotency Key"`);
      // Rows are appended below the table that A1 belongs to: a header that starts further right would put the row in A1.
      if (!names[0]) throw new Error(`sheet "${target.tab}" needs a header in cell A1`);

      const columns = [keyAt, refAt].map(at => `ranges=${encodeURIComponent(range(target.tab, `${columnLetter(at)}2:${columnLetter(at)}`))}`);
      const found = await call(`/values:batchGet?majorDimension=COLUMNS&${columns.join('&')}`, 'Sheets duplicate check');
      const [keys = [], references = []] = found.valueRanges.map(v => v.values?.[0] ?? []);
      const seen = keys.indexOf(inquiry.idempotencyKey);
      if (seen >= 0) {
        // The lead is stored; the buyer must be shown the reference the sales team has, so a row without one needs repair.
        if (!REFERENCE.test(references[seen])) throw new Error(`the stored row ${seen + 2} of "${target.tab}" has no valid Reference: repair it`);
        return { reference: references[seen] };
      }

      const row = names.map(name => COLUMNS.get(name)?.value(record, inquiry.idempotencyKey) ?? '');
      const query = 'valueInputOption=RAW&insertDataOption=INSERT_ROWS';
      const written = await call(`/values/${encodeURIComponent(range(target.tab, 'A1'))}:append?${query}`, 'Sheets append', {
        method: 'POST',
        body: JSON.stringify({ majorDimension: 'ROWS', values: [row] }),
        // A lost or unanswered write (no response, a 5xx) may have been stored: nothing else may deliver this inquiry.
      }).catch(error => { throw Object.assign(error, { possiblyDelivered: !error.status || error.status >= 500 }); });
      if (written.updates?.updatedRows !== 1) throw Object.assign(new Error('Sheets did not confirm the row'), { possiblyDelivered: true });
    },
  };
}

/** The sheet's header row against the columns the adapter fills: for the owner's setup check (scripts/check-inquiry-sheet.mjs). */
export async function inspectHeader({ email, privateKey, id, tab, fetchImpl = fetch, now = Date.now }) {
  const signal = AbortSignal.timeout(10_000);
  const auth = { authorization: `Bearer ${await tokenSource({ email, privateKey, fetchImpl, now })(signal)}` };
  const reply = await checked(await fetchImpl(`${SHEETS}/${id}/values/${encodeURIComponent(range(tab, '1:1'))}`, { headers: auth, signal }), 'Sheets header read');
  const header = reply.values?.[0] ?? [];
  const names = header.map(normalise);
  return {
    filled: header.filter(h => COLUMNS.has(normalise(h))),
    left_blank: header.filter(h => !COLUMNS.has(normalise(h))),
    missing_required: [...(names[0] ? [] : ['a header in cell A1']), ...['Reference', 'Idempotency Key'].filter(h => !names.includes(normalise(h)))],
    not_in_sheet: [...COLUMNS.values()].map(c => c.header).filter(h => !names.includes(normalise(h))),
  };
}

/** The service account's credentials from the environment: the key as Vercel stores it, with `\n` for line breaks. */
export const privateKeyFrom = value => value.replaceAll('\\n', '\n');

/** A sheet target from its id and tab variables, or undefined when either is missing or the id is not a sheet id. */
export const sheetTarget = (id, tab) => (SHEET_ID.test(id ?? '') && tab ? { id, tab } : undefined);
