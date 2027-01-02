import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { Section } from '@/components/common/PageParts';
import { H1, H3, HERO_SKY, LEAD, TEXT, TEXT_LINK, WIDTH } from '@/components/common/pageClasses';
import { architecture } from '@/data/ecosystem/architecture';
import { statusCopy } from '@/data/logistics/parcelStatus';
import { StatusRequest } from '@/features/parcel-status/StatusRequest';
import { GIFTS_PATH, PARCELS_PATH, STATUS_PATH } from '@/i18n/routes';
import { Link } from '@/lib/navigation';
import { cn } from '@/lib/utils';

// Where a customer asks for a parcel already handed to HMV: the question beside what HMV does with it, the two codes people mix up, and what to
// do when a parcel is slow. No status is shown, because the site has no source of any (data/logistics/parcelStatus.js).
// `parcels`: a parcel can be registered on the site (src/next/pageOpen.ts), which gives it a third code.
export function ParcelStatusView({ lang, intake, trial, parcels }) {
  const c = statusCopy(lang);
  const brand = architecture(lang).brands.find(({ id }) => id === 'border-trade');
  return (
    <>
      <section aria-labelledby="page-title" className={cn('-mt-(--site-content-clearance)', HERO_SKY)}>
        <div className={cn(WIDTH, 'grid items-start gap-x-14 gap-y-8 pt-7 pb-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:pt-8 lg:pb-16')}>
          <div className="flex flex-col items-start gap-5 lg:sticky lg:top-28">
            <Breadcrumbs wrap lang={lang} trail={[{ name: brand.name, path: brand.path }, { name: c.crumb, path: STATUS_PATH }]} className="lg:mb-5" />
            <h1 id="page-title" className={H1}>{c.h1}</h1>
            <p className={cn(LEAD, 'text-ink')}>{c.lead}</p>
            <p className="border-l-2 border-brand/50 pl-4 text-[15px] leading-relaxed text-navy">{c.honest}</p>
            <Link to={parcels ? `${PARCELS_PATH}?from=status` : GIFTS_PATH} className={cn(TEXT_LINK, 'min-h-11')}>{parcels ? c.parcels : c.gifts}</Link>
          </div>
          <StatusRequest lang={lang} intake={intake} trial={trial} />
        </div>
      </section>
      <Section id="codes" title={c.codes.title}>
        <dl className={cn('grid gap-x-12 gap-y-6 sm:grid-cols-2', parcels && 'lg:grid-cols-3')}>
          {c.codes.items.filter(({ id }) => parcels || !id).map(({ term, text }) => (
            <div key={term} className="grid content-start gap-1.5 border-t-2 border-border pt-4">
              <dt className={H3}>{term}</dt>
              <dd className={TEXT}>{text}</dd>
            </div>
          ))}
        </dl>
      </Section>
      <Section id="slow" title={c.slow.title} band>
        <ul className="grid max-w-[860px] list-disc gap-3 pl-5 text-[16px] leading-relaxed text-ink">{c.slow.items.map(item => <li key={item}>{item}</li>)}</ul>
      </Section>
    </>
  );
}
