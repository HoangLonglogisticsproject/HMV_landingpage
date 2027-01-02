import { Buffer } from 'node:buffer';
import { createSign } from 'node:crypto';
import { CHANNELS } from '../../features/inquiries/messaging.js';
import { classify, destinationOf, isClassified } from './classification.js';
import { trafficOf } from './traffic.js';

// Google Sheets delivery adapter: an accepted inquiry becomes one row of the lead sheet, written server to server with
// a service account (no automation platform in between). The sheet's own header row is the column mapping: each header
// the adapter recognises is filled, every other column (Status, Owner, ...) stays blank for the sales team. A sheet
// that lacks a header an essential field needs (REQUIRED) is refused, so no field disappears for an unrecognised
// column name: the delivery fails and nothing is written.

const SHEETS = 'https://sheets.googleapis.com/v4/spreadsheets';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const SCOPE = 'https://www.googleapis.com/auth/spreadsheets';
/** An inquiry's reference, or the registration code of a parcel (`HMV-P-…`). */
const REFERENCE = /^HMV-(P-)?\d{4}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$/;
const SHEET_ID = /^[\w-]{20,100}$/;

const normalise = header => String(header).toLowerCase().replace(/[^a-z0-9]/g, '');
const requirement = key => record => record.requirements.find(r => r.key === key)?.value ?? '';

function inquiryKind(record) {
  if (!isClassified(record)) return 'Unclassified';
  if (record.service) return 'Logistics';
  return record.kind === 'non-catalog' ? 'Non-catalog' : 'Catalog';
}

/**
 * What a parcel's record says of its way and its people (`facts`). The gift forms name the destination and the requester alone, and always send from
 * Vietnam: the rest is read here, never written into their records, which a request sent again is compared with (`content`).
 */
const factsOf = ({ facts }) => (facts ? { direction: 'OUTBOUND_FROM_VN', origin: 'VN', market: facts.destination, ...facts } : {});

/**
 * The columns the adapter knows, by header (matched ignoring case, spaces and punctuation). The first block is the
 * Consol sheet's documented layout (docs/inbound/TRADE_DESK_DELIVERY.md); the rest adds what a commodity inquiry has.
 * `Raw Payload` keeps the whole record as sent, `Idempotency Key` is what retries are matched on.
 */
export const COLUMNS = new Map(Object.entries({
  'Received At': r => r.createdAt,
  'Reference': r => r.reference,
  'Language': r => r.locale,
  // Who the lead is for (classification.js). Optional: filled when the sheet has the header.
  'Lead Group': r => classify(r).leadGroup,
  'Brand': r => classify(r).brand,
  'Service Category': r => classify(r).serviceCategory,
  'Inquiry Type': r => classify(r).inquiryType,
  // The logistics sheet requires this column, so a sourcing request is told apart there without the optional ones.
  'Service': r => r.service?.name ?? (r.kind === 'non-catalog' ? classify(r).serviceCategory : ''),
  // A sourcing request names no catalogue product: the buyer's own description, marked as such.
  'Product': r => (r.kind === 'non-catalog' ? `Not in catalogue: ${r.sourcing?.description ?? ''}` : r.product?.name ?? ''),
  'Inquiry Kind': inquiryKind,
  'Sourcing Category': r => r.sourcing?.category.name ?? '',
  // Decided on the server (record-type.js): TEST rows are never leads and are left out of every KPI.
  'Record Type': r => r.recordType ?? 'PRODUCTION',
  'Origin': r => r.origin,
  'Destination': r => r.destination,
  'Volume': r => r.volume,
  'Application': r => r.application,
  'Transport': r => r.transport,
  'Requirements': r => r.requirements.map(q => `${q.label}: ${q.value}`).join('; '),
  // The logistics sheet may have no Product column: what the buyer looks for is in the one it must have.
  'Cargo': r => r.sourcing?.description ?? requirement('cargo')(r),
  'Frequency': requirement('frequency'),
  'Company': r => r.contact.company,
  'Contact Name': r => r.contact.name,
  'Business Email': r => r.contact.email,
  'WhatsApp / Phone': r => r.contact.phone,
  // The channel the buyer asked to be contacted on (features/inquiries/messaging.js). Optional headers; blank without a
  // preference. For email the contact stays blank: it is the Business Email column.
  'Messaging Preference': r => CHANNELS[r.contact.preference]?.name ?? '',
  'Messaging Contact': r => r.contact.messaging ?? '',
  // Two consents, two columns (messaging.js consentRecord): the first is never read as the second.
  'Inquiry Processing Consent': r => r.consent.inquiryProcessing ?? '',
  'Messaging Contact Consent': r => r.consent.messagingContact ?? '',
  'Source Page': r => r.source.page,
  'Landing Page': r => r.source.landingPage,
  'CTA Source': r => r.source.cta ?? '',
  'Referrer': r => r.source.referrer,
  'UTM Source': r => r.source.utm?.source ?? '',
  'UTM Medium': r => r.source.utm?.medium ?? '',
  'UTM Campaign': r => r.source.utm?.campaign ?? '',
  // Optional, for the reports of a campaign (docs/architecture/ANALYTICS.md §5): the advert, how the visit came, and of a parcel its way, the
  // codes of its two ends, the market abroad, who asks, who pays and the campaign the site was in. Blank for what a form does not know.
  'UTM Content': r => r.source.utm?.content ?? '',
  'Traffic Type': r => trafficOf(r.source),
  'Shipping Direction': r => factsOf(r).direction ?? '',
  'Origin Country Code': r => factsOf(r).origin ?? '',
  'Destination Country Code': r => factsOf(r).destination ?? '',
  // The same under the name it had until 2027-01: the sheets that have it keep it.
  'Destination Code': r => factsOf(r).destination ?? '',
  'International Market': r => factsOf(r).market ?? '',
  'Requester Role': r => factsOf(r).role ?? '',
  'Payer Role': r => factsOf(r).payer ?? '',
  'Campaign': r => factsOf(r).campaign ?? '',
  'Notes': r => r.notes,
  // When the server received the consent, not when the box was ticked (messaging.js consentRecord).
  'Consent At': r => r.consent.processingReceivedAt,
  'Idempotency Key': (r, key) => key,
  // With the classification, which the record itself does not hold: a sheet without its four columns still has it.
  'Raw Payload': r => JSON.stringify({ ...r, classification: classify(r) }),
}).map(([header, value]) => [normalise(header), { header, value }]));

/** What the column `header` holds for a record: the sheet's cell, and the notification's line (telegram.js). */
export const cellOf = (record, header) => COLUMNS.get(normalise(header)).value(record, '');

const SHARED = ['Received At', 'Reference', 'Idempotency Key', 'Destination', 'Volume', 'Company', 'Business Email', 'WhatsApp / Phone',
  'Source Page', 'Referrer', 'UTM Source', 'UTM Medium', 'UTM Campaign', 'Raw Payload'];
/**
 * The headers each sheet must have: the identifiers, what the buyer asked for, who and where from (attribution). Optional
 * columns (name, notes, requirements, ...) are filled when present. `Raw Payload` is the original inquiry and what a
 * reused idempotency key is compared with.
 */
export const REQUIRED = {
  leads: [...SHARED, 'Product'],
  consol: [...SHARED, 'Service', 'Origin', 'Cargo', 'CTA Source'],
};

/**
 * What HMV sorts, assigns and reports its leads by (the sheet is where they are managed). Not required: a lead is never refused for
 * one, but a sheet without it is named in the log and by the setup check (the values are then in the Raw Payload only).
 */
export const MANAGEMENT = ['Lead Group', 'Brand', 'Service Category', 'Inquiry Type', 'Record Type', 'Contact Name', 'Notes',
  'Messaging Preference', 'Messaging Contact', 'Inquiry Processing Consent', 'Messaging Contact Consent'];
const lacking = (header, wanted) => { const names = new Set(header.map(normalise)); return wanted.filter(h => !names.has(normalise(h))); };

const KEY = normalise('Idempotency Key');
const REF = normalise('Reference');
const RAW = normalise('Raw Payload');

/** What is missing for the sheet to take inquiries of `kind` (`leads` | `consol`): cell A1 and the required headers. */
export function missingHeaders(header, kind) {
  const names = header.map(normalise);
  // Rows are appended below the table that A1 belongs to: a header that starts further right would put the row in A1.
  return [...(names[0] ? [] : ['a header in cell A1']), ...REQUIRED[kind].filter(h => !names.includes(normalise(h)))];
}

/** Column letters of a zero-based index: 0 → A, 26 → AA. */
export const columnLetter = index => (index >= 26 ? columnLetter(Math.floor(index / 26) - 1) : '') + String.fromCodePoint(65 + (index % 26));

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

/** The calls on one tab of one sheet, all within the deadline of `signal`. Row numbers are 1-based, column indexes 0-based. */
function sheetClient(getToken, fetchImpl, signal, { id, tab }) {
  const call = async (path, what, init = {}) => {
    const headers = { authorization: `Bearer ${await getToken(signal)}`, 'content-type': 'application/json' };
    return checked(await fetchImpl(`${SHEETS}/${id}${path}`, { signal, ...init, headers }), what);
  };
  const values = (cells, what, query = '') => call(`/values/${encodeURIComponent(range(tab, cells))}${query}`, what);
  const typed = '?valueRenderOption=UNFORMATTED_VALUE';
  return {
    /** A small block of cells, its header first (trailing blanks are not returned). */
    table: async cells => (await values(cells, 'Sheets table read')).values ?? [],
    header: async () => (await values('1:1', 'Sheets header read')).values?.[0] ?? [],
    /** The rows under the header of the given columns, one array per column (trailing blanks are not returned). */
    columns: async (...at) => {
      const ranges = at.map(i => {
        const column = columnLetter(i);
        const cells = encodeURIComponent(range(tab, `${column}2:${column}`));
        return `ranges=${cells}`;
      }).join('&');
      return (await call(`/values:batchGet?majorDimension=COLUMNS&${ranges}`, 'Sheets read')).valueRanges.map(v => v.values?.[0] ?? []);
    },
    /** A row as stored (typed: a number is a number, text is text). */
    row: async n => (await values(`${n}:${n}`, 'Sheets row read', typed)).values?.[0] ?? [],
    append: (row, within) => call(`/values/${encodeURIComponent(range(tab, 'A1'))}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`, 'Sheets append', {
      method: 'POST',
      signal: AbortSignal.any([signal, within]),
      body: JSON.stringify({ majorDimension: 'ROWS', values: [row] }),
    }),
  };
}

/** The object a Raw Payload cell holds, or null when it is empty, not text or not JSON. */
const parsed = cell => {
  try {
    const value = typeof cell === 'string' ? JSON.parse(cell) : null;
    return value && typeof value === 'object' ? value : null;
  } catch {
    return null;
  }
};
const flagged = (error, possiblyDelivered, extra = {}) => Object.assign(error, { possiblyDelivered, ...extra });
/**
 * An inquiry's content: its record without what each attempt draws anew (reference, time, consent), what is derived from it, and the
 * campaign tags: how they are cleaned has changed between versions, and they never make it another inquiry.
 */
const content = ({ reference: _reference, createdAt: _createdAt, consent: _consent, classification: _classification, source, ...rest }) =>
  JSON.stringify({ ...rest, source: { ...source, utm: undefined } });

/**
 * The key in one sheet (`names`: its normalised headers): `lookup` finds the rows holding it, `existing` answers from the first of them.
 * `foreign`: the sheet does not take this kind of inquiry, so a payload that cannot be compared is another inquiry's.
 */
function keyIn({ sheet, tab, names, key, record, foreign = false }) {
  const [keyAt, refAt, rawAt] = [KEY, REF, RAW].map(name => names.indexOf(name));
  const lookup = async () => {
    const [keys] = await sheet.columns(keyAt);
    return { rows: keys.flatMap((k, i) => (k === key ? [i + 2] : [])) };
  };
  /**
   * The first row holding the key, read whole in one response: its key, reference and payload then belong together
   * even if Sales sorts the tab between two requests (the key is checked in the row that was read, and the lookup
   * repeated when it moved).
   */
  const firstRow = async found => {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const rows = attempt ? (await lookup()).rows : found.rows;
      const cells = rows.length ? await sheet.row(rows[0]) : [];
      if (cells[keyAt] === key) return { cells, count: rows.length };
    }
    throw new Error(`the row holding the key in "${tab}" keeps moving`);
  };
  /** The key is stored: from here on any failure is flagged, so no other destination may take the inquiry. */
  const existing = async found => {
    try {
      const { cells, count } = await firstRow(found);
      // A payload that cannot be read or parsed (edited, empty) cannot be compared: the key is taken as the same inquiry,
      // on the sheet that takes this kind.
      const stored = parsed(cells[rawAt]);
      if (stored ? content(stored) !== content(record) : foreign) {
        throw flagged(new Error(`the key is already stored (${count} row${count > 1 ? 's' : ''}) for another inquiry`), true, { conflict: true });
      }
      // The reference of the first row holding the key: the one the sales team has.
      if (!REFERENCE.test(cells[refAt])) throw flagged(new Error(`the first row of "${tab}" holding the key has no valid Reference: repair it`), true);
      return { reference: cells[refAt] };
    } catch (error) {
      throw error.possiblyDelivered ? error : flagged(error, true);
    }
  };
  return { lookup, existing };
}

/**
 * The receipt of an inquiry the other of the two sheets already holds, a conflict when its key is another inquiry's there, or null.
 *
 * Sourcing requests were on the agricultural sheet until 2026-12: one sent then may be retried now, so theirs must be read, and the
 * delivery fails (nothing is written yet) when it cannot be. For any other inquiry the key is there only when a caller reuses one (the
 * forms draw a new key for new content): that sheet gets a third of the time, and when it does not answer the lead is stored all the same.
 */
async function storedElsewhere({ kind, targets, token, fetchImpl, signal, timeoutMs, key, record }) {
  const target = targets[kind === 'leads' ? 'consol' : 'leads'];
  if (!target) return null;
  const moved = kind === 'consol' && !record.service;
  const sheet = sheetClient(token, fetchImpl, moved ? signal : AbortSignal.any([signal, AbortSignal.timeout(Math.floor(timeoutMs / 3))]), target);
  let held;
  let found;
  try {
    const names = (await sheet.header()).map(normalise);
    if (!names.includes(KEY)) return null;
    held = keyIn({ sheet, tab: target.tab, names, key, record, foreign: !moved });
    found = await held.lookup();
  } catch (error) {
    if (moved) throw error;
    console.error(`inquiry ${key}: "${target.tab}" not checked for the key (${error instanceof Error ? error.message : error}), the inquiry is stored without it`);
    return null;
  }
  return found.rows.length ? held.existing(found) : null;
}

/** The names of the sheet's columns, in order. Throws when one the lead needs is missing; one it can do without is said in the log. */
async function columnNames(sheet, tab, kind) {
  const header = await sheet.header();
  const missing = missingHeaders(header, kind);
  if (missing.length) throw new Error(`sheet "${tab}" lacks: ${missing.join(', ')}`);
  const unfiled = lacking(header, MANAGEMENT);
  if (unfiled.length) console.warn(`sheet "${tab}" has no column for: ${unfiled.join(', ')} (their values are in Raw Payload only)`);
  return header.map(normalise);
}

/**
 * One row per inquiry in `targets.leads` (agricultural leads) or `targets.consol` (logistics leads: shipments, sourcing
 * requests, partnerships; classification.js decides), each `{ id, tab }`. Values are written RAW: a phone number keeps its leading zero and a "+", and
 * "=..." is text, never a formula.
 *
 * Idempotency, kept in the sheet itself (no other store): an inquiry whose key is already in the Idempotency Key column
 * appends nothing and answers with the reference stored in the first row holding it, so the buyer is shown the reference
 * the sales team has. The same key with other content (compared with that row's Raw Payload) is a conflict
 * (`error.conflict`). After an append the key column is read back: the row must be there (persistence is the read-back,
 * not Google's answer). Strict uniqueness across server instances is NOT guaranteed: Sheets has no unique constraint
 * and there is no shared lock, so two deliveries of one key at the same instant can both append. That is detected (the
 * read-back sees two rows: logged by key, answered with the first row's reference, a different payload is a conflict)
 * and never "repaired" by deleting or clearing anything: row numbers change when sales sorts or inserts, and a kept
 * duplicate is reconciled by hand by key (`findDuplicates`), a wrongly cleared lead cannot be.
 *
 * One key is one inquiry across both sheets (`storedElsewhere`): used on the other one, it is a conflict there too, as far as that
 * sheet can be read in time.
 *
 * Errors carry `possiblyDelivered` when the inquiry may be in the sheet (an unanswered or unconfirmed write, a key that
 * is stored, and any failure after the key was seen): nothing else may deliver it then (failoverAdapter).
 *
 * `notify(record, { target })` runs once per lead, by the delivery that wrote its row (the row's Reference is that delivery's own); it
 * must not throw, and a failure never changes the outcome (telegram.js). A write that got no answer is looked for at once: found, it
 * is a stored lead like any other, announced and accepted. A retry of a stored key announces only what this server instance knows it
 * could not announce; for any other it says in the log that the message is to be checked by Reference, and never sends it blindly.
 */
export function sheetsAdapter({ email, privateKey, targets, notify, fetchImpl = fetch, timeoutMs = 10_000, now = Date.now }) {
  const token = tokenSource({ email, privateKey, fetchImpl, now });
  /** Rows this instance may have written and has certainly not announced: Reference → the time of the record. */
  const unannounced = new Map();
  return {
    name: 'sheets',
    kinds: ['catalog', 'non-catalog'],
    /** Whether the sheet of a lead group (`leads` | `consol`) is configured. */
    has: kind => Boolean(targets[kind]),
    async deliver(record, inquiry) {
      const kind = destinationOf(record);
      const target = targets[kind];
      if (!target) throw new Error('no sheet is configured for this kind of inquiry');
      // One deadline for both sheets.
      const signal = AbortSignal.timeout(timeoutMs);
      const deadline = performance.now() + timeoutMs;
      const sheet = sheetClient(token, fetchImpl, signal, target);
      const key = inquiry.idempotencyKey;
      const announce = async lead => {
        try {
          await notify?.(lead, { target });
        } catch {
          // The lead is stored: a notification problem never changes the outcome (the notifier logs its own failures).
        }
      };
      /** The row may be there, unannounced: said to the buyer as unconfirmed, and remembered for the retry. */
      const unconfirmed = error => {
        if (unannounced.size >= 500) unannounced.delete(unannounced.keys().next().value);
        unannounced.set(record.reference, record.createdAt);
        return flagged(error, true);
      };
      /** A key that is already stored: announced only when this instance knows it could not be. */
      const retried = async receipt => {
        const createdAt = unannounced.get(receipt.reference);
        // Taken off the list before it is sent: two retries at once announce it once.
        if (unannounced.delete(receipt.reference)) await announce({ ...record, reference: receipt.reference, createdAt });
        else console.warn(`inquiry ${key}: already stored as ${receipt.reference}, no second notification: if the channel has none, work it from "${target.tab}"`);
        return receipt;
      };
      if (!isClassified(record)) console.error(`inquiry ${key}: no lead group or brand, stored in "${target.tab}" for a check by hand`);

      const names = await columnNames(sheet, target.tab, kind);
      const { lookup, existing } = keyIn({ sheet, tab: target.tab, names, key, record });

      const before = await lookup();
      if (before.rows.length) return retried(await existing(before));
      const elsewhere = await storedElsewhere({ kind, targets, token, fetchImpl, signal, timeoutMs, key, record });
      if (elsewhere) return elsewhere;

      const row = names.map(name => COLUMNS.get(name)?.value(record, key) ?? '');
      // The write leaves time to look for its row when it gets no answer.
      const within = AbortSignal.timeout(Math.max(1, Math.floor((deadline - performance.now()) * 0.7)));
      // A lost or unanswered write (no response, a 5xx) may have been stored; a refused one (4xx) was not.
      const unanswered = await sheet.append(row, within).then(
        written => (written.updates?.updatedRows === 1 ? null : new Error('Sheets did not confirm the row')),
        error => {
          if (error.status && error.status < 500) throw flagged(error, false);
          return error;
        },
      );

      // Persistence is the read-back; and the check for a simultaneous delivery of the same key. Sheets has confirmed the
      // row: a read-back that cannot be made (a timeout, a quota error) does not turn a stored lead into an error for the
      // buyer, who would send it again (and, edited, as a second lead). It is logged for the duplicate check by key.
      const after = await lookup().catch(error => {
        if (!unanswered) console.error(`inquiry ${key}: stored in "${target.tab}", read-back not made (${error instanceof Error ? error.message : error}): check duplicates by Idempotency Key`);
        return null;
      });
      if (unanswered && !after?.rows.length) throw unconfirmed(unanswered);
      if (after && !after.rows.length) throw unconfirmed(new Error(`the row Sheets confirmed is not in "${target.tab}"`));
      let receipt;
      if (after && (unanswered || after.rows.length > 1)) {
        if (after.rows.length > 1) console.error(`inquiry ${key}: the key is in ${after.rows.length} rows of "${target.tab}": reconcile by Idempotency Key (nothing was deleted)`);
        receipt = await existing(after).catch(error => { throw unconfirmed(error); });
      }
      // After a simultaneous double submit the first row is the lead the buyer was shown: the delivery that wrote it announces it.
      if (!receipt || receipt.reference === record.reference) await announce(record);
      else console.warn(`inquiry ${key}: ${receipt.reference} is announced by the delivery that wrote it, ${record.reference} is not`);
      return receipt;
    },
  };
}

const authFor = ({ email, privateKey, fetchImpl = fetch, now = Date.now, timeoutMs = 10_000 }) => ({ getToken: tokenSource({ email, privateKey, fetchImpl, now }), fetchImpl, timeoutMs });

/** The sheet's header row against the columns the adapter fills, for the owner's setup check (scripts/check-inquiry-sheet.mjs). */
export async function inspectHeader({ target, kind, ...auth }) {
  const { getToken, fetchImpl, timeoutMs } = authFor(auth);
  const header = await sheetClient(getToken, fetchImpl, AbortSignal.timeout(timeoutMs), target).header();
  const names = new Set(header.map(normalise));
  return {
    filled: header.filter(h => COLUMNS.has(normalise(h))),
    left_blank: header.filter(h => !COLUMNS.has(normalise(h))),
    missing_required: missingHeaders(header, kind),
    missing_for_management: lacking(header, MANAGEMENT),
    not_in_sheet: [...COLUMNS.values()].map(c => c.header).filter(h => !names.has(normalise(h))),
  };
}

/** The rows holding `key`, as stored and typed, keyed by normalised header: what the real-sheet verification reads back. */
export async function readStored({ target, key, ...auth }) {
  const { getToken, fetchImpl, timeoutMs } = authFor(auth);
  const sheet = sheetClient(getToken, fetchImpl, AbortSignal.timeout(timeoutMs), target);
  const header = (await sheet.header()).map(normalise);
  const keyAt = header.indexOf(KEY);
  if (keyAt < 0) return [];
  const [keys] = await sheet.columns(keyAt);
  const rows = keys.flatMap((k, i) => (k === key ? [i + 2] : []));
  return Promise.all(rows.map(async n => ({ row: n, values: Object.fromEntries((await sheet.row(n)).map((v, i) => [header[i], v])) })));
}

/** Idempotency keys that occur in more than one row (reconciliation): `[{ key, rows }]`; keys only, no lead data. */
export async function findDuplicates({ target, ...auth }) {
  const { getToken, fetchImpl, timeoutMs } = authFor(auth);
  const sheet = sheetClient(getToken, fetchImpl, AbortSignal.timeout(timeoutMs), target);
  const keyAt = (await sheet.header()).map(normalise).indexOf(KEY);
  if (keyAt < 0) return [];
  const [keys] = await sheet.columns(keyAt);
  const rows = new Map();
  keys.forEach((k, i) => { if (k) rows.set(k, [...(rows.get(k) ?? []), i + 2]); });
  return [...rows].filter(([, r]) => r.length > 1).map(([key, r]) => ({ key, rows: r }));
}

/** Reads a block of cells of one tab each time it is called: a small table people keep by hand (laneBoard.js). */
export function tableReader({ target, cells, ...auth }) {
  const { getToken, fetchImpl, timeoutMs } = authFor(auth);
  return () => sheetClient(getToken, fetchImpl, AbortSignal.timeout(timeoutMs), target).table(cells);
}

/** The service account's credentials from the environment: the key as Vercel stores it, with `\n` for line breaks. */
export const privateKeyFrom = value => value.replaceAll(String.raw`\n`, '\n');

/** A sheet target from its id and tab variables, or undefined when either is missing or the id is not a sheet id. */
export const sheetTarget = (id, tab) => (SHEET_ID.test(id ?? '') && tab ? { id, tab } : undefined);
