import {
  ArrowRight,
  Boxes,
  Building2,
  CalendarDays,
  Factory,
  FlaskConical,
  Layers,
  MapPin,
  Plus,
  ShieldCheck,
  Truck,
  Wheat,
} from 'lucide-react';
import { filmFor } from '@/data/cassava/cassavaFilm';
import { SupplyEvidenceGallery } from '@/features/cassava/SupplyEvidence';
import { SupplyEvidenceFilm } from '@/features/cassava/SupplyEvidenceFilm';
import { TradeDeskButton } from '@/features/trade-desk/TradeDeskButton';
import { cn } from '@/lib/utils';
import { PRODUCT } from './CassavaScoped';
import { CARD, FOCUS, H3, PRIMARY, WIDTH } from './classes';
import { Amount, Checks, Section } from './parts';
import styles from './CassavaProcurement.module.css';

// By the item's `key`, never its position.
const APPLICATION_ICONS = { bioethanol: FlaskConical, feed: Wheat, starch: Factory };
const WHY_ICONS = { network: Layers, monthly: CalendarDays, quality: ShieldCheck, consolidation: Boxes, delivery: Truck };
const RFQ_ICONS = { company: Building2, destination: MapPin, volume: Layers, application: FlaskConical };

export function Applications({ content }) {
  return (
    <Section id="applications" title={content.title} text={content.text}>
      <div className="grid gap-3 md:grid-cols-3">
        {content.items.map(item => {
          const Icon = APPLICATION_ICONS[item.key];
          return (
            <article key={item.title} className={cn(CARD, 'flex flex-col gap-3 p-5')}>
              <div className="flex items-center gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className={H3}>{item.title}</h3>
              </div>
              <p className="text-sm leading-relaxed text-ink-muted">{item.text}</p>
              {item.points && <Checks items={item.points} />}
            </article>
          );
        })}
      </div>
    </Section>
  );
}

export function WhyHmv({ content }) {
  return (
    <Section id="why-hmv" title={content.title} text={content.text}>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {content.items.map(item => {
          const Icon = WHY_ICONS[item.key];
          return (
            <li key={item.title} className={cn(CARD, 'flex flex-col gap-2 p-5')}>
              <Icon className="size-6 text-emerald-600" aria-hidden="true" />
              <h3 className={H3}>{item.title}</h3>
              <p className="text-[13px] leading-relaxed text-ink-muted">{item.text}</p>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

/** HMV's film (click to play) and photographs (data/cassava/cassavaEvidence.js), each photograph opening larger. */
export function Evidence({ evidence, lang }) {
  const copy = evidence.copy[lang];
  return (
    <Section id="supply-evidence" title={copy.title} text={copy.text}>
      <SupplyEvidenceFilm film={filmFor(evidence.film, lang)} />
      <SupplyEvidenceGallery evidence={evidence} lang={lang} />
      <p className="text-xs text-ink-muted">{copy.note}</p>
    </Section>
  );
}

/** The network figures, lighter than the hero's, where they come from, and HMV's role. */
export function Network({ network, figures }) {
  return (
    <Section id="capability" title={network.title} text={network.text}>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-3">
          {figures.items.length > 0 && (
            <dl className={cn(CARD, 'grid grid-cols-2 gap-x-6 gap-y-5 p-5 sm:p-6')}>
              {figures.items.map(f => (
                <div key={f.label} className="flex flex-col-reverse justify-end gap-1.5">
                  <dt className="text-[13px] leading-snug text-ink-muted">{f.label}</dt>
                  <dd className="text-sm font-medium text-ink">
                    <Amount value={f.value} className="text-[26px] text-brand" />
                  </dd>
                </div>
              ))}
            </dl>
          )}
          <p className="text-xs leading-relaxed text-ink-muted">{figures.note}</p>
        </div>
        <div className="flex flex-col gap-3">
          <figure className={cn(CARD, 'flex flex-col gap-3 p-5')}>
            <ol className="flex flex-col gap-2 sm:flex-row sm:gap-4">
              {network.regions.items.map(([name, role]) => (
                <li
                  key={name}
                  className="relative flex flex-1 items-center gap-2.5 rounded-lg bg-surface px-3 py-2.5 sm:flex-col sm:items-start sm:gap-1.5 sm:not-last:after:absolute sm:not-last:after:top-1/2 sm:not-last:after:left-full sm:not-last:after:w-4 sm:not-last:after:border-t-2 sm:not-last:after:border-dashed sm:not-last:after:border-brand/40"
                >
                  <MapPin className="size-4 shrink-0 text-emerald-600" aria-hidden="true" />
                  <span className="flex flex-col">
                    <span className="text-sm font-semibold text-navy">{name}</span>
                    <span className="text-xs text-ink-muted">{role}</span>
                  </span>
                </li>
              ))}
            </ol>
            <figcaption className="text-[11px] text-ink-muted">{network.regions.label}</figcaption>
          </figure>
          <aside aria-labelledby="network-role-title" className={cn(CARD, 'flex flex-col gap-3 p-5')}>
            <h3 id="network-role-title" className={H3}>
              {network.role.title}
            </h3>
            <Checks items={network.role.points} className="text-sm" />
          </aside>
        </div>
      </div>
    </Section>
  );
}

/** Six numbered steps: one row on wide screens, one column on phones. */
export function ProcessSteps({ workflow }) {
  return (
    <Section id="workflow" title={workflow.title} text={workflow.text}>
      <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {workflow.steps.map((step, i) => (
          <li key={step.title} className={cn(CARD, 'flex gap-3 p-4 xl:flex-col xl:items-center xl:gap-2 xl:text-center')}>
            <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full border-2 border-emerald-500 text-xs font-bold text-(--farm-green-ink)">
              {String(i + 1).padStart(2, '0')}
            </span>
            <div className="flex flex-col gap-1">
              <h3 className={cn(H3, 'text-[15px]')}>{step.title}</h3>
              <p className="text-[13px] leading-snug text-ink-muted">{step.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </Section>
  );
}

/** Questions as native disclosure widgets: keyboard-operable, and the answers in the server HTML. */
export function Faq({ faq }) {
  return (
    <Section id="faq" title={faq.title} text={faq.text}>
      <div className="grid items-start gap-3 lg:grid-cols-2">
        {faq.items.map(item => (
          <details key={item.q} className={cn(CARD, 'group')}>
            <summary
              className={cn(
                'flex cursor-pointer list-none items-center justify-between gap-4 rounded-xl px-4 py-3.5 text-[15px] font-semibold text-navy hover:text-brand [&::-webkit-details-marker]:hidden',
                FOCUS,
              )}
            >
              {item.q}
              <Plus className="size-4 shrink-0 text-brand group-open:rotate-45 motion-safe:transition-transform" aria-hidden="true" />
            </summary>
            <div className="flex flex-col items-start gap-2 px-4 pb-4 text-sm leading-relaxed text-ink-muted">
              <p>{item.a}</p>
              {item.link && (
                <a href={item.link[0]} className={cn('inline-flex items-center gap-1 rounded font-medium text-brand hover:underline', FOCUS)}>
                  {item.link[1]}
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
          </details>
        ))}
      </div>
    </Section>
  );
}

/** The closing call to action: what to send, and the HMV Trade Desk (English, as the note says). */
export function FinalCta({ c, source }) {
  const { rfq } = c;
  return (
    <section id="rfq" aria-labelledby="rfq-title" className="pb-12 lg:pb-16">
      <div className={WIDTH}>
        <div className="grid gap-6 rounded-2xl bg-navy px-6 py-8 text-white shadow-[0_28px_56px_-32px_rgb(0_29_89/0.8)] sm:px-8 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.6fr)] xl:items-center xl:gap-10 xl:px-10">
          <div className="flex flex-col gap-2">
            <h2 id="rfq-title" className={cn(styles.heading, 'text-2xl leading-snug font-bold text-white sm:text-[26px]')}>
              {rfq.title}
            </h2>
            <p className="text-sm leading-relaxed text-white/75">{rfq.lead}</p>
          </div>
          <div className="flex flex-col gap-4">
            <ul className="grid gap-3 sm:grid-cols-3">
              {rfq.items.map(item => {
                const Icon = RFQ_ICONS[item.key];
                return (
                  <li key={item.key} className="flex items-center gap-3 rounded-xl border border-white/12 bg-white/6 px-4 py-3">
                    <Icon className="size-5 shrink-0 text-cyan-light" aria-hidden="true" />
                    <span className="flex flex-col">
                      <span className="text-sm font-semibold">{item.label}</span>
                      {item.hint && <span className="text-xs text-white/70">{item.hint}</span>}
                    </span>
                  </li>
                );
              })}
            </ul>
            <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-5">
              <TradeDeskButton
                size="lg"
                // Wider than its card on a phone (EN, VI, KO at 320 px), the label wraps; on one line the button stays 48 px
                // tall. No `shrink`: from 640 px it sits beside the note, which would squeeze it onto two lines.
                className={cn(PRIMARY, 'h-auto min-h-12 py-2.5 text-center whitespace-normal bg-emerald-700 hover:bg-emerald-800')}
                product={PRODUCT}
                source={`${source}_rfq`}
                title={c.tradeDesk}
              >
                {rfq.cta}
                <ArrowRight className="size-[18px]" aria-hidden="true" />
              </TradeDeskButton>
              <p className="text-xs leading-relaxed text-white/70">{rfq.note}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
