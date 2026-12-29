import { BrandIcon, BrandName } from '@/components/common/BrandMark';
import { CtaBand, LegalNote, LinkList, PageHero, Section } from '@/components/common/PageParts';
import { BUTTON, FOCUS, H3, TEXT } from '@/components/common/pageClasses';
import { StatusBadge } from '@/components/common/StatusBadge';
import { corridorPath } from '@/data/ecosystem/architecture';
import { ecosystem } from '@/data/ecosystem/ecosystem';
import { PageCta } from '@/features/trade-desk/PageCta';
import { Link } from '@/lib/navigation';
import { cn } from '@/lib/utils';

// /corridors/<corridor>: what moves on the corridor, who it serves, the brands that work on it, the pages that go deeper,
// and its call to action (the Trade Desk for trade, the route assessment for Vietnam–Cambodia consolidation; none for the
// U.S. corridor in development: its notice instead, or, once the page of imports from the U.S. is open, what that page is for and the way to it).
/** @param {{ lang: 'en' | 'vi', id: string, imports?: { title: string, text: string, link: { to: string, label: string } } }} props */
export function CorridorView({ lang, id, imports }) {
  const { labels, corridors, brands } = ecosystem(lang);
  const corridor = corridors.find(entry => entry.id === id);
  const trail = [{ name: labels.ecosystems, path: '/ecosystem' }, { name: labels.network, path: '/corridors' }, { name: corridor.name, path: corridorPath(id) }];
  return (
    <>
      <PageHero lang={lang} trail={trail} title={corridor.title} lead={corridor.summary}>
        <p className="font-display text-[17px] font-semibold text-brand">{corridor.route}</p>
        {corridor.status && <StatusBadge>{labels.proposed}</StatusBadge>}
      </PageHero>

      <Section id="goods" title={corridor.goodsTitle ?? labels.goods}>
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          <ul className="flex flex-col divide-y divide-border border-y border-border">
            {corridor.goods.map(good => <li key={good} className="py-3.5 text-[16px] leading-relaxed text-ink">{good}</li>)}
          </ul>
          <div className="flex flex-col gap-4">
            <h3 className={H3}>{labels.audience}</h3>
            <dl className="flex flex-col gap-4">
              {corridor.audience.map(({ label, text }) => (
                <div key={label} className="flex flex-col gap-1 border-l-2 border-brand/40 pl-4">
                  <dt className="text-[15px] font-semibold text-navy">{label}</dt>
                  <dd className={TEXT}>{text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
        {corridor.note && <LegalNote>{corridor.note}</LegalNote>}
      </Section>

      <Section id="brands" title={labels.brands} band>
        <ul className="grid gap-4 lg:grid-cols-3">
          {brands.filter(brand => corridor.brands.includes(brand.id)).map(brand => (
            <li key={brand.id} data-brand={brand.id}>
              <Link to={brand.path} className={cn('flex h-full items-start gap-4 rounded-2xl border border-border bg-white p-5 transition-colors hover:border-(--tone)', FOCUS)}>
                <BrandIcon id={brand.id} className="size-11" />
                <span className="flex flex-col gap-1">
                  <span className="font-display text-[16px] font-bold"><BrandName name={brand.name} /></span>
                  <span className="text-sm leading-relaxed text-ink-muted">{brand.summary}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      {corridor.related.length > 0 && (
        <Section id="related" title={labels.related}>
          <LinkList links={corridor.related} />
        </Section>
      )}

      {corridor.cta ? (
        <CtaBand title={corridor.closing.title} text={corridor.closing.text}>
          <PageCta cta={corridor.cta} source={`corridor_${corridor.code.toLowerCase()}`} />
        </CtaBand>
      ) : (
        // A corridor without an intake of its own: what stands, and no action that could not be completed.
        <CtaBand title={imports?.title ?? labels.proposed} text={imports?.text ?? corridor.notice}>
          {imports && <Link to={imports.link.to} className={BUTTON}>{imports.link.label}</Link>}
        </CtaBand>
      )}
    </>
  );
}
