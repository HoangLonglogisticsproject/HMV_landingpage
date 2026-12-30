import { ArrowRight, Check } from 'lucide-react';
import { Section } from '@/components/common/PageParts';
import { BUTTON, CARD, FOCUS, H3, TEXT, TEXT_LINK } from '@/components/common/pageClasses';
import { FREIGHT_MARKETS, MARKETS, quotePath } from '@/data/logistics/freight';
import palletisedCargo from '@/assets/logistic/package.webp';
import containerDepot from '@/assets/logistic/logis3.webp';
import xrayScanning from '@/assets/logistic/car.webp';
import Image from '@/lib/image';
import { Link } from '@/lib/navigation';
import { cn } from '@/lib/utils';

/** The photograph of each handover point, by what it takes: HMV's own, their captions in the copy. */
const PHOTOS = {
  sea: { image: containerDepot, width: 1280, height: 1280, position: '50% 45%' },
  air: { image: palletisedCargo, width: 1920, height: 2560, position: '50% 72%' },
  transit: { image: xrayScanning, width: 960, height: 1280, position: '50% 50%' },
};
const [FOCUS_MARKET, ...OTHERS] = FREIGHT_MARKETS;

/**
 * What a customer with a shipment looks for first: their market, or the port, airport or border it goes through, each one step from the
 * request form opened with that choice. HMV's strongest lane comes first, with what a quotation needs. `from`: the page it is on.
 */
export function Freight({ lang, c, from }) {
  const { focus } = c;
  return (
    <Section id="freight" title={c.title} text={c.text}>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
        <div className={cn(CARD, 'flex flex-col items-start gap-4 border-brand/40 bg-sky p-6 sm:p-7')}>
          <h3 className={cn(H3, 'flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[24px] sm:text-[28px]')}>
            {MARKETS[FOCUS_MARKET][lang]}
            <span className="rounded-full bg-white px-3 py-1 font-sans text-[13px] leading-tight font-semibold text-brand">{focus.badge}</span>
          </h3>
          <p className={TEXT}>{focus.text}</p>
          <ul className="grid gap-2">
            {focus.ready.map(text => (
              <li key={text} className="flex gap-2.5 text-[15px] leading-relaxed text-ink">
                <Check className="mt-1 size-4 shrink-0 text-brand" aria-hidden="true" />
                {text}
              </li>
            ))}
          </ul>
          <Link to={quotePath({ market: FOCUS_MARKET, from })} className={cn(BUTTON, 'mt-1')}>
            {focus.cta}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
        <div className={cn(CARD, 'flex flex-col gap-3 p-6 sm:p-7')}>
          <h3 className={H3}>{c.markets}</h3>
          <ul className="grid grid-cols-2 gap-x-6">
            {[...OTHERS, 'other'].map(market => (
              <li key={market} className="border-b border-border">
                <Link to={quotePath({ market, from })} className={cn('group flex min-h-12 items-center justify-between gap-2 rounded-sm text-[15px] font-semibold text-navy hover:text-brand', FOCUS)}>
                  {MARKETS[market][lang]}
                  <ArrowRight className="size-4 shrink-0 text-brand" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <ul className="grid gap-5 md:grid-cols-3">
        {c.hubs.map(({ need, title, text, caption, cta }) => {
          const { image, width, height, position } = PHOTOS[need];
          return (
            <li key={need} className={cn(CARD, 'flex flex-col overflow-hidden')}>
              <figure className="relative">
                <Image src={image} alt="" width={width} height={height} sizes="(max-width: 767px) calc(100vw - 40px), 380px" quality={50} loading="lazy" decoding="async" className="aspect-[5/3] w-full object-cover" style={{ objectPosition: position }} />
                <figcaption className="absolute inset-x-0 bottom-0 bg-white/85 px-4 py-1.5 text-[12.5px] leading-snug text-ink">{caption}</figcaption>
              </figure>
              <div className="flex flex-1 flex-col items-start gap-2 p-5 sm:p-6">
                <h3 className={H3}>{title}</h3>
                <p className={cn(TEXT, 'mb-2')}>{text}</p>
                <Link to={quotePath({ need, from })} className={cn(TEXT_LINK, 'mt-auto')}>
                  {cta}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="max-w-[860px] text-sm leading-relaxed text-ink-muted">{c.note}</p>
    </Section>
  );
}
