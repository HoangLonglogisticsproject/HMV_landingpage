import { ArrowRight } from 'lucide-react';
import { CtaBand, LinkList, PageHero, ScopeColumns, Section, ServiceModes } from '@/components/common/PageParts';
import { CARD, FOCUS, H3 } from '@/components/common/pageClasses';
import { corridorPath, linePath } from '@/data/ecosystem/architecture';
import { ecosystem } from '@/data/ecosystem/ecosystem';
import { PageCta } from '@/features/trade-desk/PageCta';
import { Link } from '@/lib/navigation';
import { cn } from '@/lib/utils';

// /ecosystem/<line> (Agricultural Trade): what the line covers, by who performs it (HMV, the HMV ecosystem, independent
// partners), a program or service modes when the line has them, the corridors it works on, the pages that go deeper, and
// its call to action.
export function BusinessLineView({ lang, id }) {
  const c = ecosystem(lang);
  const { labels, commerceCargo: cargo } = c;
  const line = c.lines.find(l => l.id === id);
  const corridors = c.corridors.filter(corridor => line.corridors.includes(corridor.id));
  return (
    <>
      <PageHero eyebrow={labels.lineEyebrow} title={line.name} lead={line.lead} />

      <Section id="scope" title={labels.scope}>
        <ScopeColumns items={line.scope} labels={labels} />
        {cargo.line === line.id && (
          <Link to={linePath(cargo.id)} className={cn(CARD, 'flex flex-col gap-1 p-5 hover:border-brand/50 sm:flex-row sm:items-center sm:justify-between', FOCUS)}>
            <span className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-brand">{labels.program}</span>
              <span className={H3}>{cargo.name}</span>
              <span className="text-sm leading-relaxed text-ink-muted">{cargo.summary}</span>
              <span data-intake-note className="text-xs leading-relaxed text-ink-muted">{cargo.intakeNote}</span>
            </span>
            <ArrowRight className="size-5 shrink-0 text-brand" aria-hidden="true" />
          </Link>
        )}
      </Section>

      {line.modes && (
        <Section id="service-modes" title={line.modes.title} text={line.modes.text}>
          <ServiceModes items={line.modes.items} note={line.modes.note} />
        </Section>
      )}

      <Section id="corridors" title={labels.corridors}>
        <LinkList links={corridors.map(corridor => ({ to: corridorPath(corridor.id), label: corridor.route }))} />
      </Section>

      <Section id="related" title={labels.related}>
        <LinkList links={line.related} />
      </Section>

      <CtaBand title={labels.deskTitle} text={line.summary}>
        <PageCta cta={line.cta} source={`line_${line.id}`} />
      </CtaBand>
    </>
  );
}
