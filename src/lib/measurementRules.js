// What a measurement provider may be given, once HMV has set one up and the visitor has agreed (src/next/Measurement.tsx). Pure.
import { holdsPersonalData } from './personalData.js';

/** The two providers, by the form of the ID each gives: anything else is no ID, and nothing is loaded. */
const GA4 = /^G-[A-Z0-9]{6,12}$/;
const PIXEL = /^\d{10,20}$/;

/** The IDs this deployment may use: on Vercel Production only, whatever is set elsewhere. */
export const measurementIds = (env, ga, pixel) => {
  const live = env.VERCEL_ENV === 'production';
  return { ga: live && GA4.test(ga ?? '') ? ga : '', pixel: live && PIXEL.test(pixel ?? '') ? pixel : '' };
};

const CAMPAIGN = /^utm_(source|medium|campaign|content|term)$/;
/** The click of an advert, as Google or Meta writes it: one long word with a letter in it. */
const CLICK = /^(gclid|gbraid|wbraid|fbclid)$/;
const isClick = value => /^(?=.*[a-z])[\w.-]{10,500}$/i.test(value);
/** The site's own parameters: the choices a link opens a form with. */
const CHOICE = /^(to|as|ask|from|service|product|need|market)$/;

const isSafe = (name, value) => value.length <= 200 && !holdsPersonalData(value) && (!CLICK.test(name) || isClick(value));
const hasSafePath = url => !holdsPersonalData(url.pathname);

/** The address of a page as GA4 is given it: the page, its campaign tags and its advert's click, each only when it holds no personal data. */
export function cleanAddress(href) {
  const url = new URL(href);
  const kept = new URLSearchParams([...url.searchParams].filter(([name, value]) => (CAMPAIGN.test(name) || (CLICK.test(name) && name !== 'fbclid')) && isSafe(name, value)));
  const page = `${url.origin}${hasSafePath(url) ? url.pathname : '/'}`;
  return kept.size ? `${page}?${kept}` : page;
}

/**
 * The address to leave in the browser's bar before a provider's script reads it there, as Meta's does at every event, with no option to
 * give it another: the same page with its campaign, its click and the site's own choices. Any other parameter, and one that holds personal
 * data, is taken out. Null for a page whose path itself holds some: nothing is measured there.
 */
export function publicAddress(href) {
  const url = new URL(href);
  if (!hasSafePath(url)) return null;
  const refused = [...url.searchParams].filter(([name, value]) => !(CAMPAIGN.test(name) || CLICK.test(name) || CHOICE.test(name)) || !isSafe(name, value));
  for (const [name] of refused) url.searchParams.delete(name);
  if (!/^#[a-z][a-z\d_-]{0,60}$/i.test(url.hash) || holdsPersonalData(url.hash)) url.hash = '';
  return url.href;
}

/** The page before, as a provider may read it: of another site, its name alone; of this one, its clean address. */
export function cleanReferrer(referrer, origin) {
  if (!URL.canParse(referrer)) return '';
  const url = new URL(referrer);
  return url.origin === origin ? cleanAddress(referrer) : `${url.protocol}//${url.host}/`;
}
