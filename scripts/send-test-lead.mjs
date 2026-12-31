/* global process */
// One request of an intake, recorded as TEST, so that HMV sees it in the right sheet and channel before any customer is let in
// (docs/inbound/TRADE_DESK_DELIVERY.md, "Intakes behind a switch"):
//   node scripts/send-test-lead.mjs <gift | gift-advice | gift-request | gift-route | parcel-status | import-buyer | import-supplier> <site, e.g. https://www.hmv-global.com> [--key <key>] [--send]
// Without --send it prints the request and stops. The secret is read from INQUIRY_TEST_SECRET, never from the command line. Nothing is sent
// without a test session: the request could be recorded as a customer's.
import { randomUUID } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { CONSENT_VERSION } from '../src/features/inquiries/consentText.js';

const COMPANY = { company: 'HMV TEST - release check', name: 'HMV TEST', email: 'test@example.com' };
const IMPORT = { kind: 'agri-import', market: 'us', notes: 'TEST - ignore', contact: COMPANY };
const GIFT = {
  service: 'gift-parcel-review', address: 'street', ready: '', need: '', origin: 'TEST - ignore',
  parcels: [{ kg: '2', l: '', w: '', h: '', items: [{ kind: 'clothes', name: 'TEST - 1 áo dài' }] }],
  contact: { name: COMPANY.name, email: COMPANY.email },
};
/** The short request: a country with a lane, and one HMV looks into first. */
const SHORT = { form: 'request', service: 'gift-parcel-review', role: 'sender', kinds: ['clothes'], items: 'TEST - ignore', ask: 'quote', contact: GIFT.contact };
const GIFT_PAGE = { to: '/api/gift-parcel', page: '/send-gifts-from-vietnam' };
/** Made-up details only, no day in them: the same key can be sent again tomorrow. In a test session Canada is the lane without a schedule. */
const TESTS = {
  gift: { ...GIFT_PAGE, body: { ...GIFT, lane: 'regular', offer: 'regular', route: 'US', role: 'sender', zip: '02108' } },
  'gift-advice': { ...GIFT_PAGE, body: { ...GIFT, lane: 'pending', offer: 'advice', ask: 'quote', route: 'CA', role: 'family', zip: 'V6B 1A1' } },
  'gift-request': { ...GIFT_PAGE, body: { ...SHORT, to: 'US' } },
  'gift-route': { ...GIFT_PAGE, body: { ...SHORT, to: 'NZ', role: 'family' } },
  'parcel-status': { to: '/api/parcel-status', page: '/parcel-status', body: { service: 'parcel-status-request', code: 'TEST-0001', detail: 'TEST - ignore', contact: GIFT.contact } },
  'import-buyer': { to: '/api/agri-import', page: '/ecosystem/agri-trade/imports/us', body: { ...IMPORT, use: 'CORN_FEED', role: 'buyer', status: 'GM', place: 'TEST - ignore', amount: '1' } },
  'import-supplier': { to: '/api/agri-import', page: '/ecosystem/agri-trade/imports/us', body: { ...IMPORT, use: 'SOY_FOOD', role: 'supplier', status: 'NON', evidence: 'later', place: 'TEST - ignore', amount: '1' } },
};

/** The request of the test `name` under `key`, or undefined for a name that is none. */
export function testRequest(name, key) {
  const test = Object.hasOwn(TESTS, name) ? TESTS[name] : undefined;
  return test && {
    to: test.to,
    body: { ...test.body, idempotencyKey: key, locale: 'en', consent: { contact: true, version: CONSENT_VERSION }, context: { page: test.page, landingPage: test.page, referrer: '', utm: {} } },
  };
}

/** Sends it from a test session; throws, with nothing sent, when the site does not grant one. */
export async function sendTest({ to, body }, origin, secret, fetchImpl = fetch) {
  const session = await fetchImpl(`${origin}/api/test-session`, { headers: { authorization: `Basic ${Buffer.from(`hmv:${secret}`).toString('base64')}` } });
  const cookie = session.headers.get('set-cookie')?.split(';')[0];
  if (session.status !== 200 || !cookie) throw new Error(`the site granted no test session (${session.status}): nothing was sent`);
  const answer = await fetchImpl(origin + to, { method: 'POST', headers: { 'content-type': 'application/json', cookie }, body: JSON.stringify(body) });
  return { status: answer.status, ...(await answer.json().catch(() => ({}))) };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [name, site, ...flags] = process.argv.slice(2);
  const key = flags.includes('--key') ? flags[flags.indexOf('--key') + 1] : `hmv-test-${randomUUID()}`;
  const request = testRequest(name, key);
  const url = URL.parse(site ?? '');
  // The password would travel in clear text.
  const secure = url?.protocol === 'https:' || url?.hostname === 'localhost';
  if (!request || !secure) {
    console.error('Usage: node scripts/send-test-lead.mjs <gift | gift-advice | gift-request | gift-route | parcel-status | import-buyer | import-supplier> <https://site> [--key <key>] [--send]');
    process.exitCode = 2;
  } else if (flags.includes('--send')) {
    const answer = await sendTest(request, url.origin, process.env.INQUIRY_TEST_SECRET ?? '');
    console.log(answer, `\nKey, to send the same request again: ${key}`);
    if (answer.status !== 201 || answer.test !== true) process.exitCode = 1;
  } else {
    console.log(JSON.stringify(request.body, null, 2), `\nNot sent. To send it to ${url.origin}${request.to} as a TEST record, add --send --key ${key}`);
  }
}
