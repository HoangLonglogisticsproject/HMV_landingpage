// What a measurement provider may be given, once HMV has set one up and the visitor has agreed (src/next/Measurement.tsx). Pure.

/** The two providers, by the form of the ID each gives: anything else is no ID, and nothing is loaded. */
const GA4 = /^G-[A-Z0-9]{6,12}$/;
const PIXEL = /^\d{10,20}$/;

/** The IDs this deployment may use: on Vercel Production only, whatever is set elsewhere. */
export const measurementIds = (env, ga, pixel) => {
  const live = env.VERCEL_ENV === 'production';
  return { ga: live && GA4.test(ga ?? '') ? ga : '', pixel: live && PIXEL.test(pixel ?? '') ? pixel : '' };
};

/**
 * The click of an advert, in the form Google and Meta write it: one long word of small and capital letters and digits. A parcel's code, a
 * phone number and an address of somebody are none.
 */
const CLICKS = ['gclid', 'gbraid', 'wbraid'];
const isClick = value => /^[\w-]{20,500}$/.test(value) && [/[a-z]/, /[A-Z]/, /\d/].every(kind => kind.test(value)) && !/\d{8}/.test(value.replace(/[-_]/g, ''));

/** The campaign of a link in HMV's own words (data/linkTags.js CAMPAIGN_TAGS): a word outside the list is `unlisted`, in `utm_content` nothing. */
function campaignOf(params, tags) {
  return Object.entries(tags).flatMap(([name, words]) => {
    const said = params.get(name)?.trim().toLowerCase();
    if (!said) return [];
    if (words.includes(said)) return [[name, said]];
    return name === 'utm_content' ? [] : [[name, 'unlisted']];
  });
}
const clicksOf = (params, names) => names.flatMap(name => (isClick(params.get(name) ?? '') ? [[name, params.get(name)]] : []));
const addressOf = (url, entries) => {
  const query = new URLSearchParams(entries).toString();
  return url.origin + url.pathname + (query && `?${query}`);
};

/** The address of a page as GA4 is given it: the page, its campaign and its advert's click. */
export function cleanAddress(href, { tags }) {
  const url = new URL(href);
  return addressOf(url, [...campaignOf(url.searchParams, tags), ...clicksOf(url.searchParams, CLICKS)]);
}

/**
 * The address to leave in the browser's bar before a provider's script reads it there, as Meta's does at every event, with no option to
 * give it another: the page, its campaign, its click, the site's own choices (a country's code, or a word of `choices`) and the place on
 * the page when it has one by that name. Nothing else stays.
 */
export function publicAddress(href, { tags, choices, hasPlace }) {
  const url = new URL(href);
  const chosen = [...url.searchParams].filter(([name, value]) => (name === 'to' ? /^([a-z]{2}|other)$/i.test(value) : Object.hasOwn(choices, name) && choices[name].includes(value)));
  const clean = addressOf(url, [...chosen, ...campaignOf(url.searchParams, tags), ...clicksOf(url.searchParams, [...CLICKS, 'fbclid'])]);
  return hasPlace(url.hash.slice(1)) ? clean + url.hash : clean;
}

/**
 * Whether the #place of an address is somebody's own record, by HMV's code for it, as in the link to a registration. Only the page it is of can
 * read it, and takes it out of the address as it does (features/parcels/journey.js). Until then the address is no provider's to read, and not
 * to be cleaned either: that would take the customer's registration from them.
 */
export const isRecord = hash => /^#?HMV-/i.test(hash);
/** Told to the page that such a record was put into the address of (`detail`), once it is out of the address (src/next/AnchorHistory.tsx). */
export const RECORD_GIVEN = 'hmv:record-given';

/** The page before, as a provider may read it: the name of its site alone. */
export function cleanReferrer(referrer) {
  if (!URL.canParse(referrer)) return '';
  const url = new URL(referrer);
  return `${url.protocol}//${url.host}/`;
}
