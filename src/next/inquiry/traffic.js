// How a visit came, for HMV's reports: read from the first page of the visit (features/trade-desk/visit.js), so a link of the site itself
// never counts as a source, and the campaign's own tags come before what the browser says. No import: plain Node loads it with sheets.js.

const PAID = /^(cpc|ppc|cpm|cpv|ads?|display|retargeting|paid([ _-].*)?)$/;
const SOCIAL = /(^|[^a-z])(facebook|fb|messenger|instagram|ig|zalo|tiktok|youtube|threads|linkedin|telegram|t\.co|x\.com)([^a-z]|$)/;
const SEARCH = /(^|\.)(google|bing|coccoc|duckduckgo|yahoo|yandex|naver|baidu|ecosia)\./;

/** @returns {'Paid' | 'Social' | 'Email' | 'Campaign' | 'Organic search' | 'Referral' | 'Direct or unknown'} */
export function trafficOf({ utm = {}, referrer = '' }) {
  const [source, medium] = [utm.source, utm.medium].map(tag => String(tag ?? '').trim().toLowerCase());
  if (PAID.test(medium)) return 'Paid';
  if (source || medium) {
    if (medium.includes('social') || SOCIAL.test(source)) return 'Social';
    return medium === 'email' ? 'Email' : 'Campaign';
  }
  const host = URL.parse(referrer)?.hostname ?? '';
  if (!host) return 'Direct or unknown';
  if (SEARCH.test(host)) return 'Organic search';
  return SOCIAL.test(host) ? 'Social' : 'Referral';
}
