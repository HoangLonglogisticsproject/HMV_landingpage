import { ArrowDown } from 'lucide-react';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { CtaBand, Section, Steps } from '@/components/common/PageParts';
import { PhotoHero } from '@/components/common/PhotoHero';
import { BUTTON, H1, H3, LEAD, TEXT, WIDTH } from '@/components/common/pageClasses';
import { giftCopy } from '@/data/logistics/giftParcels';
import { GiftCheck } from '@/features/gift-parcels/GiftCheck';
import { LaneFlag } from '@/features/gift-parcels/LaneFlag';
import { LaneStatus } from '@/features/gift-parcels/LaneStatus';
import { ROUTES } from '@/features/gift-parcels/rules';
import { seasonAt } from '@/features/gift-parcels/season';
import { GIFTS_PATH } from '@/i18n/routes';
import { cn } from '@/lib/utils';

// An illustration made with AI, labelled as one on the page: never shown as a customer's parcel or a delivery.
export const GIFT_PHOTO = 'gifts/ao-dai-gift-box.webp';
const PHOTO = { src: `/media/${GIFT_PHOTO}`, width: 1536, height: 1024, position: '62% 50%' };

/** The three destinations and what operations say of each now (season.js): one short list on a phone, three cards on a wide screen. */
function Lanes({ c, lang, state, opens }) {
  return (
    <section aria-labelledby="lanes-title" className={cn(WIDTH, 'relative z-20 pt-2 lg:pt-6')}>
      <h2 id="lanes-title" className="sr-only">{c.lanes.title}</h2>
      <ul className="grid divide-y divide-border/70 rounded-2xl border border-border/70 bg-white min-[700px]:grid-cols-3 min-[700px]:gap-3 min-[700px]:divide-y-0 min-[700px]:rounded-none min-[700px]:border-0 min-[700px]:bg-transparent">
        {ROUTES.map(id => (
          <li key={id} data-lane={id} data-state={state.lanes[id]} className="px-4 py-3 min-[700px]:rounded-2xl min-[700px]:border min-[700px]:border-border/70 min-[700px]:bg-white min-[700px]:py-4">
            <LaneStatus c={c} lang={lang} id={id} state={state} opens={opens} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** On a review copy: what happens to what is typed, and whether the lanes shown are made up. */
function ReviewNote({ c, intake, tried }) {
  return (
    <p className="rounded-lg bg-amber-50 px-3 py-1.5 text-[13px] font-semibold text-amber-800 ring-1 ring-amber-300">
      {intake ? c.previewSends : c.preview}
      {tried && ` ${c.previewLanes}`}
    </p>
  );
}

// The gift parcel page: what HMV checks, the check itself, how to pack, the scope of each destination, the questions people ask.
// For individuals: no company, no catalogue, no B2B form, no Trade Desk. `now`: the server's clock; `trial`: a review copy, with made-up
// lanes when `tried`; `intake`: HMV takes requests here; `watch`: operations can close a lane while the page is open; `illustrated`: this
// build has the page's image (next/media.ts).
export function GiftParcelsView({ lang, now, live, lanes, hint, trial, tried, intake, watch, illustrated }) {
  const state = seasonAt(now, { lanes });
  const c = giftCopy(lang, state.season);
  const opens = intake || trial;
  const sends = opens && state.taking;
  // Operations have not confirmed a lane yet; otherwise it is the site that takes nothing.
  const waiting = Object.values(state.lanes).includes('pending');
  return (
    // The wave under the photograph is Tết red in season, HMV blue for the rest of the year.
    <div data-season={state.season ? 'tet' : 'regular'} style={state.season ? { '--tone': '#b3192e' } : undefined}>
      <PhotoHero
        photo={illustrated ? PHOTO : null}
        alt={c.photoAlt}
        wave
        overlay={<span className="absolute top-3 right-4 rounded-full bg-black/55 px-2.5 py-1 text-xs text-white lg:top-6 lg:right-6">{c.photoNote}</span>}
        rest={(
          <>
            <p className={cn(LEAD, 'max-w-[540px] leading-relaxed text-ink lg:leading-[1.75]')}>{c.lead}</p>
            {!sends && <p className="max-w-[540px] text-[15px] font-semibold text-navy">{waiting ? c.lanes.notTaking : c.lanes.notOpen}</p>}
            <a href="#check" className={cn(BUTTON, 'max-lg:-order-1')}>
              {c.cta}
              <ArrowDown className="size-4" aria-hidden="true" />
            </a>
            {trial && <ReviewNote c={c} intake={intake} tried={tried} />}
          </>
        )}
      >
        <Breadcrumbs lang={lang} trail={[{ name: c.crumb, path: GIFTS_PATH }]} className="lg:mb-7" />
        <p className="text-sm font-semibold text-(--tone)">{c.eyebrow}</p>
        <h1 id="page-title" className={H1}>{c.h1}</h1>
        <p className="font-display text-[19px] font-semibold text-navy sm:text-[21px]">{c.tagline}</p>
      </PhotoHero>

      <Lanes c={c} lang={lang} state={state} opens={opens} />

      <Section id="check" title={c.check.title} text={sends ? `${c.check.text} ${c.check.reply}` : c.check.text}>
        <GiftCheck lang={lang} now={now} live={live} lanes={lanes} hint={hint} trial={trial} intake={intake} watch={watch} />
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
