import { ArrowRight, ArrowUpRight, Boxes, Calculator, ClipboardCheck, FileText, Globe2, Newspaper, Truck, Anchor } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Link } from '@/lib/navigation';
import { logisticsHub } from '@/data/logistics/logisticsServices';
import { ScopeColumns, Section, ServiceModes, StatusBadge } from '@/components/common/PageParts';
import { linePath } from '@/data/ecosystem/architecture';
import { ecosystem } from '@/data/ecosystem/ecosystem';

const ICONS = { customs: FileText, port: Anchor, cost: Calculator, assessment: ClipboardCheck };
const LOGISTICS_INQUIRY = '/contact?service=logistics';

// Logistics page body, shared by both builds: the page of the Logistics Services line. Server-rendered, no client island.
// Logistics supports HMV Global's trade; the copy is data/logistics/logisticsServices.js (`t(en, vi)`, picked by `lang`), and
// who does what, the service modes and the cargo program in development come from data/ecosystem/ecosystem.js.
export function LogisticsView({ lang }) {
  const hub = logisticsHub;
  return (
    <div className="logistics-hub-page">
      <LogisticsHero hub={hub} lang={lang} />
      <section id="capabilities" className="log-section">
        <div className="content-width">
          <ul className="log-cap-grid">
            {hub.capabilities.map(c => {
              const Icon = ICONS[c.icon];
              return (
                <li key={c.icon} className="log-cap-card">
                  <span className="log-cap-icon"><Icon size={20} aria-hidden="true" /></span>
                  <h2>{c.title[lang]}</h2>
                  <p>{c.text[lang]}</p>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
      <LineScope lang={lang} />
      <CorridorSection corridor={hub.corridor} lang={lang} />
      <IntelligenceSection intelligence={hub.intelligence} lang={lang} />
      <LogisticsCta closing={hub.closing} cta={hub.cta[lang]} lang={lang} />
    </div>
  );
}

function LogisticsHero({ hub, lang }) {
  const { expertise } = hub;
  const [first, second] = hub.title[lang];
  return (
    <section className="log-hero-section">
      <div className="content-width">
        <div className="log-hero-badge">
          <Globe2 size={14} className="log-badge-icon" aria-hidden="true" />
          <span>{hub.eyebrow[lang]}</span>
        </div>
        <h1 className="log-hero-title">
          {first} <span className="log-title-gradient">{second}</span>
        </h1>
        <p className="log-hero-desc">{hub.lead[lang]}</p>
        <div className="log-hero-actions">
          <Button asChild size="lg" variant="brand">
            <Link to={LOGISTICS_INQUIRY}>
              {hub.cta[lang]}
              <ArrowUpRight size={17} style={{ marginLeft: 6 }} />
            </Link>
          </Button>
        </div>
        <p className="log-expertise">
          <strong>{expertise.figures[lang]}</strong>
          <span>{expertise.label[lang]}</span>
          <Link to="/about" className="log-expertise-link">
            {expertise.link[lang]}
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </p>
      </div>
    </section>
  );
}

// Who performs each part of the line's work (HMV, the HMV ecosystem, independent partners), the four service modes kept
// apart, and the cargo program for fulfillment companies, in development (no intake: its own page says how it works).
function LineScope({ lang }) {
  const e = ecosystem(lang);
  const line = e.lines.find(entry => entry.id === 'logistics');
  const cargo = e.commerceCargo;
  return (
    <>
      <Section id="who-does-what" title={e.labels.whoDoesWhat} text={line.summary}>
        <ScopeColumns items={line.scope} labels={e.labels} />
      </Section>
      <Section id="service-modes" title={line.modes.title} text={line.modes.text}>
        <ServiceModes items={line.modes.items} note={line.modes.note} />
        <Link to={linePath(cargo.id)} className="flex flex-col gap-1 rounded-xl border border-border/70 bg-white p-5 hover:border-brand/50 sm:flex-row sm:items-center sm:justify-between">
          <span className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-brand">{e.labels.program}</span>
            <span className="text-base font-semibold text-navy">{cargo.name}</span>
            <StatusBadge>{e.labels.proposed}</StatusBadge>
            <span className="text-sm leading-relaxed text-ink-muted">{cargo.summary}</span>
            <span data-intake-note className="text-xs leading-relaxed text-ink-muted">{cargo.intakeNote}</span>
          </span>
          <ArrowRight className="size-5 shrink-0 text-brand" aria-hidden="true" />
        </Link>
      </Section>
    </>
  );
}

// The Vietnam–Cambodia consolidation page keeps its own commercial entry point (route assessment); the hub only points to it.
function CorridorSection({ corridor, lang }) {
  return (
    <section id="cross-border" className="log-section log-cb-section">
      <div className="content-width">
        <div className="log-section-header">
          <div className="log-sub-badge primary">
            <Truck size={13} aria-hidden="true" />
            <span>{corridor.badge[lang]}</span>
          </div>
          <h2>{corridor.title[lang]}</h2>
          <p className="log-section-lead">{corridor.text[lang]}</p>
          <p className="log-section-links">
            <Link to="/logistics/vietnam-cambodia-consolidation" className="log-link">
              {corridor.link[lang]}
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
            <Link to="/packaging-logistics" className="log-link">
              <Boxes size={14} aria-hidden="true" />
              {corridor.packaging[lang]}
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}

function IntelligenceSection({ intelligence, lang }) {
  return (
    <section id="trade-intelligence" className="log-section" aria-labelledby="trade-intelligence-title">
      <div className="content-width">
        <div className="log-section-header">
          <div className="log-sub-badge navy">
            <Newspaper size={13} aria-hidden="true" />
            <span>{intelligence.badge[lang]}</span>
          </div>
          <h2 id="trade-intelligence-title">{intelligence.title[lang]}</h2>
          <p className="log-section-lead">{intelligence.text[lang]}</p>
        </div>
        <ul className="log-guide-list">
          {intelligence.guides.map(g => (
            <li key={g.id}>
              <Link to={`/blog/${g.slug}`} className="log-guide-link">
                <span>{g.title[lang]}</span>
                <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function LogisticsCta({ closing, cta, lang }) {
  return (
    <section className="log-bottom-cta">
      <div className="content-width">
        <div className="log-cta-card">
          <div className="log-cta-content">
            <h3>{closing.title[lang]}</h3>
            <p>{closing.text[lang]}</p>
          </div>
          <div className="log-cta-actions">
            <Button asChild size="lg" variant="brand">
              <Link to={LOGISTICS_INQUIRY}>
                {cta}
                <ArrowUpRight size={17} style={{ marginLeft: 6 }} />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
