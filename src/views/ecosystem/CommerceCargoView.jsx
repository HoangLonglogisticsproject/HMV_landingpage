import { Check, Database } from 'lucide-react';
import { CtaBand, LinkList, PageHero, ScopeColumns, Section } from '@/components/common/PageParts';
import { CARD, H3 } from '@/components/common/pageClasses';
import { linePath } from '@/data/ecosystem/architecture';
import { ecosystem } from '@/data/ecosystem/ecosystem';
import { PageCta } from '@/features/trade-desk/PageCta';
import { cn } from '@/lib/utils';

// /ecosystem/supply-chain/commerce-cargo: the cargo program for fulfillment companies, HMV's only customers in it. Who it
// is for (sellers stay the partner's), the cargo conversion assessment on aggregated volumes, the partner-level data rule,
// the scope and the call to action (a logistics inquiry: the Trade Desk is the agricultural path).
export function CommerceCargoView({ lang }) {
  const c = ecosystem(lang);
  const { labels, commerceCargo: cargo } = c;
  const supplyChain = c.lines.find(line => line.id === cargo.line);
  return (
    <>
      <PageHero eyebrow={labels.cargoEyebrow} title={cargo.title} lead={cargo.lead} />

      <Section id="audience" title={cargo.audience.title}>
        <ul className="flex max-w-[860px] flex-col gap-2.5 text-[15px] leading-relaxed text-ink">
          {cargo.audience.items.map(text => (
            <li key={text} className="flex gap-2.5">
              <Check className="mt-1 size-4 shrink-0 text-emerald-600" aria-hidden="true" />
              {text}
            </li>
          ))}
        </ul>
      </Section>

      <Section id="assessment" title={cargo.assessment.title} text={cargo.assessment.text}>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {cargo.assessment.inputs.map(input => (
            <li key={input} className={cn(CARD, 'p-4 text-sm font-semibold text-navy')}>
              {input}
            </li>
          ))}
        </ul>
        <div className={cn(CARD, 'flex gap-3 bg-brand-soft/40 p-5')}>
          <Database className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden="true" />
          <div className="flex flex-col gap-1">
            <h3 className={H3}>{cargo.data.title}</h3>
            <p className="text-sm leading-relaxed text-ink-muted">{cargo.data.text}</p>
          </div>
        </div>
      </Section>

      <Section id="scope" title={labels.scope} text={cargo.note}>
        <ScopeColumns items={cargo.scope} labels={labels} />
      </Section>

      <Section id="related" title={labels.related}>
        <LinkList links={[{ to: linePath(supplyChain.id), label: supplyChain.name }]} />
      </Section>

      <CtaBand title={labels.deskTitle} text={cargo.summary}>
        <PageCta cta={cargo.cta} source="commerce_cargo" />
      </CtaBand>
    </>
  );
}
