import { ArrowRight, Check, Minus } from 'lucide-react';
import { BrandName } from '@/components/common/BrandMark';
import { CtaBand, PageHero, Section } from '@/components/common/PageParts';
import { TradeMap } from '@/components/common/TradeMap';
import { FOCUS, H3, TEXT, WIDTH } from '@/components/common/pageClasses';
import { StatusBadge } from '@/components/common/StatusBadge';
import { corridorPath } from '@/data/ecosystem/architecture';
import { ecosystem } from '@/data/ecosystem/ecosystem';
import { IntentCtas } from '@/features/trade-desk/PageCta';
import { Link } from '@/lib/navigation';
import { cn } from '@/lib/utils';

const CELL = 'px-2 py-3.5 first:pl-3.5 sm:p-4 sm:first:pl-4';

/** Which brand works on which corridor. A brand in development works on none yet, so it has no column. */
function BrandMatrix({ corridors, brands, labels }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-white">
      <table className="w-full text-left text-[13px] leading-snug sm:text-[15px]">
        <thead className="bg-sky">
          <tr>
            <th scope="col" className={cn(CELL, 'font-semibold text-navy')}>{labels.corridors}</th>
            {brands.map(brand => <th key={brand.id} scope="col" data-brand={brand.id} className={cn(CELL, 'font-display font-bold')}><BrandName name={brand.name} /></th>)}
          </tr>
        </thead>
        <tbody>
          {corridors.map(corridor => (
            <tr key={corridor.id} className="border-t border-border">
              <th scope="row" className={cn(CELL, 'font-semibold text-navy')}>{corridor.route}</th>
              {brands.map(brand => (
                <td key={brand.id} className={CELL}>
                  {corridor.brands.includes(brand.id) ? (
                    <Check className="size-5 text-brand" aria-label={labels.yes} />
                  ) : (
                    <Minus className="size-5 text-ink-muted/50" aria-label={labels.no} />
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// /corridors: the Global Network: HMV's three trade corridors on the map, each with its status and what moves on it, then
// the brands that work on them. No target market is pinned and no transit time stated.
export function CorridorsView({ lang }) {
  const { corridorsPage: c, labels, corridors, brands, intents } = ecosystem(lang);
  return (
    <>
      <PageHero lang={lang} trail={[{ name: labels.ecosystems, path: '/ecosystem' }, { name: labels.network, path: '/corridors' }]} title={c.title} lead={c.lead} />
      <div className={WIDTH}>
        <TradeMap lang={lang} className="overflow-hidden" />
      </div>
      <Section id="corridors" title={labels.corridors}>
        <ul className="flex flex-col border-b border-border">
          {corridors.map(corridor => (
            <li key={corridor.id}>
              <Link to={corridorPath(corridor.id)} className={cn('group grid gap-x-10 gap-y-3 border-t border-border py-7 md:grid-cols-[minmax(0,4fr)_minmax(0,7fr)_auto] md:items-center', FOCUS)}>
                <span className="flex flex-col items-start gap-2">
                  <span className={cn(H3, 'text-[19px] group-hover:text-brand')}>{corridor.route}</span>
                  {corridor.status && <StatusBadge>{labels.proposed}</StatusBadge>}
                </span>
                <span className={TEXT}>{corridor.summary}</span>
                <ArrowRight className="size-5 text-brand max-md:hidden" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </Section>
      <Section id="brands" title={c.matrix} band>
        <BrandMatrix corridors={corridors} brands={brands.filter(brand => !brand.status)} labels={labels} />
      </Section>
      <CtaBand title={labels.deskTitle} text={labels.deskText}>
        <IntentCtas intents={intents} source="corridors" />
      </CtaBand>
    </>
  );
}
