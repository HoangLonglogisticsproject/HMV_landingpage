import { ArrowRight } from 'lucide-react';
import { BrandIcon, BrandName } from '@/components/common/BrandMark';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { CtaBand, LegalNote, PointColumns, Section, SectionHeading } from '@/components/common/PageParts';
import { FOCUS, H1, H3, HERO_SKY, LEAD, TEXT, TEXT_LINK, WIDTH } from '@/components/common/pageClasses';
import { StatusBadge } from '@/components/common/StatusBadge';
import logo from '@/assets/logohmv.webp';
import { corridorPath } from '@/data/ecosystem/architecture';
import { ecosystem } from '@/data/ecosystem/ecosystem';
import { IntentCtas } from '@/features/trade-desk/PageCta';
import Image from '@/lib/image';
import { Link } from '@/lib/navigation';
import { cn } from '@/lib/utils';

// Where each brand sits on the orbit around the official mark, in the brands' order: clockwise from the upper left.
const ORBIT = ['left-0 top-[7%]', 'right-0 top-[7%]', 'right-0 bottom-[7%]', 'left-0 bottom-[7%]'];

/** The architecture in one figure: HMV Global's own logo at the centre, its four brands on one orbit, each to its page. */
function BrandOrbit({ brands, label, proposed }) {
  return (
    <figure aria-label={label} className="relative w-full max-w-[560px] self-center justify-self-center sm:aspect-[56/50]">
      <svg viewBox="0 0 560 500" fill="none" aria-hidden="true" className="absolute inset-0 size-full text-brand max-sm:hidden">
        <ellipse cx="280" cy="250" rx="232" ry="196" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1.5" />
        <ellipse cx="280" cy="250" rx="232" ry="118" stroke="currentColor" strokeOpacity="0.2" strokeWidth="1.2" transform="rotate(-24 280 250)" />
        <circle cx="280" cy="250" r="112" fill="#fff" stroke="currentColor" strokeOpacity="0.18" />
      </svg>
      <Image src={logo} alt="HMV Global" width={1536} height={1024} sizes="180px" loading="eager" className="mx-auto h-[104px] w-auto object-contain sm:absolute sm:top-1/2 sm:left-1/2 sm:h-[120px] sm:-translate-1/2" />
      <ul className="mt-5 grid grid-cols-2 gap-3 sm:contents">
        {brands.map((brand, i) => (
          <li key={brand.id} data-brand={brand.id} className={cn('sm:absolute sm:w-[196px]', ORBIT[i])}>
            <Link to={brand.path} className={cn('group flex h-full flex-col items-center gap-2 rounded-2xl border border-(--tone)/40 bg-white px-3 py-4 text-center shadow-[0_16px_34px_-24px_rgb(0_41_123/.45)] transition-colors hover:border-(--tone) hover:bg-(--tone-wash)', FOCUS)}>
              <BrandIcon id={brand.id} className="size-11" />
              <span className="font-display text-[15px] leading-tight font-bold"><BrandName name={brand.name} /></span>
              {brand.status && <StatusBadge>{proposed}</StatusBadge>}
            </Link>
          </li>
        ))}
      </ul>
    </figure>
  );
}

/** Which part of a request each brand takes: three typical requests, each with the brands (or the shared capability) it needs. */
function WorkingTogether({ together, brandOf, supplyChain, proposed }) {
  return (
    <ul className="flex flex-col border-b border-border">
      {together.items.map(({ need, status, parts }) => (
        <li key={need} className="grid gap-x-12 gap-y-5 border-t border-border py-7 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)]">
          <div className="flex flex-col gap-2.5">
            <p className="text-[13px] font-semibold text-ink-muted">{together.need}</p>
            <h3 className={H3}>{need}</h3>
            {status && <StatusBadge>{proposed}</StatusBadge>}
          </div>
          <ul className="grid gap-5 sm:grid-cols-2">
            {parts.map(({ brand: id, text }) => {
              const brand = brandOf(id);
              return (
                <li key={id} data-brand={brand?.id} className="flex flex-col gap-1.5">
                  <span className="flex items-center gap-2.5 font-display text-[15px] font-bold text-navy">
                    {brand ? <><BrandIcon id={id} className="size-9" /><span><BrandName name={brand.name} /></span></> : supplyChain.name}
                  </span>
                  <span className={TEXT}>{text}</span>
                </li>
              );
            })}
          </ul>
        </li>
      ))}
    </ul>
  );
}

// /ecosystem: Our Ecosystems. Who HMV Global is, how its four brands act together, its role in a trade, the supply chain
// capability they share, then the corridors and the partners. The brands' own offers stay on their landing pages: here each
// appears for its part in the whole.
export function EcosystemView({ lang }) {
  const { ecosystemPage: c, labels, brands, supplyChain, corridors, intents } = ecosystem(lang);
  const brandOf = id => brands.find(brand => brand.id === id);
  return (
    <>
      <section aria-labelledby="page-title" className={cn('-mt-(--site-content-clearance)', HERO_SKY)}>
        <div className={cn(WIDTH, 'grid gap-x-12 gap-y-10 pt-7 pb-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:pt-8 lg:pb-16')}>
          <div className="flex flex-col gap-5">
            <Breadcrumbs lang={lang} trail={[{ name: labels.ecosystems, path: '/ecosystem' }]} className="mb-2 lg:mb-7" />
            <h1 id="page-title" className={H1}>{c.title}</h1>
            <p className={LEAD}>{c.lead}</p>
          </div>
          <BrandOrbit brands={brands} label={c.diagram} proposed={labels.proposed} />
        </div>
      </section>

      <section id="who" aria-labelledby="who-title">
        <div className={cn(WIDTH, 'grid gap-x-16 gap-y-8 py-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:py-16')}>
          <div className="flex flex-col gap-6">
            <SectionHeading id="who-title" title={c.who.title} />
            {c.who.paragraphs.map(text => <p key={text} className="max-w-[640px] text-[17px] leading-[1.75] text-ink">{text}</p>)}
          </div>
          <aside className="flex flex-col gap-3 self-end border-l-2 border-brand/50 pl-6">
            <h3 className={H3}>{c.who.direction.title}</h3>
            <p className={TEXT}>{c.who.direction.text}</p>
          </aside>
        </div>
      </section>

      <Section id="together" title={c.together.title} text={c.together.text} band>
        <WorkingTogether together={c.together} brandOf={brandOf} supplyChain={supplyChain} proposed={labels.proposed} />
      </Section>

      <section id="role" aria-labelledby="role-title">
        <div className={cn(WIDTH, 'grid gap-x-16 gap-y-6 py-12 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:py-16')}>
          <SectionHeading id="role-title" title={c.role.title} />
          <div className="flex flex-col gap-5">
            {c.role.paragraphs.map(text => <p key={text} className={cn(TEXT, 'max-w-[720px] text-[16px]')}>{text}</p>)}
            <LegalNote>{labels.ecosystemNote}</LegalNote>
          </div>
        </div>
      </section>

      <Section id="capability" title={c.capability} text={supplyChain.summary} band>
        <ol className="grid gap-x-6 gap-y-7 sm:grid-cols-2 lg:grid-cols-5">
          {supplyChain.steps.map(step => (
            <li key={step.title} className="flex flex-col gap-2 border-t-2 border-brand/50 pt-4">
              <h3 className={H3}>{step.title}</h3>
              <p className="text-sm leading-relaxed text-ink-muted">{labels[step.delivery]}</p>
            </li>
          ))}
        </ol>
        <Link to={supplyChain.path} className={TEXT_LINK}>
          {supplyChain.name}
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </Section>

      <Section id="network" title={c.network.title} text={c.network.text}>
        <ul className="grid gap-4 lg:grid-cols-3">
          {corridors.map(corridor => (
            <li key={corridor.id}>
              <Link to={corridorPath(corridor.id)} className={cn('group flex h-full items-center justify-between gap-4 rounded-xl border border-border bg-white px-5 py-4 transition-colors hover:border-brand', FOCUS)}>
                <span className="flex flex-col items-start gap-1.5">
                  <span className="font-display text-[16px] font-bold text-navy">{corridor.route}</span>
                  {corridor.status && <StatusBadge>{labels.proposed}</StatusBadge>}
                </span>
                <ArrowRight className="size-5 shrink-0 text-brand" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
        <PointColumns items={c.network.partners} className="lg:grid-cols-4" />
        <p className="max-w-[860px] text-sm leading-relaxed text-ink-muted">
          {c.strategic}{' '}
          <Link to="/about/strategic-projects" className={cn(TEXT_LINK, 'inline text-sm')}>{c.strategicLink}</Link>
        </p>
      </Section>

      <CtaBand title={labels.deskTitle} text={labels.deskText}>
        <IntentCtas intents={intents} source="ecosystem" />
      </CtaBand>
    </>
  );
}
