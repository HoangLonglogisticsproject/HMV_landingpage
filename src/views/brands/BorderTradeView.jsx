import { ArrowRight, Check } from 'lucide-react';
import { Freight } from '@/components/common/Freight';
import { CtaBand, ScopeColumns, Section, SectionHeading, Steps } from '@/components/common/PageParts';
import { H3, TEXT, TEXT_LINK, WIDTH } from '@/components/common/pageClasses';
import { ecosystem } from '@/data/ecosystem/ecosystem';
import { FREIGHT, FREIGHT_MARKETS, MARKETS } from '@/data/logistics/freight';
import { EXPRESS, logisticsServices } from '@/data/logistics/services';
import { PageCta } from '@/features/trade-desk/PageCta';
import { GIFTS_PATH, PARCELS_PATH } from '@/i18n/routes';
import { Link } from '@/lib/navigation';
import { cn } from '@/lib/utils';
import { Audience, BrandHero, Problems, Reasons, ServiceJsonLd } from './BrandParts';
import { brandCopy } from './brandCopy';

const STOPS = {
  en: [['Ho Chi Minh City', 'Vietnam'], ['Moc Bai', 'Border gate, Vietnam'], ['Bavet', 'Border gate, Cambodia'], ['Phnom Penh', 'Cambodia']],
  vi: [['TP. Hồ Chí Minh', 'Việt Nam'], ['Mộc Bài', 'Cửa khẩu, Việt Nam'], ['Bavet', 'Cửa khẩu, Campuchia'], ['Phnom Penh', 'Campuchia']],
};

/** The road between the two cities, with the border in its middle: the four places in order, no distance or time. */
function CorridorLine({ lang }) {
  return (
    <ol className="grid gap-0 md:grid-cols-4">
      {STOPS[lang].map(([place, note], i) => {
        const gate = i === 1 || i === 2;
        return (
          <li key={place} className="relative flex gap-4 pb-9 last:pb-0 md:flex-col md:gap-4 md:pb-0">
            {i < 3 && (
              <span
                aria-hidden="true"
                className={cn(
                  'absolute top-6 bottom-0 left-[11px] border-l-2 md:top-[11px] md:bottom-auto md:left-6 md:h-0 md:w-[calc(100%-1.5rem)] md:border-t-2 md:border-l-0',
                  i === 1 ? 'border-dashed border-(--tone)' : 'border-solid border-brand',
                )}
              />
            )}
            <span aria-hidden="true" className={cn('relative size-6 shrink-0 rounded-full border-[6px] bg-white', gate ? 'border-(--tone)' : 'border-brand')} />
            <span className="flex flex-col gap-0.5 pr-4">
              <span className="font-display text-[18px] leading-tight font-bold text-navy">{place}</span>
              <span className="text-sm text-ink-muted">{note}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** The four services, the parcels of individuals told apart from the cargo of businesses. */
function Services({ lang, gifts, parcels }) {
  const { title, items } = logisticsServices(lang, parcels);
  return (
    <Section id="services" title={title} className="gap-6 pb-0 lg:gap-8 lg:pb-0">
      <ul className="grid gap-x-8 gap-y-7 sm:grid-cols-2 xl:grid-cols-4">
        {items.filter(({ id }) => gifts || parcels || id !== EXPRESS).map(({ id, to, title: name, who, text, link }) => (
          <li key={id} data-service={id} className="flex flex-col items-start gap-1.5 border-t-2 border-brand/40 pt-4">
            <p className="text-[13px] font-semibold text-(--tone-ink)">{who}</p>
            <h3 className={H3}>{name}</h3>
            <p className={TEXT}>{text}</p>
            <Link to={to || `${parcels ? PARCELS_PATH : GIFTS_PATH}?from=logistics`} className={cn(TEXT_LINK, 'mt-auto pt-1')}>
              {link}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}

// /logistics: HMV Global Logistics, its four services first. A freight quotation by market or handover place comes first (data/logistics/freight.js has its switch), then
// its speciality, the Vietnam–Cambodia border: the crossing, where shipments get stuck and what HMV coordinates; the consolidation service
// keeps its own page and intake. How logistics serves the other brands is the shared capability (/supply-chain).
/** @param {{ lang: 'en' | 'vi', gifts?: boolean, parcels?: boolean }} props `gifts`: the gift page is open (src/next/pageOpen.ts); `parcels`: so is the page of parcels both ways, which comes before it */
export function BorderTradeView({ lang, gifts, parcels }) {
  const { brand, labels } = brandCopy(lang, 'border-trade');
  const { corridor, documents } = brand;
  const { freight } = ecosystem(lang).supplyChain;
  return (
    <div data-brand={brand.id}>
      <ServiceJsonLd brand={brand} lang={lang} areaServed={['Vietnam', 'Cambodia', ...FREIGHT_MARKETS.map(id => MARKETS[id].en)]} />
      <BrandHero lang={lang} brand={brand}>
        <div className="flex flex-wrap gap-3">
          <PageCta cta={brand.cta} source="border_trade_hero" />
          <PageCta cta={brand.secondaryCta} source="border_trade_hero" secondary />
        </div>
      </BrandHero>

      <Services lang={lang} gifts={gifts} parcels={parcels} />

      {FREIGHT.on && <Freight lang={lang} c={freight} from="logistics" />}

      <Section id="cross-border" title={corridor.title} band>
        <p className="-mt-4 font-display text-[17px] font-semibold text-(--tone-ink)">{corridor.tagline}</p>
        <CorridorLine lang={lang} />
        <p className={cn(TEXT, 'max-w-[760px]')}>{corridor.text}</p>
        <p className="flex flex-wrap gap-x-8 gap-y-3">
          {[corridor.link, corridor.transit].map(({ to, label }) => (
            <Link key={to} to={to} className={TEXT_LINK}>
              {label}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          ))}
        </p>
      </Section>

      <Problems problems={brand.problems} />

      <Section id="scope" title={brand.scope.title} text={brand.scope.text} className="pt-0 lg:pt-0">
        <ScopeColumns items={brand.scope.items} labels={labels} />
      </Section>

      <Section id="process" title={brand.process.title} band>
        <Steps steps={brand.process.steps} />
      </Section>

      <section id="documents" aria-labelledby="documents-title">
        <div className={cn(WIDTH, 'grid gap-8 py-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14 lg:py-16')}>
          <div className="flex flex-col gap-4">
            <SectionHeading id="documents-title" title={documents.title} text={documents.text} />
            <Link to={documents.link.to} className={TEXT_LINK}>
              {documents.link.label}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
          <ul className="flex flex-col divide-y divide-border rounded-2xl border border-border bg-white px-6">
            {documents.items.map(text => (
              <li key={text} className="flex gap-3 py-4 text-[15px] leading-relaxed text-ink">
                <Check className="mt-1 size-4 shrink-0 text-(--tone-ink)" aria-hidden="true" />
                {text}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <Audience audience={brand.audience} className="pt-0 lg:pt-0" />
      <Reasons why={brand.why} band />

      <CtaBand title={brand.closing.title} text={brand.closing.text}>
        <PageCta cta={brand.cta} source="border_trade_final" />
        <PageCta cta={brand.secondaryCta} source="border_trade_final" secondary />
      </CtaBand>

    </div>
  );
}
