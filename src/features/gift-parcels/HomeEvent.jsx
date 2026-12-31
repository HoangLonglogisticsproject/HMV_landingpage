'use client';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { WIDTH } from '@/components/common/pageClasses';
import { buttonVariants } from '@/components/ui/button-variants';
import { GIFTS_PATH } from '@/i18n/routes';
import { track } from '@/lib/analytics';
import Image from '@/lib/image';
import { askGiftLanes } from '@/lib/inquiry';
import { Link } from '@/lib/navigation';
import { cn } from '@/lib/utils';
import { beforePaint, leftUntil } from './countdown';
import { vietnamTime } from './season';

/** A device whose clock is further off than this follows the server's. */
const TOLERANCE_MS = 60_000;
/** How often a homepage that is being looked at asks again: a lane HMV stops by hand is told here within this and the server's own seconds. */
const ASK_MS = 60_000;
const seconds = time => Math.floor(time / 1000);
const everySecond = changed => {
  const timer = setInterval(changed, 1000);
  return () => clearInterval(timer);
};

// On a phone the figures are beside the photograph, and the note and the two ways in under it; from a tablet on these are the last
// column; on a wide screen the figures have a column of their own, which takes the room that is left: three deadlines wrap, never the title.
const LAYOUT = 'grid items-center gap-x-3 gap-y-1 py-2.5 sm:gap-x-6 sm:gap-y-0.5 xl:gap-x-8';
const WITH_PHOTO = 'grid-cols-[auto_minmax(0,1fr)] [grid-template-areas:"photo_title"_"photo_timer"_"note_note"_"go_go"] sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:[grid-template-areas:"photo_title_go"_"photo_timer_go"_"photo_note_go"] xl:grid-cols-[auto_auto_minmax(0,1fr)_auto] xl:[grid-template-areas:"photo_title_timer_go"_"photo_title_note_go"]';
const WITHOUT = '[grid-template-areas:"title"_"timer"_"note"_"go"] sm:grid-cols-[minmax(0,1fr)_auto] sm:[grid-template-areas:"title_go"_"timer_go"_"note_go"] xl:grid-cols-[auto_minmax(0,1fr)_auto] xl:[grid-template-areas:"title_timer_go"_"title_note_go"]';

/** Apricot blossom, the flower of Tết in the south. Decorative. */
const Blossom = () => (
  <svg viewBox="-12 -12 24 24" aria-hidden="true" className="ml-0.5 inline size-[1em] align-[-0.12em]">
    {[0, 72, 144, 216, 288].map(turn => <ellipse key={turn} cy="-6.2" rx="4.1" ry="5.2" transform={`rotate(${turn})`} fill="#f2b705" />)}
    <circle r="2.4" fill="#b3192e" />
  </svg>
);

/** The last handover of each lane that still takes inquiries for Tết; none yet: that it comes before Tết. */
function deadlines(c, lang, open, { lanes, terms, invites }, now) {
  const dated = open.filter(({ id }) => lanes[id] === 'season' && invites[id] > now);
  if (!dated.length) return c.waiting;
  return `${c.deadline} ${dated.map(({ id, name }) => `${name} ${vietnamTime(terms[id].cutoff, lang, true)}`).join(' · ')}`;
}

/**
 * The season's event on the homepage: a strip under the header, for people who came for something else. Who it is for, what is counted
 * down to and in whose time, that a parcel is handed over earlier than that, and one step to the check for either side of the family.
 * `ends`: the moment counted to; `state`: what the site says of the lanes (season.js seasonAt), made with the page, up to hours ago. The
 * page holds no figure, so it is the same page until that changes (src/next/homeEvent.tsx): the figures are set by the visitor's clock
 * before they are painted. It stays until Tết itself, for every lane HMV has not closed. Once no lane may still reach the family before it, by the
 * clock or by HMV's word, it says so and no longer speaks of Tết gifts, in a tab left open too. The state is asked for again once the page
 * works, every minute while it is looked at and whenever they come back to the tab: ended by HMV, the event goes and leaves no gap.
 * `children`: the homepage's hero. The script comes after it, because the browser stops at a script while it reads the page: in front of the
 * hero it made the ship, the largest thing of the first screen, wait. The event's own photograph waits for the ship as well.
 */
export function HomeEvent({ lang, c, ends, state: made, photo, children }) {
  const [state, setState] = useState({ ...made, ahead: 0 });
  // null: the server's page, and the first moment of taking it over.
  const clock = useSyncExternalStore(everySecond, () => seconds(Date.now()), () => null);
  const now = clock && clock * 1000 + state.ahead;
  useEffect(() => {
    const ask = () => {
      if (document.hidden) return;
      void askGiftLanes().then(said => {
        // Nothing, or not an answer this page knows: it goes on with what it has.
        if (!said?.invites || said.event === undefined) return;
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
  }, []);
  // The server's page is the one it was made with: what the clock has ended since goes as the page works.
  const open = (now ?? 0) < ends ? c.places.filter(({ id }) => state.event?.includes(id)) : [];
  const late = state.until === null || (now ?? 0) >= state.until;

  const [days, hours, minutes, secs] = (now ? leftUntil(ends, now) : ['–', '–', '–', '–']).map((text, i) => <span key={i} data-figure suppressHydrationWarning>{text}</span>);
  return (
    <>
      <aside data-home-event hidden={!open.length} suppressHydrationWarning aria-labelledby="home-event-title" className="relative -mt-(--site-content-clearance) mb-(--site-content-clearance) border-b border-[#b3192e]/25 bg-[linear-gradient(100deg,#fff_0%,var(--sky)_38%,#fff7ec_100%)]">
        <div className={cn(WIDTH, LAYOUT, photo ? WITH_PHOTO : WITHOUT)}>
          {photo && (
            <span className="relative [grid-area:photo]">
              <Image src={photo.src} alt={c.photoAlt} width={photo.width} height={photo.height} sizes="(max-width: 639px) 90px, 130px" quality={50} loading="lazy" fetchPriority="low" className="size-15 rounded-lg object-cover sm:h-[84px] sm:w-[126px]" style={{ objectPosition: photo.position }} />
              <span className="absolute right-1 bottom-1 rounded bg-white/85 px-1 text-[10px] leading-snug font-medium text-navy max-sm:sr-only">{c.photoNote}</span>
            </span>
          )}
          <div className="grid gap-0.5 [grid-area:title]">
            <p className="text-[13px] leading-snug font-semibold text-[#b3192e] max-xl:hidden">{c.for}</p>
            <p id="home-event-title" className="font-display text-[17px] leading-tight font-extrabold text-navy min-[380px]:text-[19px] xl:text-[23px]">{late ? c.titleAfter : c.title} <Blossom /></p>
            <p className="text-[13px] leading-snug text-ink max-[359px]:hidden">{c.route} {new Intl.ListFormat(lang === 'vi' ? 'vi' : 'en-GB').format(open.map(({ place }) => place))}</p>
          </div>
          <p role="timer" aria-live="off" className="text-[13px] leading-snug text-ink [grid-area:timer] xl:self-end noscript:hidden">
            <strong className="font-display text-[15px] font-bold text-[#b3192e] tabular-nums xl:text-[22px]">{days}</strong>
            {` ${c.days} `}
            <strong className="font-display text-[15px] font-bold text-[#b3192e] tabular-nums xl:text-[22px]">{hours}:{minutes}<span className="motion-reduce:hidden">:{secs}</span></strong>
            {` ${c.until}`}
          </p>
          {/* The display face has every Vietnamese letter; the text face takes some from the device, and on some devices the line broke. */}
          <p className="font-display text-[12.5px] leading-snug text-ink-muted [grid-area:note] min-[380px]:text-[13px] xl:self-start">{c.clock} {late ? c.after : deadlines(c, lang, open, state, now ?? 0)}</p>
          <p className="flex gap-1.5 pt-0.5 [grid-area:go] sm:grid sm:pt-0">
            {c.roles.map(({ id, label }, i) => (
              <Link
                key={id}
                to={`${GIFTS_PATH}?from=home&as=${id}#check`}
                prefetch={false}
                onClick={() => track('home_event_click', { role: id, locale: lang })}
                className={cn(buttonVariants({ variant: i ? 'outline' : 'default' }), 'h-auto min-h-11 shrink grow rounded-full px-2 py-1 text-center text-[13px] leading-tight font-semibold text-balance whitespace-normal sm:min-h-[39px] sm:px-5 sm:text-[14px]', i ? 'border-[#b3192e]/50 hover:border-[#b3192e] hover:bg-white' : 'bg-[#b3192e] hover:bg-[#8f1225]')}
              >
                {label}
              </Link>
            ))}
          </p>
        </div>
      </aside>
      {children}
      {/* Runs in the server's page only; opened from another page, React has the right figures from the start (Next.js, "Preventing flash before hydration"). */}
      <script type={typeof window === 'undefined' ? 'text/javascript' : 'text/plain'} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: `(${beforePaint})(${leftUntil},${ends})` }} />
    </>
  );
}
