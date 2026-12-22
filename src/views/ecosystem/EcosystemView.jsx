import { ArrowRight, Check, Minus, Network, Package, Truck, Wheat } from 'lucide-react';
import { CtaBand, LinkCard, PageHero, Section, StatusBadge } from '@/components/common/PageParts';
import { CARD, FOCUS, H3 } from '@/components/common/pageClasses';
import { corridorPath, linePath } from '@/data/ecosystem/architecture';
import { ecosystem } from '@/data/ecosystem/ecosystem';
import { Link } from '@/lib/navigation';
import { cn } from '@/lib/utils';
import { IntentCtas } from '@/features/trade-desk/PageCta';

// /ecosystem: HMV Global's business: the three business lines, the integrated supply chain that connects them (a
// capability, not a fourth line), the cargo program in development, the strategic projects kept apart, which line works
// on which corridor, then one call to action per need. No cart anywhere.
const LINE_ICONS = { 'agri-trade': Wheat, 'sourcing-trade': Network, logistics: Truck };

export function EcosystemView({ lang }) {
  const c = ecosystem(lang);
  const { labels, supplyChain, commerceCargo: cargo } = c;
  return (
    <>
      <PageHero eyebrow={c.ecosystemPage.eyebrow} title={c.ecosystemPage.title} lead={c.ecosystemPage.lead}>
        <p className="max-w-[720px] border-l-2 border-brand pl-4 text-[15px] font-medium text-navy">{c.ecosystemPage.mantra}</p>
      </PageHero>

      <Section id="business-lines" title={c.ecosystemPage.lines}>
        <ul className="grid gap-4 lg:grid-cols-3">
          {c.lines.map(line => (
            <LinkCard key={line.id} icon={LINE_ICONS[line.id]} title={line.name} text={line.summary} to={linePath(line.id)} more={labels.more} />
          ))}
        </ul>
      </Section>

      <Section id="supply-chain" title={c.ecosystemPage.capability} text={supplyChain.summary}>
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {supplyChain.steps.map((step, i) => (
            <li key={step.title} className={cn(CARD, 'flex flex-col gap-1.5 p-4')}>
              <span className="text-xs font-semibold text-brand">{i + 1}</span>
              <span className="text-sm font-semibold text-navy">{step.title}</span>
              <span className="text-xs text-ink-muted">{labels[step.delivery]}</span>
            </li>
          ))}
        </ol>
        <Link to={linePath(supplyChain.id)} className={cn('inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-navy hover:text-brand', FOCUS)}>
          {supplyChain.name}
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </Section>

      <Section id="program" title={c.ecosystemPage.program}>
        <Link to={linePath(cargo.id)} className={cn(CARD, 'flex flex-col gap-2 p-5 hover:border-brand/50 sm:flex-row sm:items-center sm:justify-between', FOCUS)}>
          <span className="flex gap-3">
            <Package className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden="true" />
            <span className="flex flex-col gap-1">
              <span className={H3}>{cargo.name}</span>
              <StatusBadge>{labels.proposed}</StatusBadge>
              <span className="text-sm leading-relaxed text-ink-muted">{cargo.summary}</span>
            </span>
          </span>
          <ArrowRight className="size-5 shrink-0 text-brand" aria-hidden="true" />
        </Link>
        <p className="max-w-[860px] text-sm leading-relaxed text-ink-muted">
          {c.ecosystemPage.strategic}{' '}
          <Link to="/about/strategic-projects" className={cn('font-semibold text-navy underline-offset-4 hover:text-brand hover:underline', FOCUS)}>
            {c.ecosystemPage.strategicLink}
          </Link>
        </p>
      </Section>

      <Section id="corridors" title={c.ecosystemPage.matrix} text={c.ecosystemPage.matrixText}>
        <div className="overflow-x-auto rounded-xl border border-border/70 bg-white">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="bg-surface text-navy">
              <tr>
                <th scope="col" className="p-3 font-semibold">{labels.corridors}</th>
                {c.lines.map(line => (
                  <th key={line.id} scope="col" className="p-3 font-semibold">{line.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {c.corridors.map(corridor => (
                <tr key={corridor.id} className="border-t border-border/70">
                  <th scope="row" className="p-3 font-medium">
                    <span className="flex flex-wrap items-center gap-2">
                      <Link to={corridorPath(corridor.id)} className={cn('text-navy underline-offset-4 hover:text-brand hover:underline', FOCUS)}>
                        {corridor.route}
                      </Link>
                      {corridor.status && <StatusBadge>{labels.proposed}</StatusBadge>}
                    </span>
                  </th>
                  {c.lines.map(line => (
                    <td key={line.id} className="p-3">
                      {corridor.lines.includes(line.id) ? (
                        <Check className="size-4 text-emerald-600" aria-label={labels.yes} />
                      ) : (
                        <Minus className="size-4 text-ink-muted/60" aria-label={labels.no} />
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <CtaBand title={labels.deskTitle} text={labels.deskText}>
        <IntentCtas intents={c.intents} source="ecosystem" />
      </CtaBand>
    </>
  );
}
