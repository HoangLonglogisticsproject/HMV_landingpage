'use client';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ArrowDown, ArrowRight, Clock3, LocateFixed, MapPin } from 'lucide-react';
import { PhotoHero } from '@/components/common/PhotoHero';
import { FOCUS, WIDTH } from '@/components/common/pageClasses';
import { WaySwitch } from '@/components/common/WaySwitch';
import { buttonVariants } from '@/components/ui/button-variants';
import { FEATURED, destinationName } from '@/data/logistics/destinations';
import { campaignText, familyPhoto, twoWayText } from '@/data/logistics/giftCampaign';
import { SEASON } from '@/data/logistics/giftSeason';
import { quotePath } from '@/data/logistics/freight';
import { GIFTS_PATH, PARCELS_PATH, STATUS_PATH } from '@/i18n/routes';
import { track } from '@/lib/analytics';
import { askGiftLanes } from '@/lib/inquiry';
import { Link } from '@/lib/navigation';
import { cn } from '@/lib/utils';
import { keepCountry, keepWay, useChosenCountry, useChosenWay } from './chosen';
import { DestinationPicker } from './DestinationPicker';
import { DestinationState } from './DestinationState';
import { Headline } from './Headline';
import { LaneFlag } from './LaneFlag';
import { beforePaint, leftUntil } from './countdown';
import { isCampaign, requestOf, vietnamTime } from './season';

/** A device whose clock is further off than this follows the server's. */
const TOLERANCE_MS = 60_000;
/** How often a homepage that is being looked at asks again: a lane HMV stops by hand is told here within this and the server's own seconds. */
const ASK_MS = 60_000;
const seconds = time => Math.floor(time / 1000);
const everySecond = changed => {
  const timer = setInterval(changed, 1000);
  return () => clearInterval(timer);
};
const CAMPAIGN = SEASON.code.toLowerCase();
const QUIET = cn('inline-flex min-h-11 items-center rounded-sm font-semibold text-navy underline decoration-navy/35 underline-offset-[6px] hover:text-brand hover:decoration-brand', FOCUS);

/** The last handover of a lane or two that still take parcels for Tết; without one, or with more: that it depends on the route, whose own is
 * said with the country (DestinationState.jsx). */
function deadlines(c, lang, { lanes, terms, invites }, now) {
  const dated = c.lanes.filter(({ id }) => lanes[id] === 'season' && invites[id] > now);
  if (!dated.length || dated.length > 2) return c.waiting;
  return `${c.deadline} ${dated.map(({ id, name }) => `${name} ${vietnamTime(terms[id].cutoff, lang, true)}`).join(' · ')}`;
}

/**
 * The way to the form from the link `from`, with all the visitor has said: the country, if they chose one, and who they are (`as`), if the link says
 * it. `way`: the parcel's direction, where the page of parcels both ways is open; '' leads to the request of the gift page, always from Vietnam.
 */
function formPath(from, { way, to, as }) {
  const said = new URLSearchParams(Object.entries({ from, way, to: to.toLowerCase(), as }).filter(([, word]) => word));
  return way ? `${PARCELS_PATH}?${said}` : `${GIFTS_PATH}?${said}#request`;
}

/**
 * From Vietnam to where: one field, the nine featured destinations one press away, and what HMV does with a request there. Until the visitor
 * chooses (`chosen`), the first of them is suggested: their form opens with it when they go on from here, where they see it, and no report
 * calls it a choice. `way`: the direction they chose, where they may say which way theirs goes, and `state` what HMV says of the lanes of that one; '':
 * from Vietnam alone.
 */
function Destination({ lang, c, state, now, chosen, way, onChoose, onGo }) {
  const to = chosen || FEATURED[0];
  const isHome = way === 'in';
  const taken = requestOf(state, to);
  const goLabel = way && taken ? c.parcels.go : c.go[taken ?? 'closed'];
  return (
    <div id="home-destinations" className={cn(WIDTH, 'relative z-20 -mt-10 scroll-mt-24 lg:-mt-14')}>
      <div className={cn('grid gap-x-8 gap-y-3.5 rounded-[20px] border border-sky-deep bg-white p-4 shadow-[0_24px_60px_-34px_rgb(0_29_89/0.5)] sm:p-5 lg:items-center lg:px-8 lg:pt-5 lg:pb-4', way ? 'lg:grid-cols-[minmax(0,auto)_minmax(15rem,1fr)_auto]' : 'lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto]')}>
        {way ? <WaySwitch name="home-way" way={way} words={c.parcels.way} onChange={keepWay} /> : (
          <div className="flex items-center gap-3.5 border-border max-lg:hidden lg:border-r">
            <LocateFixed className="size-6 shrink-0 text-brand" aria-hidden="true" />
            <p className="grid text-[13px] font-medium text-ink-muted">{c.from}<strong className="font-display text-[17px] font-bold text-navy">{c.vietnam}</strong></p>
          </div>
        )}
        <div className="flex items-center gap-3">
          <MapPin className="size-6 shrink-0 text-brand" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <label htmlFor="home-destination" className="text-[13px] font-medium text-ink-muted">{isHome ? c.parcels.sender : c.to}</label>
            <DestinationPicker id="home-destination" lang={lang} value={to} onChange={onChoose} className="-ml-2 h-9 border-transparent px-2 font-display text-[17px] font-bold text-navy hover:bg-sky/60" />
          </div>
        </div>
        <Link to={formPath('home_destination', { way, to })} prefetch={false} onClick={() => onGo('destination')} className={cn(buttonVariants({ size: 'pill' }), 'px-7')}>
          {goLabel}
          <ArrowRight aria-hidden="true" />
        </Link>
        <div className="flex flex-wrap items-center gap-1.5 lg:col-span-3">
          {!isHome && <span className="mr-1 text-[13px] text-ink-muted max-lg:w-full">{c.featured}</span>}
          {FEATURED.map(code => (
            <button key={code} type="button" aria-pressed={code === to} onClick={() => onChoose(code)} className={cn('flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold transition-colors max-lg:min-h-10', code === to ? 'bg-sky-deep text-brand-dark' : 'bg-sky text-navy hover:bg-sky-deep', FOCUS)}>
              <LaneFlag id={code} className="w-4" />
              {destinationName(code, lang)}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-6 border-t border-border pt-2 text-[13px] lg:col-span-3">
          <div className="text-ink-muted">
            <DestinationState state={state} id={to} lang={lang} way={way || 'out'} now={now} className="min-h-5" />
            <p>{way ? c.parcels.need : c.need}</p>
          </div>
          <Link to={formPath('home_family', { way, to: chosen, as: 'family' })} prefetch={false} onClick={() => onGo('family')} className={cn(QUIET, 'text-[13px]')}>{isHome ? c.parcels.family : c.family}</Link>
          <Link to={STATUS_PATH} prefetch={false} onClick={() => onGo('status')} className={cn(QUIET, 'text-[13px] lg:hidden')}>{c.status}</Link>
        </div>
      </div>
    </div>
  );
}

/**
 * The season's campaign, the first thing on the homepage: the family photograph and HMV's headline, a way in for those who send and for those
 * who are abroad, the clock, and a freight quotation for the business visitor, who came for something else; HMV's own hero follows at once.
 * `ends`: the moment counted to; `state`: what the site says of the lanes (season.js seasonAt), made with the page, up to hours ago. The
 * page holds no figure, so it is the same page until that changes (src/next/homeEvent.tsx): the figures are set by the visitor's clock
 * before they are painted. It stays until Tết itself, while HMV takes a request for any destination. Once no lane may still reach the family
 * before it, by the clock or by HMV's word, it says so and no longer speaks of Tết gifts, in a tab left open too. The state is asked for again
 * once the page works, every minute while it is looked at and whenever they come back to the tab: ended by HMV, it goes and leaves no gap.
 * `children`: the homepage's hero. The script comes after it, because the browser stops at a script while it reads the page.
 * `parcels`: the page of parcels both ways is open (`state.inbound`: the lanes to Vietnam). The visitor then says which way theirs goes, and every
 * way in leads to that page with it: what is said here of schedules is of the direction they chose.
 */
export function HomeEvent({ lang, c, ends, state: made, photo, parcels = false, children }) {
  const [state, setState] = useState({ ...made, ahead: 0 });
  const box = useRef(/** @type {HTMLDivElement | null} */ (null));
  // null: the server's page, and the first moment of taking it over.
  const clock = useSyncExternalStore(everySecond, () => seconds(Date.now()), () => null);
  const now = clock && clock * 1000 + state.ahead;
  useEffect(() => {
    const ask = () => {
      if (document.hidden) return;
      void askGiftLanes().then(said => {
        // Nothing, or not an answer this page knows: it goes on with what it has.
        if (!said?.invites || said.event === undefined || !said.elsewhere || (parcels && !said.inbound?.invites)) return;
        const off = said.now - Date.now();
        setState({ ...said, ahead: Math.abs(off) > TOLERANCE_MS ? off : 0 });
      });
    };
    ask();
    const timer = setInterval(ask, ASK_MS);
    document.addEventListener('visibilitychange', ask);
    window.addEventListener('pageshow', ask);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', ask);
      window.removeEventListener('pageshow', ask);
    };
  }, [parcels]);
  // Seen, once per page: half of it on the screen, or of the screen filled by it.
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined;
    const watch = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < 0.5 && entry.intersectionRect.height < window.innerHeight / 2) return;
      track('campaign_view', { campaign: CAMPAIGN, locale: lang });
      watch.disconnect();
    }, { threshold: [0.25, 0.5, 0.75] });
    watch.observe(box.current);
    return () => watch.disconnect();
  }, [lang]);
  const chosen = useChosenCountry();
  const kept = useChosenWay();
  const way = parcels ? kept || 'out' : '';
  const shown = way === 'in' ? state.inbound : state;
  const onChoose = code => {
    if (code === chosen) return;
    keepCountry(code);
    track('destination_select', { destination: code.toLowerCase(), source: 'home', locale: lang });
  };
  const onGo = source => track('campaign_click', { campaign: CAMPAIGN, source, destination: chosen.toLowerCase(), way, locale: lang });

  // The server's page is the one it was made with: what the clock has ended since goes as the page works.
  const on = (now ?? 0) < ends && isCampaign(state);
  const phase = shown.until === null || (now ?? 0) >= shown.until ? 'after' : 'season';
  const [days, hours, minutes, secs] = (now ? leftUntil(ends, now) : ['–', '–', '–', '–']).map((text, i) => <span key={i} data-figure suppressHydrationWarning>{text}</span>);
  const FIGURE = 'font-display text-[18px] font-extrabold text-[#b3192e] tabular-nums lg:text-[20px]';
  const { alt, note } = familyPhoto(lang);
  const served = FEATURED.filter(id => requestOf(state, id) && (!parcels || requestOf(state.inbound, id))).slice(0, 4);
  return (
    <>
      <div ref={box} data-home-event data-phase={phase} hidden={!on} suppressHydrationWarning className="mb-[calc(var(--site-content-clearance)+2.5rem)] lg:mb-[calc(var(--site-content-clearance)+3.5rem)]">
        <PhotoHero
          photo={photo}
          alt={alt}
          labelledBy="home-event-title"
          sizes="(max-width: 480px) and (min-resolution: 2.5dppx) 360px, (max-width: 1023px) 100vw, 66vw"
          quality={75}
          overlay={<span className="absolute right-3 bottom-12 rounded-full bg-white/80 px-2 py-0.5 text-[11px] font-medium text-navy lg:right-5 lg:bottom-17">{note}</span>}
          className="gap-3 pt-5 pb-3 lg:w-[50%] lg:gap-4 lg:pt-10 lg:pb-24 xl:pt-12"
        >
          <p className="flex flex-wrap items-center gap-x-2.5 text-[11.5px] font-bold tracking-[0.08em] text-brand uppercase before:h-0.5 before:w-7 before:bg-brand before:content-[''] sm:text-[12.5px]">
            {c.brand}<span aria-hidden="true">·</span>{c.name}
          </p>
          <p id="home-event-title"><Headline lines={c.title[phase]} className="text-[clamp(38px,11.6vw,58px)] leading-[1.1] lg:text-[60px] xl:text-[74px] xl:leading-[1.06]" /></p>
          <p className="max-w-[490px] text-[15.5px] leading-[1.6] text-ink lg:text-[17px]">{(parcels ? twoWayText : campaignText)(lang, served)}</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 lg:gap-x-6">
            <Link to={formPath('home', { way, to: chosen })} prefetch={false} onClick={() => onGo('hero')} className={cn(buttonVariants({ size: 'pill' }), 'bg-[#b3192e] px-6 hover:bg-[#8f1225]')}>
              {c.send[phase]}
              <ArrowRight aria-hidden="true" />
            </Link>
            <Link to={STATUS_PATH} prefetch={false} onClick={() => onGo('status')} className={cn(QUIET, 'text-[14.5px] max-lg:hidden')}>{c.status}</Link>
            <a href="#home-destinations" className={cn(QUIET, 'gap-1.5 text-[14.5px] lg:hidden')}>{parcels ? c.parcels.choose : c.choose}<ArrowDown className="size-4" aria-hidden="true" /></a>
          </div>
          <div className="grid gap-0.5">
            <p role="timer" aria-live="off" className="flex items-center gap-1.5 text-[14px] text-ink noscript:hidden">
              <Clock3 className="mr-1 size-[18px] text-[#b3192e]" aria-hidden="true" />
              <strong className={FIGURE}>{days}</strong>{` ${c.days} `}
              <strong className={FIGURE}>{hours}:{minutes}<span className="motion-reduce:hidden">:{secs}</span></strong>{` ${c.until}`}
            </p>
            <p className="text-[13px] leading-snug text-ink-muted">{c.clock} {phase === 'after' ? c.after : deadlines(c, lang, shown, now ?? 0)}</p>
          </div>
          <p className="text-[13.5px] leading-snug text-ink">
            {c.business}{' '}
            <Link to={quotePath({ from: 'home' })} onClick={() => onGo('business')} className={cn(QUIET, 'min-h-0 text-brand lg:min-h-0')}>{c.quote}</Link>
          </p>
        </PhotoHero>
        <Destination lang={lang} c={c} state={shown} now={now ?? 0} chosen={chosen} way={way} onChoose={onChoose} onGo={onGo} />
      </div>
      {children}
      {/* Runs in the server's page only; opened from another page, React has the right figures from the start (Next.js, "Preventing flash before hydration"). */}
      <script type={typeof window === 'undefined' ? 'text/javascript' : 'text/plain'} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: `(${beforePaint})(${leftUntil},${ends})` }} />
    </>
  );
}
