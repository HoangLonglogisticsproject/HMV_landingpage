import { ArrowRight } from 'lucide-react';
import { CtaBand, PageHero, Section } from '@/components/common/PageParts';
import { CARD, FOCUS, H3 } from '@/components/common/pageClasses';
import { corridorPath } from '@/data/ecosystem/architecture';
import { ecosystem } from '@/data/ecosystem/ecosystem';
import { PageCta } from '@/features/trade-desk/PageCta';
import { Link } from '@/lib/navigation';
import { cn } from '@/lib/utils';

// /corridors (the "Markets" menu): the three trade corridors, each with its route, what moves on it and the business
// lines that work on it.
export function CorridorsView({ lang }) {
  const c = ecosystem(lang);
  const { labels } = c;
  const lineName = id => c.lines.find(line => line.id === id).name;
  return (
    <>
      <PageHero eyebrow={c.corridorsPage.eyebrow} title={c.corridorsPage.title} lead={c.corridorsPage.lead} />

      <Section id="corridors" title={labels.corridors}>
        <ul className="grid gap-4 lg:grid-cols-3">
          {c.corridors.map(corridor => (
            <li key={corridor.id} className={cn(CARD, 'flex flex-col gap-3 p-5 sm:p-6')}>
              <p className="text-xs font-semibold text-brand">{corridor.route}</p>
              <h3 className={H3}>{corridor.name}</h3>
              <p className="text-sm leading-relaxed text-ink-muted">{corridor.summary}</p>
              <p className="text-xs leading-relaxed text-ink-muted">
                <span className="font-semibold text-ink">{labels.lines}:</span> {corridor.lines.map(lineName).join(' · ')}
              </p>
              <Link to={corridorPath(corridor.id)} className={cn('mt-auto inline-flex items-center gap-1.5 text-sm font-semibold text-navy hover:text-brand', FOCUS)}>
                {labels.more}
                <span className="sr-only">: {corridor.name}</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      <CtaBand title={labels.deskTitle} text={labels.deskText}>
        <PageCta cta={{ desk: true, label: labels.desk }} source="corridors" />
      </CtaBand>
    </>
  );
}
