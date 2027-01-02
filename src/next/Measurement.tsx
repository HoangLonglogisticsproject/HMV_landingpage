'use client';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { CAMPAIGN_TAGS, LINK_CHOICES, STEP_PLACE } from '@/data/linkTags';
import { rememberVisit } from '@/features/trade-desk/visit';
import { onTrack } from '@/lib/analytics';
import { cleanAddress, cleanReferrer, isRecord, publicAddress } from '@/lib/measurementRules';
import type { PageLang } from './seo';

const KEY = 'hmv_measurement';
const WORDS = {
  en: {
    title: 'May HMV measure visits?', text: 'With your agreement, HMV counts visits and requests with Google Analytics or Meta, using cookies. Never what you write or your contact details.',
    yes: 'Agree', no: 'Decline', more: 'Privacy notice', now: { yes: 'You agreed.', no: 'You declined.' },
  },
  vi: {
    title: 'Cho phép HMV đo lượt truy cập?', text: 'Nếu bạn đồng ý, HMV dùng cookie của Google Analytics hoặc Meta để đếm lượt truy cập và số yêu cầu. Không gửi nội dung bạn viết hay thông tin liên hệ.',
    yes: 'Đồng ý', no: 'Từ chối', more: 'Thông báo quyền riêng tư', now: { yes: 'Bạn đã đồng ý.', no: 'Bạn đã từ chối.' },
  },
};
type Queue = ((...args: unknown[]) => void) & Record<string, unknown>;
type Providers = Window & { gaLayer?: unknown[]; fbq?: Queue; _fbq?: Queue };

const load = (src: string) => document.head.append(Object.assign(document.createElement('script'), { async: true, src }));
/* eslint-disable prefer-rest-params -- gtag.js reads the `arguments` object itself, never an array. */
function gtag(..._args: unknown[]) {
  const w = window as Providers;
  w.gaLayer ??= [];
  w.gaLayer.push(arguments);
}
/* eslint-enable prefer-rest-params */

/** The #place this document was opened at. The browser keeps it in its own record of the visit, where any script reads it, whatever the address has become. */
const openedAt = () => performance.getEntriesByType?.('navigation')[0]?.name.split('#')[1] ?? '';
/**
 * Before anything is handed to a provider: their scripts read the address and the page before by themselves, Meta's at every event. So both
 * are made clean where they are read, once HMV's own record of the visit has its words. False on a page that is not one of the site's (404,
 * `noindex`): its address is whatever somebody typed; and where the address is the link to a customer's own registration, or the visit began
 * with one: no provider starts before the next page is loaded.
 */
function isReadable() {
  if (document.querySelector('meta[name="robots"][content*="noindex"]') || [location.hash, openedAt()].some(isRecord)) return false;
  rememberVisit();
  const hasPlace = (id: string) => STEP_PLACE.test(id) || (id !== '' && document.getElementById(id) !== null);
  const address = publicAddress(location.href, { tags: CAMPAIGN_TAGS, choices: LINK_CHOICES, hasPlace });
  // With the router's own state: the page stays as it is, and so does Back.
  if (address !== location.href) history.replaceState(history.state, '', address);
  const referrer = cleanReferrer(document.referrer);
  if (referrer !== document.referrer) Object.defineProperty(document, 'referrer', { configurable: true, get: () => referrer });
  return true;
}
const pageAddress = () => cleanAddress(location.href, { tags: CAMPAIGN_TAGS });
/** Google's tag, on a list of its own: `window.dataLayer` holds the events of visitors who never agreed. Ads features stay denied. */
function startGoogle(id: string) {
  gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
  gtag('js', new Date());
  gtag('config', id, { send_page_view: false, page_location: pageAddress(), page_referrer: document.referrer, allow_google_signals: false });
  load(`https://www.googletagmanager.com/gtag/js?id=${id}&l=gaLayer`);
}
/** Meta's pixel, without its automatic events: those read buttons and forms. It drops every page view after the first unless told that they are meant. */
function startMeta(id: string) {
  const w = window as Providers;
  const queue: unknown[] = [];
  const fbq = Object.assign((...args: unknown[]) => {
    if (typeof fbq.callMethod === 'function') fbq.callMethod(...args);
    else queue.push(args);
  }, { queue, loaded: true, version: '2.0', disablePushState: true, allowDuplicatePageViews: true }) as unknown as Queue;
  fbq.push = fbq;
  w.fbq = w._fbq = fbq;
  fbq('set', 'autoConfig', false, id);
  fbq('init', id);
  load('https://connect.facebook.net/en_US/fbevents.js');
}

const stored = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    // No storage, no way to remember a yes: nothing is measured and nobody is asked on every page.
    return 'no';
  }
};
const never = () => () => {};

/**
 * Google Analytics 4 and Meta Pixel, once HMV has set an ID for one (Document.tsx) and only after the visitor's yes: until then no script,
 * no cookie, no request. GA4 gets the events of lib/analytics.js as they are filtered there; Meta gets page views and accepted requests
 * alone. The answer can be changed on the privacy page, where the question stays.
 */
export function Measurement({ lang, ga, pixel }: Readonly<{ lang: PageLang; ga: string; pixel: string }>) {
  const pathname = usePathname();
  const before = useSyncExternalStore(never, stored, () => 'no');
  const [given, setGiven] = useState<string | null>(null);
  const answer = given ?? before;
  const agreed = answer === 'yes';

  const started = useRef(false);
  /** Whether this page may be measured. The providers start on the first that may: a visit can begin on one that may not. */
  const ready = useCallback(() => {
    if (!isReadable()) return false;
    if (!started.current) {
      started.current = true;
      if (ga) startGoogle(ga);
      if (pixel) startMeta(pixel);
    }
    return true;
  }, [ga, pixel]);

  useEffect(() => {
    if (!agreed) return undefined;
    return onTrack((event: string, params: Record<string, string>) => {
      if (!ready()) return;
      if (ga) gtag('event', event, params);
      if (pixel && event === 'generate_lead') (window as Providers).fbq?.('track', 'Lead', { content_category: params.product });
    });
  }, [agreed, ga, pixel, ready]);
  useEffect(() => {
    if (!agreed || !ready()) return;
    if (ga) {
      gtag('set', { page_location: pageAddress() });
      gtag('event', 'page_view', {});
    }
    if (pixel) (window as Providers).fbq?.('track', 'PageView');
  }, [agreed, pathname, ga, pixel, ready]);

  const privacy = pathname.endsWith('/privacy');
  if (answer && !privacy) return null;
  const c = WORDS[lang === 'vi' ? 'vi' : 'en'];
  const say = (word: 'yes' | 'no') => {
    try {
      localStorage.setItem(KEY, word);
    } catch {
      // As above: the answer holds for this page.
    }
    if (word === 'no' && agreed) {
      for (const [name] of document.cookie.split('; ').map(pair => pair.split('='))) {
        if (/^_(ga|fbp|fbc)/.test(name)) for (const domain of ['', `; domain=.${location.hostname.replace(/^www\./, '')}`]) document.cookie = `${name}=; max-age=0; path=/${domain}`;
      }
      // The scripts already loaded only stop with the page.
      location.reload();
      return;
    }
    setGiven(word);
  };
  return (
    <section aria-label={c.title} data-measurement className="fixed inset-x-3 bottom-3 z-[60] grid max-w-[460px] gap-3 rounded-2xl border border-border bg-white p-4 text-[14px] leading-relaxed text-ink shadow-[0_18px_40px_-16px_rgb(0_29_89/0.35)]">
      <p><strong className="block text-navy">{c.title}</strong>{c.text} <a href={lang === 'vi' ? '/vi/privacy' : '/privacy'} className="text-brand underline">{c.more}</a></p>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" onClick={() => say('yes')}>{c.yes}</Button>
        <Button type="button" variant="outline" onClick={() => say('no')}>{c.no}</Button>
        {answer && <span className="text-ink-muted">{c.now[agreed ? 'yes' : 'no']}</span>}
      </div>
    </section>
  );
}
