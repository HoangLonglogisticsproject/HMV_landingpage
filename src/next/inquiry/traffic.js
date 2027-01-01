// How a visit came, for HMV's reports: read from the first page of the visit (features/trade-desk/visit.js), so a link of the site itself
// never counts as a source, and the campaign's own tags come before what the browser says. No import: plain Node loads it with sheets.js.

const PAID = /^(cpc|ppc|cpm|cpv|ads?|display|retargeting|paid([ _-].*)?)$/;
const SOCIAL = /(^|[^a-z])(facebook|fb|messenger|instagram|ig|zalo|tiktok|youtube|threads|linkedin|telegram|t\.co|x\.com)([^a-z]|$)/;
const SEARCH = /(^|\.)(google|bing|coccoc|duckduckgo|yahoo|yandex|naver|baidu|ecosia)\./;

/** @returns {'Paid social' | 'Paid' | 'Organic social' | 'Email' | 'Campaign' | 'Organic search' | 'Referral' | 'Direct or unknown'} */
export function trafficOf({ utm = {}, referrer = '' }) {
  const [source, medium] = [utm.source, utm.medium].map(tag => String(tag ?? '').trim().toLowerCase());
  const social = medium.includes('social') || SOCIAL.test(source);
  if (PAID.test(medium)) return social ? 'Paid social' : 'Paid';
  if (source || medium) {
    if (social) return 'Organic social';
    return medium === 'email' ? 'Email' : 'Campaign';
  }
  const host = URL.parse(referrer)?.hostname ?? '';
  if (!host) return 'Direct or unknown';
  if (SEARCH.test(host)) return 'Organic search';
  return SOCIAL.test(host) ? 'Organic social' : 'Referral';
}
