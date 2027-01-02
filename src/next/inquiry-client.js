/* global process -- NEXT_PUBLIC_* references are replaced with their values at build time */
// Inquiry port `@/lib/inquiry`, Next.js implementation (tsconfig.json `paths`): the HMV Trade Desk posts the inquiry
// to the app's own endpoint (app/api/inquiry/route.ts) and gets back { status, body }.

/**
 * Public follow-up channels shown after a sent inquiry (src/features/trade-desk/channels.js); unset ones are hidden.
 * Inlined at build time. Contact handles only: the CMS address and secret are server-only and never NEXT_PUBLIC_*.
 */
export const contactChannels = {
  whatsapp: process.env.NEXT_PUBLIC_HMV_WHATSAPP,
  zalo: process.env.NEXT_PUBLIC_HMV_ZALO_URL,
  email: process.env.NEXT_PUBLIC_HMV_SALES_EMAIL,
};

/** The browser's wait for /api/inquiry: above the server's own 8 s CMS timeout, so a slow but working delivery fits. */
export const SEND_TIMEOUT_MS = 15_000;

/**
 * POST the inquiry to `url` (the Trade Desk's endpoint by default; the route assessment's: /api/route-assessment);
 * rejects (AbortError) when no answer arrives within `timeoutMs`, so the form can offer a retry and the email draft
 * instead of waiting forever.
 */
export async function sendInquiry(inquiry, { timeoutMs = SEND_TIMEOUT_MS, fetchImpl = fetch, url = '/api/inquiry' } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(inquiry),
      signal: controller.signal,
    });
    return { status: res.status, body: await res.json().catch(() => ({})) };
  } finally {
    clearTimeout(timer);
  }
}

/** The words of a review address the parcel endpoints follow too (next/parcels/situation.js); nothing on the public site. */
const review = () => {
  if (typeof location === 'undefined') return '';
  const held = [...new URLSearchParams(location.search)].filter(([name]) => ['at', 'closed', 'closedIn'].includes(name));
  return held.length ? `?${new URLSearchParams(held)}` : '';
};
/** The server's answer to a parcel (app/api/parcel-quote), as `{ status, body }`; rejects without one. @param {AbortSignal} [signal] */
export async function askParcelQuote(parcel, signal) {
  const answer = await fetch(`/api/parcel-quote${review()}`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(parcel),
    signal: AbortSignal.any([AbortSignal.timeout(SEND_TIMEOUT_MS), ...(signal ? [signal] : [])]),
  });
  return { status: answer.status, body: await answer.json().catch(() => ({})) };
}
/** Where a registration is sent: with the words of a review address, if there are any. */
export const registrationUrl = () => `/api/parcel-registration${review()}`;
/** What the link to a registration shows, or null where there is none to show; rejects without an answer. `held`: its code and key, never in an address. */
export async function readRegistration(held) {
  const answer = await fetch('/api/parcel-registration', { headers: { 'x-hmv-registration': held }, signal: AbortSignal.timeout(SEND_TIMEOUT_MS) });
  if (answer.status === 404) return null;
  if (!answer.ok) throw new Error(`the registration was not read: ${answer.status}`);
  return answer.json();
}
/** On a review copy: what HMV's scale said of the parcel, or the customer's word on the price that followed; what the link shows then. Rejects when nothing was changed. */
export async function amendRegistration(held, change) {
  const answer = await fetch('/api/parcel-registration', { method: 'PATCH', headers: { 'content-type': 'application/json', 'x-hmv-registration': held }, body: JSON.stringify(change), signal: AbortSignal.timeout(SEND_TIMEOUT_MS) });
  if (!answer.ok) throw new Error(`the registration was not changed: ${answer.status}`);
  return answer.json();
}

/** The server's clock and what the site says of the gift lanes now (app/api/gift-lanes: features/gift-parcels/season.js seasonAt), or null without an answer. */
export const askGiftLanes = () =>
  fetch('/api/gift-lanes').then(async answer => (answer.ok ? answer.json() : null)).catch(() => null);
