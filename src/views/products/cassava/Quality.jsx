import { ArrowUpRight, FileText } from 'lucide-react';
import { TradeDeskButton } from '@/features/trade-desk/TradeDeskButton';
import { cn } from '@/lib/utils';
import { PRODUCT } from './CassavaScoped';
import { CARD, H3 } from './classes';
import { Checks, Section } from './parts';

/**
 * The Intertek sample results: the four buyers compare first, every result, then the analysis they come from and the
 * request for the detailed one (`tradeDesk`: the Trade Desk button's title on the pages whose desk is in English).
 */
export function Quality({ quality, tradeDesk }) {
  return (
    <Section id="quality" title={quality.title} text={quality.note}>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-3">
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {quality.highlights.map(m => (
              <div key={m.en} className="flex flex-col-reverse items-center justify-end gap-1.5 rounded-xl border border-emerald-100 bg-emerald-50/70 px-2 py-3.5 text-center">
                <dt className="flex flex-col text-[13px] leading-tight font-medium text-ink">
                  {m.label}
                  {/* The English name, the report's, beside another language's; on the English page it is the name. */}
                  {m.en !== m.label && <span className="text-[11px] font-normal text-ink-muted">{m.en}</span>}
                </dt>
                <dd className="text-2xl leading-none font-bold text-(--farm-green-ink)">{m.value}</dd>
              </div>
            ))}
          </dl>
          <div className={cn(CARD, 'overflow-hidden')}>
            <table className="w-full text-sm">
              <thead className="bg-surface text-[13px] text-navy">
                <tr>
                  <th scope="col" className="px-4 py-2.5 text-left font-semibold">
                    {quality.head[0]}
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right font-semibold">
                    {quality.head[1]}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {quality.rows.map(([name, value]) => (
                  <tr key={name}>
                    <th scope="row" className="px-4 py-2 text-left font-normal text-ink">
                      {name}
                    </th>
                    <td className="px-4 py-2 text-right font-medium whitespace-nowrap text-navy tabular-nums">{value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs leading-relaxed text-ink-muted">{quality.source}</p>
        </div>
        <QualityEvidence evidence={quality.evidence} tradeDesk={tradeDesk} />
      </div>
    </Section>
  );
}

/**
 * The laboratory analysis behind the results: who analysed what, how to read it, and how to ask for the detailed test
 * analysis. No report, image or identification number is public: the request opens the HMV Trade Desk with dried
 * cassava chips and its own source, and HMV Sales answers it; nothing is sent to the visitor.
 */
function QualityEvidence({ evidence, tradeDesk }) {
  return (
    <aside aria-labelledby="quality-evidence-title" className={cn(CARD, 'flex flex-col gap-4 self-start p-5')}>
      <div className="flex items-center gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
          <FileText className="size-5" aria-hidden="true" />
        </span>
        <div className="flex flex-col">
          <h3 id="quality-evidence-title" className={H3}>
            {evidence.title}
          </h3>
          {evidence.en && <p className="text-xs text-ink-muted">{evidence.en}</p>}
        </div>
      </div>
      <dl className="flex flex-col gap-2 border-y border-border/60 py-4 text-[13px]">
        {evidence.details.map(([term, value]) => (
          <div key={term} className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-3">
            <dt className="text-ink-muted">{term}</dt>
            <dd className="font-medium wrap-anywhere text-navy">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-col gap-2.5">
        <h4 className="text-sm font-semibold text-navy">{evidence.explain.title}</h4>
        <Checks items={evidence.explain.points} className="gap-2 text-sm leading-relaxed" />
      </div>
      <div className="flex flex-col gap-2.5">
        <p className="text-sm leading-relaxed text-ink-muted">{evidence.request.text}</p>
        <TradeDeskButton
          variant="brand"
          className="h-auto min-h-11 w-full shrink rounded-lg px-4 py-2 text-center text-sm font-semibold whitespace-normal"
          product={PRODUCT}
          source="cassava_quality_request"
          title={tradeDesk}
        >
          {evidence.request.label}
          <ArrowUpRight className="size-4" aria-hidden="true" />
        </TradeDeskButton>
      </div>
    </aside>
  );
}
