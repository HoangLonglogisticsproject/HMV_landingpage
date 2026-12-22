import { createHmac, createHash, timingSafeEqual } from 'node:crypto';

// Record Type of an inquiry: PRODUCTION (a real lead) or TEST (a check that must never count as a lead). Decided on the
// server only — a request cannot set it:
// - a Vercel deployment that is not Production (Preview, a staging branch) records TEST;
// - Production records PRODUCTION, unless the request carries a test session: a cookie that only the server can sign,
//   issued by GET /api/test-session to someone who knows INQUIRY_TEST_SECRET (app/api/test-session/route.ts);
// - outside Vercel (local development, the E2E build) there is no deployment environment: PRODUCTION, so local runs see
//   the production behaviour, and their delivery is the local `log` adapter anyway.

export const TEST_COOKIE = 'hmv_test_session';
/** How long a test session lasts: one smoke-test sitting. */
export const TEST_SESSION_SECONDS = 2 * 60 * 60;
/** Shortest INQUIRY_TEST_SECRET the server accepts: a guessable secret would let anyone mark leads as tests. */
export const TEST_SECRET_MIN_LENGTH = 32;

const sign = (secret, expires) => createHmac('sha256', secret).update(`hmv-test-session.${expires}`).digest('hex');
const digest = value => createHash('sha256').update(String(value)).digest();
/** Constant-time comparison of two strings (their SHA-256, so the lengths always match). */
export const sameSecret = (a, b) => timingSafeEqual(digest(a), digest(b));

/** The secret, or '' when it is unset or too short (test sessions are then off). */
export const testSecretOf = env => ((env.INQUIRY_TEST_SECRET ?? '').length >= TEST_SECRET_MIN_LENGTH ? env.INQUIRY_TEST_SECRET : '');

/** The cookie value of a session that ends at `expires` (seconds since the epoch). */
export const testSessionValue = (secret, expires) => `${expires}.${sign(secret, expires)}`;

/** Whether a cookie value is a session this server signed and that has not expired. */
export function isTestSession(value, secret, nowSeconds) {
  if (!secret || typeof value !== 'string') return false;
  const [expires, signature] = value.split('.');
  if (!/^\d{1,12}$/.test(expires ?? '') || Number(expires) <= nowSeconds || !signature) return false;
  return sameSecret(signature, sign(secret, expires));
}

/** A cookie's value from a Cookie header, or undefined. */
export function cookieValue(header, name) {
  for (const part of (header ?? '').split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return rest.join('=');
  }
  return undefined;
}

/**
 * The Record Type of a request. `request` needs only `headers.get('cookie')`.
 * @param {{ headers: { get(name: string): string | null } }} request
 * @param {Record<string, string | undefined>} env
 * @param {number} [nowSeconds]
 * @returns {'TEST' | 'PRODUCTION'}
 */
export function recordTypeOf(request, env, nowSeconds = Math.floor(Date.now() / 1000)) {
  if (env.VERCEL_ENV && env.VERCEL_ENV !== 'production') return 'TEST';
  return isTestSession(cookieValue(request.headers.get('cookie'), TEST_COOKIE), testSecretOf(env), nowSeconds) ? 'TEST' : 'PRODUCTION';
}
