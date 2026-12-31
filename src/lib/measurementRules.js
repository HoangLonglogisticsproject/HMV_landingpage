// What a measurement provider may be given, once HMV has set one up and the visitor has agreed (src/next/Measurement.tsx). Pure.

/** The two providers, by the form of the ID each gives: anything else is no ID, and nothing is loaded. */
const GA4 = /^G-[A-Z0-9]{6,12}$/;
const PIXEL = /^\d{10,20}$/;

/** The IDs this deployment may use: on Vercel Production only, whatever is set elsewhere. */
export const measurementIds = (env, ga, pixel) => {
  const live = env.VERCEL_ENV === 'production';
  return { ga: live && GA4.test(ga ?? '') ? ga : '', pixel: live && PIXEL.test(pixel ?? '') ? pixel : '' };
};

const KEPT = /^(utm_(source|medium|campaign|content|term)|gclid)$/;
/** The address of a page as a provider may read it: the page and its campaign tags, no other part of the query. */
export function cleanAddress(href) {
  const url = new URL(href);
  const kept = new URLSearchParams([...url.searchParams].filter(([name]) => KEPT.test(name)));
  const page = `${url.origin}${url.pathname}`;
  return kept.size ? `${page}?${kept}` : page;
}
