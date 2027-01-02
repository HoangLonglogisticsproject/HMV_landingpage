import { ArrowDown } from 'lucide-react';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { CtaBand, Section, Steps } from '@/components/common/PageParts';
import { PhotoHero } from '@/components/common/PhotoHero';
import { BUTTON, BUTTON_SECONDARY, FOCUS, H1, H3, LEAD, TEXT, TEXT_LINK, WIDTH } from '@/components/common/pageClasses';
import { architecture } from '@/data/ecosystem/architecture';
import { expressDestinations, expressWords } from '@/data/logistics/expressDestinations';
import { campaignTitle, requestWords } from '@/data/logistics/giftCampaign';
import { giftCopy } from '@/data/logistics/giftParcels';
import { DestinationChoice } from '@/features/gift-parcels/DestinationChoice';
import { ExpressDestinations } from '@/features/gift-parcels/ExpressDestinations';
import { GiftCheck } from '@/features/gift-parcels/GiftCheck';
import { GiftInquiry } from '@/features/gift-parcels/GiftInquiry';
import { Headline } from '@/features/gift-parcels/Headline';
import { LaneFlag } from '@/features/gift-parcels/LaneFlag';
import { ParcelsLink } from '@/features/gift-parcels/ParcelsLink';
import { CHECKED } from '@/features/gift-parcels/rules';
import { namedOf, requestOf, seasonAt } from '@/features/gift-parcels/season';
import { GIFTS_PATH, STATUS_PATH } from '@/i18n/routes';
import { Link } from '@/lib/navigation';
import { cn } from '@/lib/utils';

/** On a review copy: what happens to what is typed, and whether the lanes shown are made up. */
function ReviewNote({ c, intake, tried }) {
  return (
    <p className="rounded-lg bg-amber-50 px-3 py-1.5 text-[13px] font-semibold text-amber-800 ring-1 ring-amber-300">
      {intake ? c.previewSends : c.preview}
      {tried && ` ${c.previewLanes}`}
    </p>
  );
}

// The gift parcel page, for who knows what they want and for who does not: the short request right under the hero, with what follows it; then
// what can go, how to pack, the check of each item for the two lanes HMV has rules for, the conditions of each destination, where a parcel
// already handed over is, the questions people ask. For individuals: no company, no catalogue, no B2B form, no Trade Desk. `now`: the
// server's clock; `trial`: a review copy, with made-up lanes when `tried`; `intake`: HMV takes requests here; `watch`: operations can close a
// lane while the page is open; `photo`: the season's or the year's, when this build has it (next/gifts.tsx); `parcels`: a parcel can be
// registered on a page of its own (features/parcels), for who does not need advice.
export function GiftParcelsView({ lang, now, live, lanes, hint, trial, tried, intake, watch, photo, parcels = false }) {
  const state = seasonAt(now, { lanes });
  const c = giftCopy(lang, state.season, namedOf(state, lanes));
  const next = requestWords(lang).next;
  const brand = architecture(lang).brands.find(({ id }) => id === 'border-trade');
  const opens = intake || trial;
  const sends = opens && state.taking;
  const express = expressWords(lang);
  // The check of each item is for the countries HMV has conditions for: a link to another is answered by the short request.
  const checked = { ...hint, route: CHECKED.includes(hint.route) ? hint.route : '' };
  // The check of each item is of use to send while one of those lanes takes a request.
  const checks = opens && CHECKED.some(id => requestOf(state, id) === 'lane');
  // Operations have not confirmed a lane yet; otherwise it is the site that takes nothing.
  const waiting = CHECKED.some(id => state.lanes[id] === 'pending');
  return (
    // The wave under the photograph is Tết red in season, HMV blue for the rest of the year.
    <div data-season={state.season ? 'tet' : 'regular'} style={state.season ? { '--tone': '#b3192e' } : undefined}>
      <PhotoHero
        photo={photo}
        quality={75}
        alt={c.photoAlt}
        wave
        overlay={<span className="absolute top-3 right-4 rounded-full bg-white/85 px-2.5 py-1 text-xs font-medium text-navy lg:top-6 lg:right-6">{c.photoNote}</span>}
        rest={(
          <>
            <p className={cn(LEAD, 'max-w-[540px] leading-relaxed text-ink lg:leading-[1.7]')}>{c.lead}</p>
            {!sends && <p className="max-w-[540px] text-[15px] font-semibold text-navy">{waiting ? c.lanes.notTaking : c.lanes.notOpen}</p>}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-1 max-lg:-order-1">
              <a href="#request" className={cn(BUTTON, state.season && 'bg-[#b3192e] hover:bg-[#8f1225]')}>
                {c.cta}
                <ArrowDown className="size-4" aria-hidden="true" />
              </a>
              <a href="#gifts" className={cn(TEXT_LINK, 'min-h-11')}>{c.what}</a>
            </div>
            {trial && <ReviewNote c={c} intake={intake} tried={tried} />}
          </>
        )}
      >
        <Breadcrumbs lang={lang} trail={[{ name: brand.name, path: brand.path }, { name: c.crumb, path: GIFTS_PATH }]} wrap className="lg:mb-5" />
        <p className="text-sm font-semibold text-(--tone)">{c.eyebrow}</p>
        {/* In season the campaign's headline is what is read first, as on the homepage; the page's own title says what the page is. */}
        <h1 id="page-title" className={cn(H1, state.season && 'text-[20px] sm:text-[24px] xl:text-[26px]')}>{c.h1}</h1>
        {state.season
          ? <p><Headline lines={campaignTitle(lang, true)} className="text-[clamp(36px,10.6vw,52px)] leading-[1.12] lg:text-[54px] xl:text-[64px]" /></p>
          : <p className="font-display text-[19px] font-semibold text-navy sm:text-[21px]">{c.tagline}</p>}
      </PhotoHero>

      <DestinationChoice>
      <Section id="request" title={c.request.title} text={c.request.text}>
        <div className="grid items-start gap-x-12 gap-y-8 min-[1100px]:grid-cols-[minmax(0,7fr)_minmax(0,4fr)]">
          <GiftInquiry lang={lang} now={now} live={live} lanes={lanes} hint={hint} trial={trial} intake={intake} />
          <aside aria-labelledby="next-title" className="grid gap-5 min-[1100px]:sticky min-[1100px]:top-28 min-[1100px]:pt-4">
            <h3 id="next-title" className={cn(H3, 'text-[20px]')}>{next.title}</h3>
            <ol className="grid gap-5">
              {next.steps.map(({ title, text }, i) => (
                <li key={title} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3">
                  <span aria-hidden="true" className="font-display text-[22px] leading-none font-bold text-(--tone)">{i + 1}</span>
                  <span className="grid gap-0.5"><strong className="text-[15.5px] font-bold text-navy">{title}</strong><span className="text-[14.5px] leading-relaxed text-ink-muted">{text}</span></span>
                </li>
              ))}
            </ol>
            {parcels && (
              <p className="grid gap-1 border-t border-border pt-4 text-[14.5px] text-ink">
                {c.request.self.title}
                <ParcelsLink className={cn(TEXT_LINK, 'min-h-11')}>{c.request.self.link}</ParcelsLink>
              </p>
            )}
          </aside>
        </div>
      </Section>

      <Section id="countries" title={express.title} text={express.text} className="pt-0 lg:pt-0">
        <ExpressDestinations lang={lang} state={state} />
      </Section>
      </DestinationChoice>

      <Section id="gifts" title={c.gifts.title} text={c.gifts.text} band>
        <dl className="grid gap-x-12 min-[800px]:grid-cols-2">
          {c.gifts.items.map(({ title, text }) => (
            <div key={title} className="grid content-start gap-1 border-t border-sky-deep py-5">
              <dt className={H3}>{title}</dt>
              <dd className={TEXT}>{text}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section id="packing" title={c.packing.title}>
        <Steps steps={c.packing.steps} />
      </Section>

      <section aria-label={c.check.title} className={cn(WIDTH, 'pb-12 lg:pb-16')}>
        <details className="group rounded-2xl border border-border bg-white">
          <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 focus-visible:outline-2 focus-visible:outline-brand sm:px-7 [&::-webkit-details-marker]:hidden">
            <span className="grid gap-1">
              <span className={cn(H3, 'text-[18px]')}>{c.check.title}</span>
              <span className={TEXT}>{c.check.text}</span>
            </span>
            <ArrowDown className="size-5 shrink-0 text-brand transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
          </summary>
          {/* The address of links shared before 2027 (#check): a browser opens the block that holds it. */}
          <div id="check" className="scroll-mt-28 px-3 pb-5 sm:px-7 sm:pb-7">
            <p className={cn(TEXT, 'px-2 pb-5 sm:px-0')}>{checks ? c.check.reply : c.check.prepare}</p>
            <GiftCheck lang={lang} now={now} live={live} lanes={lanes} hint={checked} trial={trial} intake={intake} watch={watch} />
          </div>
        </details>
      </section>

      <Section id="destinations" title={c.routes.title} text={c.routes.text} className="pt-0 lg:pt-0">
        <ul className="grid gap-x-8 gap-y-8 min-[800px]:grid-cols-3">
          {CHECKED.map(id => (
            <li key={id} className="flex flex-col gap-2 border-t-2 border-border pt-4">
              <h3 className={cn(H3, 'flex items-center gap-2.5')}><LaneFlag id={id} className="w-6" />{c.lanes.names[id]}</h3>
              <p className={TEXT}>{c.routes[id]}</p>
            </li>
          ))}
          <li className="flex flex-col gap-2 border-t-2 border-border pt-4">
            <h3 className={H3}>{c.routes.otherTitle}</h3>
            <p className={TEXT}>{c.routes.other}</p>
          </li>
        </ul>
        <div className="grid gap-3">
          <h3 className={H3}>{express.rules}</h3>
          <ul className="grid gap-x-8 sm:grid-cols-2 min-[1000px]:grid-cols-3">
            {expressDestinations(lang).map(({ id, name, rules }) => (
              <li key={id} className="border-b border-border">
                <a href={rules.url} target="_blank" rel="noopener noreferrer" className={cn('flex min-h-12 items-center gap-2.5 rounded-sm text-[14.5px] text-navy hover:text-brand', FOCUS)}>
                  <LaneFlag id={id} className="w-5" />
                  <span><strong className="font-semibold">{name}</strong>: {rules.authority}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <Section id="parcel-status" title={c.status.title} text={c.status.text} band className="gap-5 lg:gap-6 lg:py-12">
        <Link to={STATUS_PATH} className={cn(BUTTON_SECONDARY, 'justify-self-start self-start')}>{c.status.link}</Link>
      </Section>

      <Section id="faq" title={c.faq.title}>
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
        <a href="#request" className={BUTTON}>{c.cta}</a>
      </CtaBand>
    </div>
  );
}
