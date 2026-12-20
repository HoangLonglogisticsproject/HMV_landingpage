import { ArrowRight, Check, FileCheck, Minus, Package, Wheat } from 'lucide-react';
import { CtaBand, PageHero, Section } from '@/components/common/PageParts';
import { CARD, FOCUS, H3 } from '@/components/common/pageClasses';
import { corridorPath, linePath } from '@/data/ecosystem/architecture';
import { ecosystem } from '@/data/ecosystem/ecosystem';
import { Link } from '@/lib/navigation';
import { cn } from '@/lib/utils';
import { PageCta } from '@/features/trade-desk/PageCta';

// /ecosystem: the three business lines, then which line works on which trade corridor, then the Trade Desk.
// No cart anywhere: the supply chain line's icon is a package.
const LINE_ICONS = { 'agri-trade': Wheat, 'trade-services': FileCheck, 'supply-chain': Package };

export function EcosystemView({ lang }) {
  const c = ecosystem(lang);
  const { labels } = c;
  return (
    <>
      <PageHero eyebrow={c.ecosystemPage.eyebrow} title={c.ecosystemPage.title} lead={c.ecosystemPage.lead}>
        <p className="max-w-[720px] border-l-2 border-brand pl-4 text-[15px] font-medium text-navy">{c.ecosystemPage.mantra}</p>
      </PageHero>

      <Section id="business-lines" title={c.ecosystemPage.lines}>
        <ul className="grid gap-4 lg:grid-cols-3">
          {c.lines.map(line => {
            const Icon = LINE_ICONS[line.id];
            return (
              <li key={line.id} className={cn(CARD, 'flex flex-col gap-3 p-5 sm:p-6')}>
                <span className="flex size-10 items-center justify-center rounded-lg bg-brand-soft text-brand">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className={H3}>{line.name}</h3>
                <p className="text-sm leading-relaxed text-ink-muted">{line.summary}</p>
                {line.id === c.commerceCargo.line && (
                  <Link to={linePath(c.commerceCargo.id)} className={cn('text-sm font-medium text-brand underline-offset-4 hover:underline', FOCUS)}>
                    {labels.program}: {c.commerceCargo.name}
                  </Link>
                )}
                <Link to={linePath(line.id)} className={cn('mt-auto inline-flex items-center gap-1.5 text-sm font-semibold text-navy hover:text-brand', FOCUS)}>
                  {labels.more}
                  <span className="sr-only">: {line.name}</span>
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ul>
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
                    <Link to={corridorPath(corridor.id)} className={cn('text-navy underline-offset-4 hover:text-brand hover:underline', FOCUS)}>
                      {corridor.route}
                    </Link>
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
        <PageCta cta={{ desk: true, label: labels.desk }} source="ecosystem" />
      </CtaBand>
    </>
  );
}
