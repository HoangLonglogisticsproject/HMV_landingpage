/* global process -- the server environment: the Record Type depends on the deployment (record-type.js) */
import { readBodyLimited } from './body';
import { recordTypeOf } from './record-type';

// The HTTP side of the inquiry endpoints (app/api/*): a same-origin JSON POST (no CORS headers, and a JSON body needs a CORS
// preflight) → the endpoint's inquiry service (service.js), with the Record Type the server decides (record-type.js).
// 201 { reference, test? } | 400 { error: 'invalid', fields } | 409 key reused for another request | 413 | 415 | 429 too many
// requests from one address | 502 { error: 'failed' | 'unconfirmed' } delivery failed, or may have been stored (a retry with the same key is safe) | 503 no
// delivery configured for this kind of inquiry.
const MAX_BODY_BYTES = 20_000;

// ponytail: per server instance, so it slows a flood and does not end one; the rule at Vercel's edge is the limit (docs/inbound/
// TRADE_DESK_DELIVERY.md, "Rate limiting"). The same figures as that rule: nobody who fills in a form by hand meets either.
const WINDOW_MS = 60_000;
const MAX_REQUESTS = 10;
/** @type {Map<string, number[]>} */
const recent = new Map();
/** Whether this address has sent too many requests to this instance. On Vercel only, which sets the header itself: elsewhere there is no address to trust. */
function isFlood(request, env, now = Date.now()) {
  const address = env.VERCEL_ENV && request.headers.get('x-real-ip');
  if (!address) return false;
  for (const [key, times] of recent) if (now - times.at(-1) >= WINDOW_MS) recent.delete(key);
  const times = (recent.get(address) ?? []).filter(time => now - time < WINDOW_MS);
  if (times.length >= MAX_REQUESTS) return true;
  recent.set(address, [...times, now]);
  return false;
}

const STATUS = { invalid: 400, conflict: 409, unavailable: 503, failed: 502 };

/**
 * @param {Request} request
 * @param {(body: unknown, context: { recordType: 'TEST' | 'PRODUCTION' }) => Promise<{ status: string, reference?: string,
 *   errors?: string[], unconfirmed?: boolean }>} submit
 * @param {Record<string, string | undefined>} [env]
 */
export async function inquiryResponse(request, submit, env = process.env) {
  if (!request.headers.get('content-type')?.startsWith('application/json')) {
    return Response.json({ error: 'unsupported_media_type' }, { status: 415 });
  }
  if (isFlood(request, env)) return Response.json({ error: 'too_many_requests' }, { status: 429, headers: { 'retry-after': '60' } });
  const text = await readBodyLimited(request, MAX_BODY_BYTES);
  if (text === null) return Response.json({ error: 'too_large' }, { status: 413 });
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    return Response.json({ error: 'invalid', fields: ['body'] }, { status: 400 });
  }
  const recordType = recordTypeOf(request, env);
  const result = await submit(body, { recordType });
  if (result.status === 'accepted') {
    // `test` tells the page not to count the submission as a lead (analytics); only a test session or a non-Production
    // deployment produces it.
    return Response.json({ reference: result.reference, ...(recordType === 'TEST' && { test: true }) }, { status: 201 });
  }
  const fields = result.status === 'invalid' ? result.errors : undefined;
  const error = result.status === 'failed' && result.unconfirmed ? 'unconfirmed' : result.status;
  return Response.json({ error, fields }, { status: STATUS[result.status] });
}
