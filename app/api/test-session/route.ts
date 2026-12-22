import { TEST_COOKIE, TEST_SESSION_SECONDS, sameSecret, testSecretOf, testSessionValue } from '@/next/inquiry/record-type';

// Production smoke tests (docs/inbound/TRADE_DESK_DELIVERY.md, "Production smoke test"): opening this URL in a browser asks
// for a password (HTTP Basic, any user name, the password is INQUIRY_TEST_SECRET). The right one sets a signed, HttpOnly
// cookie for two hours: inquiries sent from that browser are recorded as TEST (Record Type column, a "TEST — not a lead"
// notification, no lead analytics). `?end` ends the session. Without INQUIRY_TEST_SECRET (32+ characters) this URL does
// not exist (404). Rate-limit it with the inquiry endpoints (Vercel Firewall).
export const dynamic = 'force-dynamic';

const page = (status: number, text: string, headers: Record<string, string> = {}) =>
  new Response(text, { status, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', ...headers } });

const cookie = (value: string, maxAge: number) =>
  `${TEST_COOKIE}=${value}; Path=/api; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Strict`;

/** The password of a Basic Authorization header, or ''. */
function basicPassword(header: string | null) {
  if (!header?.startsWith('Basic ')) return '';
  const decoded = Buffer.from(header.slice(6), 'base64').toString('utf8');
  const colon = decoded.indexOf(':');
  return colon < 0 ? '' : decoded.slice(colon + 1);
}

export function GET(request: Request) {
  const secret = testSecretOf(process.env);
  if (!secret) return page(404, 'Not found');
  if (new URL(request.url).searchParams.has('end')) {
    return page(200, 'Test session ended: inquiries from this browser are recorded as PRODUCTION again.', { 'set-cookie': cookie('', 0) });
  }
  if (!sameSecret(basicPassword(request.headers.get('authorization')), secret)) {
    return page(401, 'A test session needs the test password.', { 'www-authenticate': 'Basic realm="HMV test session", charset="UTF-8"' });
  }
  const expires = Math.floor(Date.now() / 1000) + TEST_SESSION_SECONDS;
  return page(200, 'Test session active for two hours: inquiries sent from this browser are recorded as TEST. Open this address with ?end to stop.', {
    'set-cookie': cookie(testSessionValue(secret, expires), TEST_SESSION_SECONDS),
  });
}
