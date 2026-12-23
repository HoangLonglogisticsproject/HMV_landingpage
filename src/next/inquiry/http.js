/* global process -- the server environment: the Record Type depends on the deployment (record-type.js) */
import { readBodyLimited } from './body';
import { recordTypeOf } from './record-type';

// The HTTP side of the inquiry endpoints (app/api/inquiry, app/api/route-assessment, app/api/logistics-inquiry): a
// same-origin JSON POST (no CORS headers, and a JSON body needs a CORS preflight) → the endpoint's inquiry service
// (service.js), with the Record Type the server decides (record-type.js).
// 201 { reference, test? } | 400 { error: 'invalid', fields } | 409 key reused for another request | 413 | 415 | 502
// { error: 'failed' | 'unconfirmed' } delivery failed, or may have been stored (a retry with the same key is safe) | 503 no
// delivery configured for this kind of inquiry.
const MAX_BODY_BYTES = 20_000;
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
