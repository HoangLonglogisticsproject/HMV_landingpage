import { CtaBand, LinkCard, PageHero, Section, StatusBadge } from '@/components/common/PageParts';
import { corridorPath } from '@/data/ecosystem/architecture';
import { ecosystem } from '@/data/ecosystem/ecosystem';
import { IntentCtas } from '@/features/trade-desk/PageCta';

// /corridors (the "Markets" menu): the three trade corridors, each with its route, what moves on it and the business
// lines that work on it, then one call to action per need.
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
            <LinkCard key={corridor.id} eyebrow={corridor.route} title={corridor.name} text={corridor.summary} to={corridorPath(corridor.id)} more={labels.more}>
              {corridor.status && <StatusBadge>{labels.proposed}</StatusBadge>}
              <p className="text-xs leading-relaxed text-ink-muted">
                <span className="font-semibold text-ink">{labels.lines}:</span> {corridor.lines.map(lineName).join(' · ')}
              </p>
            </LinkCard>
          ))}
        </ul>
      </Section>

      <CtaBand title={labels.deskTitle} text={labels.deskText}>
        <IntentCtas intents={c.intents} source="corridors" />
      </CtaBand>
    </>
  );
}
