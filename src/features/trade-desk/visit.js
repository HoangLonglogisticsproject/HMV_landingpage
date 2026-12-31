// First-touch context of the visit (landing page, external referrer, UTM): this session only, never personal data.
// Recorded once, on the first page load of the session (TradeDeskHost, or VisitRecorder on a page without the desk), and read
// when an inquiry is sent: the landing page, the referrer and the campaign always describe the same arrival.

/** The arrival of a visitor whose browser refuses storage: kept in memory, until the next full page load. */
let held = null;

export function rememberVisit() {
  const params = new URLSearchParams(location.search);
  // An advert of Google's own tagging names no campaign, only its click: without this it would be taken for a search.
  const paid = params.has('gclid') && !params.has('utm_source') && !params.has('utm_medium');
  const utm = paid ? { source: 'google', medium: 'cpc', campaign: params.get('utm_campaign') } : { source: params.get('utm_source'), medium: params.get('utm_medium'), campaign: params.get('utm_campaign'), ...(params.get('utm_content') && { content: params.get('utm_content') }) };
  try {
    const store = sessionStorage;
    if (store.getItem('hmv_landing')) return;
    store.setItem('hmv_landing', location.pathname);
    store.setItem('hmv_referrer', document.referrer);
    if (Object.values(utm).some(Boolean)) store.setItem('hmv_utm', JSON.stringify(utm));
  } catch {
    held ??= { landingPage: location.pathname, referrer: document.referrer, utm: Object.values(utm).some(Boolean) ? utm : {} };
  }
}

export function visitContext() {
  const page = location.pathname;
  if (held) return { page, ...held };
  try {
    const store = sessionStorage;
    return { page, landingPage: store.getItem('hmv_landing') || page, referrer: store.getItem('hmv_referrer') || '', utm: JSON.parse(store.getItem('hmv_utm') || '{}') };
  } catch {
    return { page, landingPage: page, referrer: '', utm: {} };
  }
}
