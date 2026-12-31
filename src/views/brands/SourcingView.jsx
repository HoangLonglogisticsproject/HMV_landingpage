import { ArrowUpRight } from 'lucide-react';
import { CtaBand, ScopeColumns, Section, SectionHeading } from '@/components/common/PageParts';
import { BUTTON_SECONDARY, H3, TEXT, TEXT_LINK, WIDTH } from '@/components/common/pageClasses';
import { photos } from '@/data/hmv';
import { GuideLinks } from '@/features/articles/GuideLinks';
import { PageCta } from '@/features/trade-desk/PageCta';
import { SOURCING_CATEGORIES } from '@/features/trade-desk/rules';
import Image from '@/lib/image';
import { Link } from '@/lib/navigation';
import { cn } from '@/lib/utils';
import { Audience, BrandHero, Problems, Reasons, ServiceJsonLd } from './BrandParts';
import { brandCopy } from './brandCopy';

const GUIDES = ['supplier-quotation-guide', 'supply-agreement-guide', 'fob-cif-buyer-guide'];

/** The product groups a sourcing request can name (the Trade Desk's own list), and where agricultural buyers go instead. */
function ProductGroups({ categories, lang }) {
  return (
    <Section id="product-groups" title={categories.title} text={categories.text} band>
      <ul className="flex flex-wrap gap-2.5">
        {Object.entries(SOURCING_CATEGORIES).map(([id, name]) => (
          <li key={id} className="rounded-full border border-(--tone)/45 bg-white px-5 py-2.5 text-[15px] font-semibold text-(--tone-ink)">{name[lang]}</li>
        ))}
      </ul>
      <p className={cn(TEXT, 'max-w-[760px]')}>
        {categories.agri}{' '}
        <Link to={categories.link.to} className={cn(TEXT_LINK, 'inline')}>{categories.link.label}</Link>
      </p>
    </Section>
  );
}

/**
 * The trade step by step: what HMV does, what the buyer brings and the intended result. A table on a wide screen; on a
 * narrow one each step is a block with its three parts labelled.
 */
function TradeSteps({ process }) {
  const { labels } = process;
  const columns = ['hmv', 'buyer', 'output'];
  return (
    <Section id="process" title={process.title} text={process.text}>
      <div role="table" aria-labelledby="process-title" className="flex flex-col">
        <div role="row" className="hidden gap-x-8 border-b-2 border-(--tone)/60 pb-3 text-sm font-semibold text-(--tone-ink) lg:grid lg:grid-cols-[minmax(0,1.1fr)_repeat(3,minmax(0,1fr))]">
          <span role="columnheader"><span className="sr-only">{process.title}</span></span>
          {columns.map(key => <span key={key} role="columnheader">{labels[key]}</span>)}
        </div>
        {process.steps.map((step, i) => (
          <div key={step.title} role="row" className="grid gap-x-8 gap-y-3 border-b border-border py-6 lg:grid-cols-[minmax(0,1.1fr)_repeat(3,minmax(0,1fr))]">
            <div role="rowheader" className="flex items-start gap-3.5">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-(--tone-wash) font-display text-[15px] font-bold text-(--tone-ink)">{i + 1}</span>
              <h3 className={cn(H3, 'pt-1.5')}>{step.title}</h3>
            </div>
            {columns.map(key => (
              <p key={key} role="cell" className={cn(TEXT, 'max-lg:pl-[50px]', key === 'output' && 'font-medium text-ink')}>
                <span className="block text-[13px] font-semibold text-(--tone-ink) lg:hidden">{labels[key]}</span>
                {step[key]}
              </p>
            ))}
          </div>
        ))}
      </div>
    </Section>
  );
}

/**
 * Direct negotiation in Chinese, with the existing Simplified Chinese procurement page (a page-scoped locale: a plain link,
 * never localized into /vi). No client, office or contract in China is stated.
 */
function ChineseNegotiation({ chinese }) {
  return (
    <section id="chinese" aria-labelledby="chinese-title" className="bg-(--tone-wash)">
      <div className={cn(WIDTH, 'grid items-center gap-8 py-12 md:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:gap-16 lg:py-16')}>
        <div className="flex flex-col gap-5">
          <SectionHeading id="chinese-title" title={chinese.title} text={chinese.text} />
          <a href="/zh-cn/cassava-chips" hrefLang="zh-CN" className={TEXT_LINK}>
            {chinese.link}
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </a>
        </div>
        <figure className="flex flex-col gap-2">
          <Image src={photos.discussion} alt={chinese.photoAlt} width={900} height={1600} sizes="(max-width: 767px) calc(100vw - 40px), 400px" loading="lazy" decoding="async" className="aspect-[4/3] w-full rounded-2xl object-cover object-[50%_66%] md:aspect-[4/5]" />
          <figcaption className="text-[13px] text-ink-muted">{chinese.caption}</figcaption>
        </figure>
      </div>
    </section>
  );
}

// /trade-solutions: HMV Global Sourcing, global sourcing and B2B trade support across product groups (agriculture is HMV Global AgriTrade's).
// Who asks, what can be asked for and the trade step by step, with who does what; every request goes to the Trade Desk's
// sourcing path. `published`: GuideLinks.
export function SourcingView({ lang, published }) {
  const { brand, labels } = brandCopy(lang, 'sourcing');
  return (
    <div data-brand={brand.id}>
      <ServiceJsonLd brand={brand} lang={lang} />
      <BrandHero lang={lang} brand={brand}>
        <div className="flex flex-wrap gap-3">
          <PageCta cta={brand.cta} source="sourcing_hero" />
          <a href="#process" className={BUTTON_SECONDARY}>{brand.process.title}</a>
        </div>
      </BrandHero>
      <Audience audience={brand.audience} />
      <ProductGroups categories={brand.categories} lang={lang} />
      <Problems problems={brand.problems} />
      <ChineseNegotiation chinese={brand.chinese} />
      <TradeSteps process={brand.process} />
      <Section id="scope" title={brand.scope.title} text={brand.scope.text} className="pt-0 lg:pt-0">
        <ScopeColumns items={brand.scope.items} labels={labels} />
      </Section>
      <Reasons why={brand.why} band />
      <GuideLinks lang={lang} ids={GUIDES} published={published} title={brand.guides.title} text={brand.guides.text} />
      <CtaBand title={brand.closing.title} text={brand.closing.text}>
        <PageCta cta={brand.cta} source="sourcing_final" />
      </CtaBand>
    </div>
  );
}
