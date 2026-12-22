import { ArrowRight } from 'lucide-react';
import { Link } from '@/lib/navigation';
import { corridorPath } from '@/data/ecosystem/architecture';
import { ecosystem } from '@/data/ecosystem/ecosystem';

// The markets: HMV's three trade corridors, each with its status (C1, U.S. → Vietnam, in development, takes no request
// through the site), what moves on it and its page. No map of target markets, no transit time: routes and timings are
// confirmed for each shipment.
export function GlobalReach({ lang }) {
  const vi = lang === 'vi';
  const c = ecosystem(lang);
  return (
    <section className="global-reach" aria-labelledby="corridors-home-title">
      <div className="content-width">
        <p className="eyebrow">{vi ? 'HÀNH LANG THƯƠNG MẠI' : 'TRADE CORRIDORS'}</p>
        <h2 id="corridors-home-title">{vi ? 'Ba hành lang thương mại.' : 'Three trade corridors.'}</h2>
        <ul className="mt-8 grid gap-4 lg:grid-cols-3">
          {c.corridors.map(corridor => (
            <li key={corridor.id} className="flex flex-col gap-3 rounded-xl border border-border/70 bg-white p-5 sm:p-6">
              <p className="text-xs font-semibold text-brand">{corridor.route}</p>
              <h3 className="text-base leading-snug font-semibold text-navy">{corridor.name}</h3>
              {corridor.status && (
                <span data-status="proposed" className="inline-flex w-fit items-center rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                  {c.labels.proposed}
                </span>
              )}
              <p className="text-sm leading-relaxed text-ink-muted">{corridor.summary}</p>
              <Link to={corridorPath(corridor.id)} className="mt-auto inline-flex items-center gap-1.5 text-sm font-semibold text-navy hover:text-brand">
                {c.labels.more}
                <span className="sr-only">: {corridor.name}</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
