import { createHash, createHmac } from 'node:crypto';
import { privateKeyFrom, sheetTarget, sheetsAdapter } from './sheets';
import { telegramFromEnv } from './telegram';

// Delivery adapters: where an accepted inquiry goes. One interface, `deliver(record, inquiry)` (the labelled record and
// the validated inquiry it came from), resolving when the destination has accepted it and throwing otherwise. An
// adapter that issues the reference (the CMS) resolves with `{ reference }`, which the buyer is shown instead of the
// local one. The Trade Desk UI and the inquiry service do not know which adapter is used.

/**
 * HTTPS webhook (automation platform, CRM endpoint or email relay): the record as JSON, signed with HMAC-SHA256. The
 * idempotency key is the inquiry's own (stable across retries), not the record's reference, which is drawn anew for
 * each attempt: the destination must deduplicate on it.
 */
export function webhookAdapter({ url, secret, fetchImpl = fetch, timeoutMs = 8000 }) {
  return {
    name: 'webhook',
    // The retired n8n workflow routes on the product: a sourcing request (no catalogue product) is not sent to it.
    kinds: ['catalog'],
    async deliver(record, inquiry) {
      const body = JSON.stringify(record);
      const headers = { 'content-type': 'application/json', 'idempotency-key': inquiry.idempotencyKey };
      if (secret) headers['x-hmv-signature'] = `sha256=${createHmac('sha256', secret).update(body).digest('hex')}`;
      const res = await fetchImpl(url, { method: 'POST', headers, body, signal: AbortSignal.timeout(timeoutMs) });
      if (!res.ok) throw new Error(`webhook responded ${res.status}`);
    },
  };
}

const CMS_REFERENCE = /^HMV-\d{4}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$/;
/** Minimum length of the website ↔ CMS shared secret (the CMS refuses to start with a shorter one). */
export const CMS_SECRET_MIN_LENGTH = 32;

/** Hex SHA-256 of the exact body string sent. */
export const bodyHash = body => createHash('sha256').update(body).digest('hex');

/**
 * X-HMV-Signature for the CMS: hex HMAC-SHA256 of "<timestamp>.<idempotency key>.<SHA-256 of the body>"
 * (docs/inbound/TRADE_DESK_DELIVERY.md). `body` must be the very string sent: the CMS hashes the bytes it receives.
 */
export const signCmsRequest = (secret, timestamp, idempotencyKey, body) =>
  createHmac('sha256', secret).update(`${timestamp}.${idempotencyKey}.${bodyHash(body)}`).digest('hex');

const given = value => value || undefined;
/** The campaign tags the CMS contract takes (trade-inquiry.dto.ts): any other makes it refuse the whole inquiry. */
const CMS_UTM = /^[\w.+\- ]{1,100}$/;

/**
 * The CMS ingestion body (IngestTradeInquiryDto): controlled ids rather than labels; empty fields left out. The CMS refuses a
 * field it does not know, so the preferred contact channel is not sent: its contract must take it before INQUIRY_DELIVERY=cms
 * is used.
 */
export function cmsPayload(inquiry, consentAt) {
  const { context, contact } = inquiry;
  const tags = Object.entries(context.utm).filter(([, v]) => v);
  const utm = Object.fromEntries(tags.filter(([, v]) => CMS_UTM.test(v)));
  // Never in silence, and without the value: the lead matters more than its tag.
  if (Object.keys(utm).length < tags.length) console.warn(`inquiry ${inquiry.idempotencyKey}: a campaign tag the CMS contract does not take was left out`);
  return {
    locale: inquiry.locale,
    productId: inquiry.product,
    origin: given(inquiry.origin),
    destination: given(inquiry.destination),
    volume: inquiry.volume.amount ? inquiry.volume : undefined,
    application: given(inquiry.application),
    transport: given(inquiry.transport),
    requirements: inquiry.requirements,
    notes: given(inquiry.notes),
    contact: { company: contact.company, email: contact.email, name: given(contact.name), phone: given(contact.phone) },
    source: {
      landingPage: given(context.landingPage || context.page),
      referrer: given(context.referrer),
      utm: Object.keys(utm).length ? utm : undefined,
    },
    consentAt,
  };
}

/**
 * The HMV CMS (system of record): POST to its ingestion endpoint, server to server, signed with the shared secret over
 * the timestamp, the idempotency key and the body, so the headers cannot be reused with another body.
 * The idempotency key is the Trade Desk's per-submission key, so a retry of the same submission gets the inquiry the
 * CMS already has (200) instead of a second one. 201 and 200 both carry the CMS reference.
 */
export function cmsAdapter({ url, secret, fetchImpl = fetch, timeoutMs = 8000, now = Date.now }) {
  return {
    name: 'cms',
    // The CMS ingestion contract names a catalogue product (productId): sourcing requests are refused before any request
    // (service.js), until the CMS has a contract for them.
    kinds: ['catalog'],
    async deliver(record, inquiry) {
      const key = inquiry.idempotencyKey;
      const timestamp = String(Math.floor(now() / 1000));
      // Serialized once: this exact string is both signed and sent.
      const body = JSON.stringify(cmsPayload(inquiry, record.createdAt));
      const res = await fetchImpl(url, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'idempotency-key': key,
          'x-hmv-timestamp': timestamp,
          'x-hmv-signature': signCmsRequest(secret, timestamp, key, body),
        },
        body,
        signal: AbortSignal.timeout(timeoutMs),
      });
      const reply = await res.json().catch(() => ({}));
      // The status and the CMS error code only: never the request body.
      if (res.status !== 201 && res.status !== 200) throw new Error(`CMS responded ${res.status} ${reply.code ?? ''}`.trim());
      if (!CMS_REFERENCE.test(reply.reference)) throw new Error('CMS response has no reference');
      return { reference: reply.reference };
    },
  };
}

/** Keeps records in memory: tests, and local development through the `log` setting. */
export function memoryAdapter() {
  const records = [];
  return { name: 'memory', kinds: ['catalog', 'non-catalog'], records, async deliver(record) { records.push(record); } };
}

/**
 * A CMS ingestion URL the adapter may use: https, or plain http to this machine only (local testing). The host is
 * read from the parsed URL, so a look-alike such as http://localhost.evil.example is not this machine.
 */
const isCmsUrl = url => {
  if (url.startsWith('https://')) return true;
  try {
    const { protocol, hostname } = new URL(url);
    return protocol === 'http:' && (hostname === 'localhost' || hostname === '127.0.0.1');
  } catch {
    return false;
  }
};

// The browser waits 15 s for /api/inquiry (src/next/inquiry-client.js). Sheets alone may take 10 s; with the webhook as the
// second attempt each gets 6 s, so both together (12 s) end before the browser gives up.
const SHEETS_TIMEOUT_MS = 10_000;
const FAILOVER_TIMEOUT_MS = 6_000;

/** `secondary` takes the inquiry only when `primary` fails without having possibly stored it (`error.possiblyDelivered`): a delivery path kept as the safety net while another is proven. */
export function failoverAdapter(primary, secondary) {
  return {
    name: primary.name,
    kinds: primary.kinds,
    async deliver(record, inquiry) {
      try {
        return await primary.deliver(record, inquiry);
      } catch (error) {
        // An unanswered write may have been stored: a second delivery elsewhere could be a second lead. The buyer's retry
        // (same key) reaches the primary again, which finds the row.
        if (error?.possiblyDelivered) throw error;
        // A kind the second path cannot carry (a sourcing request and the webhook) has no fallback.
        if (!(secondary.kinds ?? ['catalog']).includes(inquiry.kind ?? 'catalog')) throw error;
        // The idempotency key and the cause only: never contact details.
        console.error(`inquiry ${inquiry.idempotencyKey}: ${primary.name} failed (${error instanceof Error ? error.message : error}), trying ${secondary.name}`);
        return secondary.deliver(record, inquiry);
      }
    },
  };
}

/** The Google Sheets adapter of the environment (with the Telegram notification of the new leads, when configured), or null: service account (email, PEM key) and a lead sheet are all required. */
function sheetsFromEnv(env, timeoutMs) {
  const privateKey = privateKeyFrom(env.GOOGLE_SHEETS_PRIVATE_KEY ?? '');
  const leads = sheetTarget(env.GOOGLE_SHEETS_LEADS_ID, env.GOOGLE_SHEETS_LEADS_TAB);
  if (!(env.GOOGLE_SHEETS_CLIENT_EMAIL ?? '').includes('@') || !privateKey.includes('PRIVATE KEY') || !leads) return null;
  return sheetsAdapter({
    email: env.GOOGLE_SHEETS_CLIENT_EMAIL,
    privateKey,
    timeoutMs,
    notify: telegramFromEnv(env) ?? undefined,
    targets: { leads, consol: sheetTarget(env.GOOGLE_SHEETS_CONSOL_ID, env.GOOGLE_SHEETS_CONSOL_TAB) },
  });
}

/**
 * The adapter configured by environment, or null when none is (the API then answers 503 and no inquiry is lost
 * silently). INQUIRY_DELIVERY=cms with CMS_INQUIRY_URL (https; plain http only to this machine, for local testing)
 * and a CMS_INQUIRY_SECRET of 32+ characters; INQUIRY_DELIVERY=webhook with an https INQUIRY_WEBHOOK_URL (and
 * INQUIRY_WEBHOOK_SECRET to sign); INQUIRY_DELIVERY=sheets with the GOOGLE_SHEETS_* service account and sheet variables
 * (docs/inbound/TRADE_DESK_DELIVERY.md), or sheets+webhook, which sends through the webhook only when the sheet fails;
 * INQUIRY_DELIVERY=log outside production keeps inquiries in memory and logs only
 * their reference. Server-side variables only: none of them may be NEXT_PUBLIC_*.
 * A Vercel deployment that is not Production delivers nowhere, whatever variables it was given: a branch under review writes no
 * row, sends no message and calls no webhook or CMS.
 * @param {Record<string, string | undefined>} env
 */
export function deliveryAdapterFromEnv(env) {
  if (env.VERCEL_ENV && env.VERCEL_ENV !== 'production') return null;
  if (env.INQUIRY_DELIVERY === 'cms') {
    const url = env.CMS_INQUIRY_URL ?? '';
    if (!isCmsUrl(url) || (env.CMS_INQUIRY_SECRET ?? '').length < CMS_SECRET_MIN_LENGTH) return null;
    return cmsAdapter({ url, secret: env.CMS_INQUIRY_SECRET });
  }
  if (env.INQUIRY_DELIVERY === 'webhook' && (env.INQUIRY_WEBHOOK_URL ?? '').startsWith('https://')) {
    return webhookAdapter({ url: env.INQUIRY_WEBHOOK_URL, secret: env.INQUIRY_WEBHOOK_SECRET });
  }
  if (env.INQUIRY_DELIVERY === 'sheets') return sheetsFromEnv(env, SHEETS_TIMEOUT_MS);
  if (env.INQUIRY_DELIVERY === 'sheets+webhook') {
    const sheets = sheetsFromEnv(env, FAILOVER_TIMEOUT_MS);
    return sheets && (env.INQUIRY_WEBHOOK_URL ?? '').startsWith('https://')
      ? failoverAdapter(sheets, webhookAdapter({ url: env.INQUIRY_WEBHOOK_URL, secret: env.INQUIRY_WEBHOOK_SECRET, timeoutMs: FAILOVER_TIMEOUT_MS }))
      : null;
  }
  if (env.INQUIRY_DELIVERY === 'log' && env.NODE_ENV !== 'production') {
    const memory = memoryAdapter();
    return {
      ...memory,
      name: 'log',
      async deliver(record) {
        await memory.deliver(record);
        console.info(`inquiry ${record.reference} accepted (log adapter, not delivered)`);
      },
    };
  }
  return null;
}
