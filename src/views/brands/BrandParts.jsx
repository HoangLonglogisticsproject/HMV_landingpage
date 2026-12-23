import { ArrowRight } from 'lucide-react';
import { BrandIcon, BrandName } from '@/components/common/BrandMark';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { PointColumns, Section } from '@/components/common/PageParts';
import { PhotoHero } from '@/components/common/PhotoHero';
import { H1, H3, LEAD, TEXT, TEXT_LINK } from '@/components/common/pageClasses';
import { brandMedia } from '@/data/ecosystem/brandMedia';
import { baseUrl } from '@/data/hmv';
import { absoluteUrl } from '@/i18n/absoluteUrl';
import { jsonLd } from '@/lib/jsonLd';
import { Link } from '@/lib/navigation';
import { cn } from '@/lib/utils';

// What the four brand landing pages share: the hero, the customers' problems, the reasons to work with HMV and the
// structured data. Each page composes them in its own order around the section only it has (the catalogue, the border
// crossing, the trade step by step, the partners' roles).

// A hyphenated word stays in one piece: no line ends in "e-" with "commerce" on the next.
const unbroken = text => text.split(/(\b\w+-\S+)/).map((part, i) => (i % 2 ? <span key={part} className="whitespace-nowrap">{part}</span> : part));

/** The hero: the brand's name over what it does, in one heading as the parent brand's own, then its tagline and lead. */
export function BrandHero({ lang, brand, children }) {
  const photo = brandMedia[brand.id];
  return (
    <PhotoHero photo={photo} alt={photo.alt(lang)} wave>
      <Breadcrumbs lang={lang} trail={[{ name: brand.name, path: brand.path }]} className="mb-1 lg:mb-7" />
      {/* Not on a phone: there the first screen is for the name, what the brand does and the way to start. */}
      <BrandIcon id={brand.id} className="size-14 max-sm:hidden" />
      <h1 id="page-title" className={H1}>
        <BrandName name={brand.name} />{' '}
        <span className="mt-3 block text-[21px] leading-[1.35] font-medium text-ink sm:text-[25px] xl:text-[28px]">{unbroken(brand.statement)}</span>
      </h1>
      {brand.tagline && <p className="font-display text-[17px] font-semibold text-(--tone-ink)">{brand.tagline}</p>}
      {/* Ink, not the muted text of other leads: on a wide screen its lines end over the photograph. */}
      <p className={cn(LEAD, 'max-w-[600px] text-ink')}>{unbroken(brand.lead)}</p>
      {children}
    </PhotoHero>
  );
}

/** Whom the brand serves. */
export function Audience({ audience, ...section }) {
  return (
    <Section id="customers" title={audience.title} {...section}>
      <PointColumns items={audience.items} className="lg:grid-cols-4" />
      {audience.note && <p className={cn(TEXT, 'max-w-[760px] font-medium text-ink')}>{audience.note}</p>}
    </Section>
  );
}

/** Each problem a customer brings beside what the brand does about it. */
export function Problems({ problems, ...section }) {
  return (
    <Section id="problems" title={problems.title} {...section}>
      <dl className="border-b border-border">
        {problems.items.map(({ title, text, link }) => (
          <div key={title} className="grid gap-x-12 gap-y-2 border-t border-border py-6 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <dt className={H3}>{title}</dt>
            <dd className={cn(TEXT, 'flex flex-col gap-2')}>
              {text}
              {link && <Link to={link.to} className={TEXT_LINK}>{link.label}</Link>}
            </dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}

/** Why a company would work with HMV: each reason with the page that backs it. */
export function Reasons({ why, ...section }) {
  return (
    <Section id="why-hmv" title={why.title} {...section}>
      <PointColumns items={why.items} className="lg:grid-cols-3">
        {({ link }) => link && (
          <Link to={link.to} className={TEXT_LINK}>
            {link.label}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        )}
      </PointColumns>
    </Section>
  );
}

/**
 * schema.org Service of a brand in operation, with what the page itself says: its name, positioning, lead and scope. A brand
 * in development has none: nothing is offered yet. `areaServed`: country names, where the page names them.
 */
export function ServiceJsonLd({ brand, lang, areaServed }) {
  const data = {
    '@type': 'Service',
    name: brand.name,
    serviceType: brand.positioning,
    description: brand.lead,
    ...(brand.tagline && { slogan: brand.tagline }),
    url: absoluteUrl(brand.path, lang),
    provider: { '@type': 'Organization', '@id': `${baseUrl}/#organization`, name: 'HMV Global', url: baseUrl },
    ...(areaServed && { areaServed: areaServed.map(name => ({ '@type': 'Country', name })) }),
    audience: { '@type': 'BusinessAudience', name: brand.audience.items.map(({ title }) => title).join(', ') },
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(data) }} />;
}
