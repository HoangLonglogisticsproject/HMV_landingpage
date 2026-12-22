import { ArrowRight, Network, Truck, Wheat } from 'lucide-react';
import { Link } from '@/lib/navigation';
import { linePath } from '@/data/ecosystem/architecture';
import { ecosystem } from '@/data/ecosystem/ecosystem';

// What HMV Global does: its three business lines, each to its page, and the integrated supply chain that connects them
// (a capability, not a fourth line), with the difference from a distributor or a forwarder. Agriculture stays the first
// line; the products follow below (CoreCommodities).
const ICONS = { 'agri-trade': Wheat, 'sourcing-trade': Network, logistics: Truck };

export function BusinessLines({ lang }) {
  const vi = lang === 'vi';
  const c = ecosystem(lang);
  const sc = c.supplyChain;
  return (
    <section className="section-pad" aria-labelledby="business-lines-home-title">
      <div className="content-width grid gap-8">
        <div className="section-heading">
          <div>
            <p className="eyebrow">{vi ? 'HMV GLOBAL LÀM GÌ' : 'WHAT HMV GLOBAL DOES'}</p>
            <h2 id="business-lines-home-title">{vi ? 'Ba mảng kinh doanh, một đầu mối.' : 'Three business lines, one point of contact.'}</h2>
          </div>
          <p>{c.ecosystemPage.lead}</p>
        </div>
        <ul className="grid gap-4 lg:grid-cols-3">
          {c.lines.map(line => {
            const Icon = ICONS[line.id];
            return (
              <li key={line.id} className="flex flex-col gap-3 rounded-xl border border-border/70 bg-white p-5 sm:p-6">
                <span className="flex size-10 items-center justify-center rounded-lg bg-brand-soft text-brand">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className="text-base leading-snug font-semibold text-navy">{line.name}</h3>
                <p className="text-sm leading-relaxed text-ink-muted">{line.summary}</p>
                <Link to={linePath(line.id)} className="mt-auto inline-flex items-center gap-1.5 text-sm font-semibold text-navy hover:text-brand">
                  {c.labels.more}
                  <span className="sr-only">: {line.name}</span>
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="flex flex-col gap-3 rounded-xl border border-brand/20 bg-brand-soft/40 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex flex-col gap-1">
            <p className="text-sm font-semibold text-navy">{sc.name}</p>
            <p className="max-w-[760px] text-sm leading-relaxed text-ink-muted">{sc.difference}</p>
          </div>
          <Link to={linePath(sc.id)} className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-navy hover:text-brand">
            {vi ? 'Cách các mảng phối hợp' : 'How the lines work together'}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
