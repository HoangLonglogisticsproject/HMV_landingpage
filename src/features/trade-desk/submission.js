// What every sender of an inquiry shares (the Trade Desk, the Quick RFQ, the shipment forms): the server's answer, the
// idempotency key and the rule that gives a key to exactly one inquiry content. No I/O.
import { inquiryFingerprint } from './fingerprint';

const REASON = { 400: 'invalid', 409: 'conflict', 503: 'unavailable' };

/**
 * The server answered, and did not accept the inquiry. `reason`: invalid (`fields` names what to correct), conflict (the key was
 * used for other content), unavailable, unconfirmed (it may be stored: only a retry with the same key is safe) or failed.
 */
export class InquiryRefused extends Error {
  constructor({ status, body }) {
    const reason = body?.error === 'unconfirmed' ? 'unconfirmed' : (REASON[status] ?? 'failed');
    super(`Inquiry refused: ${status} ${reason}`);
    this.name = 'InquiryRefused';
    this.status = status;
    this.reason = reason;
    // The endpoint's own word, as sent: none when a proxy or the platform answered in its place (an empty, HTML or malformed body).
    this.code = body?.error;
    this.fields = body?.fields ?? [];
  }
}

/**
 * The accepted inquiry: a 201 with the reference the CMS issued; throws InquiryRefused for any other answer. `test`: the server
 * recorded a TEST submission (a test session or a Preview deployment), which is not a lead.
 */
export function readAnswer({ status, body }) {
  if (status !== 201 || typeof body?.reference !== 'string') throw new InquiryRefused({ status, body });
  return { reference: body.reference, test: body.test === true };
}

// randomUUID needs a secure context; getRandomValues does not (plain-http previews).
export const newKey = () => crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');

/**
 * The inquiry as it would be sent now, with its idempotency key, and its content fingerprint. `last` is the previous
 * submission ({ fingerprint, key }, or null): an exact retry keeps its key, any changed content takes a new one, so a
 * key always stands for one exact inquiry.
 * @param {Record<string, any>} draft the inquiry without its key
 * @param {{ fingerprint: string, key: string } | null} last
 */
export function withKey(draft, last) {
  const fingerprint = inquiryFingerprint(draft);
  const key = last?.fingerprint === fingerprint ? last.key : newKey();
  return { inquiry: { ...draft, idempotencyKey: key }, fingerprint };
}
