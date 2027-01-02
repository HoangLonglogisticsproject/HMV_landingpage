import { ArrowRight, Factory, FileSignature, PackageCheck, Sprout, Users } from 'lucide-react';
import { BrandCard } from '@/components/common/BrandCard';
import { CtaBand, Section, SectionHeading } from '@/components/common/PageParts';
import { PhotoHero } from '@/components/common/PhotoHero';
import { TradeMap } from '@/components/common/TradeMap';
import { BUTTON, BUTTON_SECONDARY, FOCUS, H1, H3, LEAD, TEXT, TEXT_LINK, WIDTH } from '@/components/common/pageClasses';
import { StatusBadge } from '@/components/common/StatusBadge';
import container from '@/assets/container1.webp';
import ocean from '@/assets/hmv-macro-ocean.webp';
import { acrossPillars } from '@/data/articles/insights';
import { corridorPath } from '@/data/ecosystem/architecture';
import { ecosystem } from '@/data/ecosystem/ecosystem';
import { homeCopy } from '@/data/home';
import { FREIGHT, quotePath } from '@/data/logistics/freight';
import { ArticleGrid } from '@/features/articles/ArticleGrid';
import Image from '@/lib/image';
import { PARCELS_PATH } from '@/i18n/routes';
import { Link } from '@/lib/navigation';
import { assetSrc, cn } from '@/lib/utils';

// HMV Insights articles on the homepage.
const LATEST_ARTICLES = 3;
const OCEAN = { src: assetSrc(ocean), width: 2400, height: 1729, position: '38% 50%' };
const STEP_ICONS = { source: Sprout, suppliers: Users, production: Factory, trade: FileSignature, delivery: PackageCheck };

/** Trade lines over the sea: a few arcs and their nodes. Decorative. */
function TradeArcs() {
  return (
    <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true" className="absolute inset-0 size-full text-white">
      <g stroke="currentColor" strokeLinecap="round">
        <path d="M120 420Q330 90 760 150" strokeWidth="1.6" opacity="0.85" />
        <path d="M250 510Q480 210 800 290" strokeWidth="1.2" opacity="0.6" />
        <path d="M330 130Q560 20 800 80" strokeWidth="1.2" opacity="0.5" />
        <path d="M330 130Q400 330 640 470" strokeWidth="1" strokeDasharray="2 7" opacity="0.7" />
      </g>
      {[[330, 130, 5], [522, 149, 6], [676, 142, 4], [558, 287, 5], [640, 470, 5]].map(([x, y, r]) => (
        <g key={x} fill="currentColor">
          <circle cx={x} cy={y} r={r * 2.6} opacity="0.22" />
          <circle cx={x} cy={y} r={r} />
        </g>
      ))}
    </svg>
  );
}

function Hero({ hero, below, parcels }) {
  return (
    <PhotoHero photo={OCEAN} alt={hero.photoAlt} overlay={<TradeArcs />} below={below} className="gap-6 pt-12 sm:pt-16 lg:w-[50%] lg:pt-24 lg:pb-28 xl:pt-28 xl:pb-32">
      <h1 id="page-title" className={cn(H1, 'text-[46px] leading-[1.02] sm:text-[64px] xl:text-[76px]')}>
        HMV Global{' '}
        <span className="mt-4 block text-[27px] leading-[1.2] font-medium sm:text-[36px] xl:text-[42px]">{hero.statement}</span>
      </h1>
      <p className={cn(LEAD, 'max-w-[540px] text-ink')}>{hero.lead}</p>
      <div className="flex flex-wrap gap-3">
        <a href="#services" className={BUTTON}>
          {hero.brands}
          <ArrowRight className="size-4" aria-hidden="true" />
        </a>
        <Link to="/about" className={BUTTON_SECONDARY}>{hero.about}</Link>
      </div>
      {/* One under the other at every width: beside the first, the second would lie on the photograph. */}
      <div className="grid justify-items-start">
        {[FREIGHT.on && [quotePath({ from: 'home' }), hero.quote], parcels && [`${PARCELS_PATH}?from=home_hero`, hero.parcels]].filter(Boolean).map(([to, label]) => (
          <Link key={to} to={to} className={cn(TEXT_LINK, 'min-h-11 text-[17px]')}>
            {label}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        ))}
      </div>
    </PhotoHero>
  );
}

function Ecosystem({ copy: c }) {
  return (
    <section id="ecosystem" aria-labelledby="ecosystem-title">
      <div className={cn(WIDTH, 'grid gap-x-16 gap-y-10 py-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:py-20')}>
        <div className="flex flex-col items-start gap-6">
          <SectionHeading id="ecosystem-title" title={c.title} text={c.text} />
          <Link to="/ecosystem" className={TEXT_LINK}>
            {c.link}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
        <dl className="flex flex-col divide-y divide-border border-y border-border">
          {c.points.map(({ title, text }) => (
            <div key={title} className="grid gap-x-8 gap-y-1.5 py-6 sm:grid-cols-[9.5rem_minmax(0,1fr)]">
              <dt className="font-display text-[19px] font-bold text-brand">{title}</dt>
              <dd className={cn(TEXT, 'text-[16px]')}>{text}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/** The five steps on one line, joined by arrows, and the capability behind them on a card at the end. */
function Process({ copy: c, supplyChain }) {
  return (
    <Section id="process" title={c.title} text={c.text}>
      <div className="grid items-center gap-x-12 gap-y-10 xl:grid-cols-[minmax(0,1fr)_330px]">
        <ol className="grid gap-y-7 md:grid-cols-5 md:gap-x-5">
          {c.steps.map(({ icon, title, text }, i) => {
            const Icon = STEP_ICONS[icon];
            return (
              <li key={title} className="relative flex gap-4 md:flex-col md:items-center md:text-center">
                {i > 0 && <ArrowRight className="absolute top-6 -left-5 size-5 text-brand/60 max-md:hidden" aria-hidden="true" />}
                <span className="grid size-16 shrink-0 place-items-center rounded-full border border-brand/20 bg-sky text-brand">
                  <Icon className="size-7" strokeWidth={1.7} aria-hidden="true" />
                </span>
                <div className="flex flex-col gap-1.5">
                  <h3 className={H3}>{title}</h3>
                  <p className="text-sm leading-relaxed text-ink-muted">{text}</p>
                </div>
              </li>
            );
          })}
        </ol>
        <div className="overflow-hidden rounded-[22px] bg-[linear-gradient(to_bottom,var(--sky),var(--sky-deep))]">
          <Image
            src={assetSrc(container)}
            alt={c.card.photoAlt}
            width={960}
            height={1280}
            sizes="(max-width: 1279px) 100vw, 330px"
            loading="lazy"
            decoding="async"
            className="aspect-[2/1] w-full object-cover object-[50%_24%] [mask-image:linear-gradient(#000_45%,transparent)] sm:aspect-[3/1] xl:aspect-[2/1]"
          />
          <div className="flex flex-col items-start gap-4 px-7 pt-3 pb-7">
            <h3 className={cn(H3, 'text-[21px] leading-snug')}>{c.card.title}</h3>
            <p className={TEXT}>{supplyChain.summary}</p>
            <Link to={supplyChain.path} className={TEXT_LINK}>
              {c.card.link}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </Section>
  );
}

function Network({ copy: c, corridors, labels, lang }) {
  return (
    <section id="network" aria-labelledby="network-title" className="overflow-hidden bg-sky">
      <div className={cn(WIDTH, 'grid items-center gap-x-12 gap-y-8 py-14 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:py-20')}>
        <div className="flex flex-col gap-7">
          <SectionHeading id="network-title" title={c.title} text={c.text} />
          <ul className="flex flex-col divide-y divide-sky-deep border-y border-sky-deep">
            {corridors.map(corridor => (
              <li key={corridor.id}>
                <Link to={corridorPath(corridor.id)} className={cn('group flex items-center gap-3 rounded-md py-4', FOCUS)}>
                  <span className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                    <span className="text-[16px] font-semibold text-navy group-hover:text-brand">{corridor.route}</span>
                    {corridor.status && <StatusBadge>{labels.proposed}</StatusBadge>}
                  </span>
                  <ArrowRight className="ml-auto size-4 shrink-0 text-brand" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
          <Link to="/corridors" className={TEXT_LINK}>
            {c.link}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
          <p className="flex flex-wrap gap-x-3 gap-y-1 text-sm leading-relaxed text-ink-muted">
            {c.languages}
            <a href="/zh-cn/cassava-chips" hrefLang="zh-CN" lang="zh-CN" className="font-semibold text-brand underline underline-offset-4">简体中文</a>
            <a href="/ko/tapioca-chips" hrefLang="ko" lang="ko" className="font-semibold text-brand underline underline-offset-4">한국어</a>
          </p>
        </div>
        <TradeMap lang={lang} className="lg:-mr-10" />
      </div>
    </section>
  );
}

// The home page: the parent brand HMV Global, in the order a new visitor asks: what HMV Global is (the hero), how its parts
// belong together, the four brands and what each is for, how a trade runs through them, where HMV works, what it knows, and
// how to start. It names no product and carries no form: those belong to the brands (HMV Global AgriTrade has the Quick RFQ).
// `articles`: the HMV Insights list state (src/next/content.ts). `event`: puts the season's campaign above the hero
// (src/next/homeEvent.tsx), whose photograph then waits (`below`); the hero alone for most of the year. `parcels`: the page of personal parcels is
// open (src/next/pageOpen.ts): the hero leads to it in every season.
export function HomeView({ lang, articles, parcels = false, event = hero => hero(false) }) {
  const c = homeCopy(lang);
  const { brands, labels, corridors, supplyChain } = ecosystem(lang);
  return (
    <>
      {event(below => <Hero hero={c.hero} below={below} parcels={parcels} />)}
      <Ecosystem copy={c.ecosystem} />
      <Section id="services" title={c.services.title} text={c.services.text} band>
        <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {brands.map(brand => <BrandCard key={brand.id} brand={brand} lang={lang} proposed={labels.proposed} />)}
        </ul>
        {FREIGHT.on && (
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[16px] text-ink">
            {c.services.freight}
            <Link to="/logistics#freight" className={TEXT_LINK}>
              {c.services.freightLink}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </p>
        )}
      </Section>
      <Process copy={c.process} supplyChain={supplyChain} />
      <Network copy={c.network} corridors={corridors} labels={labels} lang={lang} />
      <Section id="insights" title={c.insights.title} text={c.insights.text}>
        <ArticleGrid state={acrossPillars(articles, LATEST_ARTICLES)} lang={lang} label="pillar" />
        <div className="flex flex-wrap gap-x-8 gap-y-3">
          <Link to="/insights" className={TEXT_LINK}>
            {c.insights.all}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
          <Link to="/activities" className={TEXT_LINK}>
            {c.insights.activities}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </Section>
      {/* The id: links shared while the quotation form was on the homepage (/#initiate-trade) land on the way to start. */}
      <CtaBand id="initiate-trade" title={c.partnership.title} text={c.partnership.text}>
        <Link to="/contact" className={BUTTON}>
          {c.partnership.contact}
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
        <Link to="/ecosystem#network" className={BUTTON_SECONDARY}>{c.partnership.model}</Link>
      </CtaBand>
    </>
  );
}
