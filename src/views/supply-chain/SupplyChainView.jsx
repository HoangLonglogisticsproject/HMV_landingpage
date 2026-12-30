import { ArrowRight } from 'lucide-react';
import { CtaBand, PageHero, ScopeColumns, Section, ServiceModes } from '@/components/common/PageParts';
import { BUTTON_SECONDARY, FOCUS, H3, TEXT, TEXT_LINK, WIDTH } from '@/components/common/pageClasses';
import { ecosystem } from '@/data/ecosystem/ecosystem';
import { GuideLinks } from '@/features/articles/GuideLinks';
import { PageCta } from '@/features/trade-desk/PageCta';
import { GIFTS_PATH } from '@/i18n/routes';
import pallets from '@/assets/pack3.webp';
import Image from '@/lib/image';
import { Link } from '@/lib/navigation';
import { cn } from '@/lib/utils';

const GUIDES = ['port-release-guide', 'dem-det-storage-guide', 'fob-cif-buyer-guide'];

// /supply-chain: Logistics & Supply Chain Coordination, the capability the four brands share, never a fifth brand. What is
// coordinated in a transaction, each step with who performs it and the brands it serves; what the logistics part covers and
// the service modes; the packing evidence and the guides; the general logistics inquiry. `published`: GuideLinks. `gifts`: the
// line that sends individuals to their own page, away from the B2B forms, while that page is open (src/next/pageOpen.ts).
export function SupplyChainView({ lang, published, gifts }) {
  const { labels, brands, supplyChain: c } = ecosystem(lang);
  const brandOf = id => brands.find(brand => brand.id === id);
  return (
    <>
      <PageHero lang={lang} trail={[{ name: c.name, path: c.path }]} title={c.title} lead={c.lead}>
        <PageCta cta={c.cta} source="supply_chain_hero" />
      </PageHero>

      <Section id="steps" title={c.stepsTitle} text={c.difference}>
        <ol className="flex flex-col border-b border-border">
          {c.steps.map((step, i) => (
            <li key={step.title} data-delivery={step.delivery} className="grid gap-x-10 gap-y-3 border-t border-border py-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,6fr)_minmax(0,3fr)]">
              <h3 className={cn(H3, 'flex items-start gap-3.5')}>
                <span className="grid size-9 shrink-0 place-items-center rounded-full border border-brand/35 text-[15px] text-brand">{i + 1}</span>
                <span className="pt-1.5">{step.title}</span>
              </h3>
              <div className="flex flex-col gap-1.5">
                <p className={TEXT}>{step.text}</p>
                <p className="text-[13px] font-semibold text-navy">{labels[step.delivery]}</p>
              </div>
              <ul className="flex flex-wrap content-start gap-x-4 gap-y-1.5 lg:flex-col">
                {step.brands.map(id => (
                  <li key={id} data-brand={id}>
                    <Link to={brandOf(id).path} className={cn('rounded-sm text-sm font-semibold text-(--tone-ink) underline-offset-4 hover:underline', FOCUS)}>{brandOf(id).name}</Link>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </Section>

      <Section id="scope" title={c.scope.title} text={c.scope.text} band>
        <ScopeColumns items={c.scope.items} labels={labels} />
      </Section>

      <Section id="service-modes" title={c.modes.title} text={c.modes.text}>
        <ServiceModes items={c.modes.items} note={c.modes.note} />
      </Section>

      <section id="packaging" aria-labelledby="packaging-title" className="bg-sky">
        <div className={cn(WIDTH, 'grid items-center gap-8 py-12 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-14 lg:py-16')}>
          <Image src={pallets} alt={c.packaging.photoAlt} width={1920} height={2560} sizes="(max-width: 767px) calc(100vw - 40px), 520px" loading="lazy" decoding="async" className="aspect-[4/3] w-full rounded-2xl object-cover object-[50%_72%]" />
          <div className="flex flex-col items-start gap-5">
            <h2 id="packaging-title" className={cn(H3, 'text-[24px] sm:text-[28px]')}>{c.packaging.title}</h2>
            <p className={TEXT}>{c.packaging.text}</p>
            <Link to={c.packaging.link.to} className={BUTTON_SECONDARY}>
              {c.packaging.link.label}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <GuideLinks lang={lang} ids={GUIDES} published={published} title={c.guides.title} text={c.guides.text} />

      <CtaBand title={c.closing.title} text={c.closing.text}>
        <PageCta cta={c.cta} source="supply_chain_final" />
      </CtaBand>

      {gifts && (
        <section aria-label={gifts.title} className={cn(WIDTH, 'pb-12 lg:pb-16')}>
          <p className="flex flex-wrap items-center gap-x-5 gap-y-2 border-y border-border py-5 text-[15px] text-ink-muted">
            {gifts.text}
            <Link to={`${GIFTS_PATH}?from=logistics`} className={TEXT_LINK}>
              {gifts.title}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </p>
        </section>
      )}
    </>
  );
}
