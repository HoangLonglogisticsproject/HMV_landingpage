import { ArrowDown } from 'lucide-react';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { CtaBand, Section, Steps } from '@/components/common/PageParts';
import { PhotoHero } from '@/components/common/PhotoHero';
import { BUTTON, CARD, H1, H3, LEAD, TEXT, WIDTH } from '@/components/common/pageClasses';
import { giftCopy } from '@/data/logistics/giftParcels';
import { GiftCheck } from '@/features/gift-parcels/GiftCheck';
import { LaneFlag } from '@/features/gift-parcels/LaneFlag';
import { ROUTES } from '@/features/gift-parcels/rules';
import { seasonAt } from '@/features/gift-parcels/season';
import { GIFTS_PATH } from '@/i18n/routes';
import { cn } from '@/lib/utils';

// An illustration made with AI, labelled as one on the page: never shown as a customer's parcel or a delivery.
export const GIFT_PHOTO = 'gifts/ao-dai-gift-box.webp';
const PHOTO = { src: `/media/${GIFT_PHOTO}`, width: 1536, height: 1024, position: '62% 50%' };

/** The time of a confirmed cut-off, on Vietnam's clock. */
const cutoffText = (time, lang) => new Intl.DateTimeFormat(lang === 'vi' ? 'vi-VN' : 'en-GB', { timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'medium', timeStyle: 'short' }).format(new Date(time));

/** The three destinations and what operations say of each now (season.js). */
function Lanes({ c, lang, state, lanes }) {
  return (
    <section aria-labelledby="lanes-title" className={cn(WIDTH, 'relative z-20 pt-6')}>
      <h2 id="lanes-title" className="sr-only">{c.lanes.title}</h2>
      <ul className="grid gap-3 min-[700px]:grid-cols-3">
        {ROUTES.map(id => (
          <li key={id} data-lane={id} data-state={state.lanes[id]} className={cn(CARD, 'flex items-start gap-3.5 p-4')}>
            <LaneFlag id={id} className="mt-1 w-8" />
            <span className="flex flex-col gap-0.5">
              <span className="font-display text-[16px] font-bold text-navy">{c.lanes.names[id]}</span>
              <span className="text-sm text-ink">{c.lanes.states[state.lanes[id]]}</span>
              {state.lanes[id] === 'season' && lanes[id].cutoff && <span className="text-[13px] text-ink-muted">{c.lanes.cutoff}: {cutoffText(lanes[id].cutoff, lang)}</span>}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

// The gift parcel page: what HMV checks, the check itself, how to pack, the scope of each destination, the questions people ask.
// For individuals: no company, no catalogue, no B2B form, no Trade Desk. `now`: the server's clock; `trial`: a review copy; `intake`: HMV takes requests here; `illustrated`: this
// build has the page's image (next/media.ts).
export function GiftParcelsView({ lang, now, live, lanes, hint, trial, intake, illustrated }) {
  const state = seasonAt(now, { lanes });
  const c = giftCopy(lang, state.season);
  return (
    // The wave under the photograph is Tết red in season, HMV blue for the rest of the year.
    <div data-season={state.season ? 'tet' : 'regular'} style={state.season ? { '--tone': '#b3192e' } : undefined}>
      <PhotoHero photo={illustrated ? PHOTO : null} alt={c.photoAlt} wave overlay={<span className="absolute top-3 right-4 rounded-full bg-black/55 px-2.5 py-1 text-xs text-white lg:top-6 lg:right-6">{c.photoNote}</span>}>
        <Breadcrumbs lang={lang} trail={[{ name: c.crumb, path: GIFTS_PATH }]} className="mb-1 lg:mb-7" />
        {trial && <p className="rounded-lg bg-amber-50 px-3 py-1.5 text-[13px] font-semibold text-amber-800 ring-1 ring-amber-300">{c.preview}</p>}
        <p className="text-sm font-semibold text-(--tone)">{c.eyebrow}</p>
        <h1 id="page-title" className={H1}>{c.h1}</h1>
        <p className="font-display text-[19px] font-semibold text-navy sm:text-[21px]">{c.tagline}</p>
        <p className={cn(LEAD, 'max-w-[540px] text-ink')}>{c.lead}</p>
        {!state.taking && <p className="max-w-[540px] text-[15px] font-semibold text-navy">{c.lanes.notTaking}</p>}
        <a href="#check" className={BUTTON}>
          {c.cta}
          <ArrowDown className="size-4" aria-hidden="true" />
        </a>
      </PhotoHero>

      <Lanes c={c} lang={lang} state={state} lanes={lanes} />

      <Section id="check" title={c.check.title} text={c.check.text}>
        <GiftCheck lang={lang} now={now} live={live} lanes={lanes} hint={hint} trial={trial} intake={intake} />
      </Section>

      <Section id="packing" title={c.packing.title} band>
        <Steps steps={c.packing.steps} />
      </Section>

      <Section id="destinations" title={c.routes.title} text={c.routes.text}>
        <ul className="grid gap-x-8 gap-y-8 min-[800px]:grid-cols-3">
          {ROUTES.map(id => (
            <li key={id} className="flex flex-col gap-2 border-t-2 border-border pt-4">
              <h3 className={cn(H3, 'flex items-center gap-2.5')}><LaneFlag id={id} className="w-6" />{c.lanes.names[id]}</h3>
              <p className={TEXT}>{c.routes[id]}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="faq" title={c.faq.title} className="pt-0 lg:pt-0">
        <div className="max-w-[860px] border-b border-border">
          {c.faq.items.map(({ question, answer }) => (
            <details key={question} className="group border-t border-border">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 text-[16px] font-semibold text-navy focus-visible:outline-2 focus-visible:outline-brand [&::-webkit-details-marker]:hidden">
                {question}
                <ArrowDown className="size-4 shrink-0 text-brand transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
              </summary>
              <p className={cn(TEXT, 'pb-5')}>{answer}</p>
            </details>
          ))}
        </div>
      </Section>

      <CtaBand title={c.closing.title} text={c.closing.text}>
        <a href="#check" className={BUTTON}>{c.cta}</a>
      </CtaBand>
    </div>
  );
}
