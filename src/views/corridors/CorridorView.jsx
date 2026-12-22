import { Info } from 'lucide-react';
import { CtaBand, LinkList, PageHero, Section, StatusBadge } from '@/components/common/PageParts';
import { CARD, H3 } from '@/components/common/pageClasses';
import { linePath } from '@/data/ecosystem/architecture';
import { ecosystem } from '@/data/ecosystem/ecosystem';
import { PageCta } from '@/features/trade-desk/PageCta';
import { cn } from '@/lib/utils';

// /corridors/<corridor>: what moves on the corridor, who it serves, the business lines that work on it, the pages that go
// deeper, and its call to action (the Trade Desk for trade, the route assessment for Vietnam–Cambodia consolidation; none
// for the U.S. corridor in development, which has no intake yet: its notice instead).
export function CorridorView({ lang, id }) {
  const c = ecosystem(lang);
  const { labels } = c;
  const corridor = c.corridors.find(entry => entry.id === id);
  const lines = c.lines.filter(line => corridor.lines.includes(line.id));
  return (
    <>
      <PageHero eyebrow={labels.corridorEyebrow} title={corridor.name} lead={corridor.summary}>
        <p className="text-base font-semibold text-navy">{corridor.route}</p>
        {corridor.status && <StatusBadge>{labels.proposed}</StatusBadge>}
      </PageHero>

      <Section id="goods" title={corridor.goodsTitle ?? labels.goods}>
        <div className="grid gap-4 lg:grid-cols-2">
          <ul className={cn(CARD, 'flex flex-col gap-2 p-5 text-sm leading-relaxed text-ink sm:p-6')}>
            {corridor.goods.map(good => (
              <li key={good} className="list-inside list-disc">
                {good}
              </li>
            ))}
          </ul>
          <div className={cn(CARD, 'flex flex-col gap-3 p-5 sm:p-6')}>
            <h3 className={H3}>{labels.audience}</h3>
            <dl className="flex flex-col gap-3">
              {corridor.audience.map(({ label, text }) => (
                <div key={label} className="flex flex-col gap-0.5">
                  <dt className="text-xs font-semibold text-brand">{label}</dt>
                  <dd className="text-sm leading-relaxed text-ink">{text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
        {corridor.note && (
          <p className="flex max-w-[860px] gap-2 text-sm leading-relaxed text-ink-muted">
            <Info className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />
            {corridor.note}
          </p>
        )}
      </Section>

      <Section id="lines" title={labels.lines}>
        <LinkList links={lines.map(line => ({ to: linePath(line.id), label: line.name }))} />
      </Section>

      {corridor.related.length > 0 && (
        <Section id="related" title={labels.related}>
          <LinkList links={corridor.related} />
        </Section>
      )}

      {corridor.cta ? (
        <CtaBand title={labels.deskTitle} text={corridor.summary}>
          <PageCta cta={corridor.cta} source={`corridor_${corridor.code.toLowerCase()}`} />
        </CtaBand>
      ) : (
        // A corridor without an intake that can take its requests: what stands, and no action that could not be completed.
        <CtaBand title={labels.proposed} text={corridor.notice} />
      )}
    </>
  );
}
