import { Building2, Handshake, Info, Network } from 'lucide-react';
import { Link } from '@/lib/navigation';
import { cn } from '@/lib/utils';
import { Breadcrumbs } from './Breadcrumbs';
import { CARD, FOCUS, H1, H2, H3, HERO_SKY, LEAD, TEXT, TEXT_LINK, WIDTH } from './pageClasses';
import { StatusBadge } from './StatusBadge';

// The building blocks of the site's pages: a light hero with the breadcrumb trail, titled sections, steps, the scope of a
// brand by who performs it, service modes, link lists and the closing call to action.
// Presentational: the copy comes from the page, and an action that needs a feature (the Trade Desk) is passed in as a child.

/** `aside`: a panel beside the text on a wide screen, below it on a narrow one. */
export function PageHero({ lang, trail, title, lead, aside, children }) {
  return (
    <section aria-labelledby="page-title" className={cn('-mt-(--site-content-clearance)', HERO_SKY)}>
      <div className={cn(WIDTH, 'pt-7 pb-12 lg:pt-8 lg:pb-16', aside && 'grid gap-x-14 gap-y-9 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]')}>
        <div className="flex flex-col items-start gap-5">
          <Breadcrumbs lang={lang} trail={trail} className="mb-2 lg:mb-6" />
          <h1 id="page-title" className={cn(H1, 'max-w-[900px]')}>{title}</h1>
          {lead && <p className={LEAD}>{lead}</p>}
          {children}
        </div>
        {aside && <div className="lg:pt-14">{aside}</div>}
      </div>
    </section>
  );
}

/** A section heading: the short blue dash of the HMV pages, the title, and a line of text below. */
export function SectionHeading({ id, title, text, className }) {
  return (
    <header className={cn('flex max-w-[760px] flex-col gap-3', className)}>
      <h2 id={id} className={cn(H2, "before:mb-3 before:block before:h-[3px] before:w-9 before:rounded-full before:bg-brand before:content-['']")}>{title}</h2>
      {text && <p className={TEXT}>{text}</p>}
    </header>
  );
}

/** A section: its heading above the content. `band`: on the pale sky, edge to edge. */
export function Section({ id, title, text, children, band = false, className }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={cn(band && 'bg-sky')}>
      <div className={cn(WIDTH, 'flex flex-col gap-8 py-12 lg:gap-10 lg:py-16', className)}>
        <SectionHeading id={`${id}-title`} title={title} text={text} />
        {children}
      </div>
    </section>
  );
}

/** Titled texts side by side under a rule: customer groups, reasons, partner groups. `children(item)` adds a line to one. */
export function PointColumns({ items, className, children }) {
  return (
    <ul className={cn('grid gap-x-8 gap-y-8 sm:grid-cols-2', className)}>
      {items.map(entry => (
        <li key={entry.title} className="flex flex-col gap-2 border-t-2 border-(--tone)/60 pt-4">
          <h3 className={H3}>{entry.title}</h3>
          <p className={TEXT}>{entry.text}</p>
          {children?.(entry)}
        </li>
      ))}
    </ul>
  );
}

/** The steps of a process, in order: a numbered line across on a wide screen, down the page on a narrow one. */
export function Steps({ steps }) {
  return (
    <ol className="grid gap-y-0 lg:auto-cols-fr lg:grid-flow-col lg:gap-x-6">
      {steps.map((step, i) => (
        <li key={step.title} className="relative flex gap-4 pb-7 last:pb-0 lg:flex-col lg:pb-0">
          {i < steps.length - 1 && <span aria-hidden="true" className="absolute top-10 bottom-0 left-5 w-px bg-brand/25 lg:top-5 lg:right-[-1.5rem] lg:bottom-auto lg:left-10 lg:h-px lg:w-auto" />}
          <span className="relative grid size-10 shrink-0 place-items-center rounded-full border border-brand/35 bg-white font-display text-[15px] font-bold text-brand">{i + 1}</span>
          <div className="flex flex-col gap-1.5 pt-1.5 lg:pt-0">
            <h3 className={H3}>{step.title}</h3>
            <p className="text-sm leading-relaxed text-ink-muted">{step.text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

/** The note that more than one legal entity can take part, and the roles each may hold. */
export function LegalNote({ children }) {
  return (
    <p data-legal-note className="flex max-w-[860px] gap-2.5 text-sm leading-relaxed text-ink-muted">
      <Info className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />
      {children}
    </p>
  );
}

/**
 * The scope of a brand, by who performs it: HMV itself, the HMV ecosystem (with the note that more than one legal entity
 * can take part, and the roles each may hold), then independent partners, each under its label. A long first group takes
 * two columns, with the short ones stacked beside it.
 */
export function ScopeColumns({ items, labels }) {
  const groups = [
    { key: 'hmv', label: labels.hmv, Icon: Building2 },
    { key: 'ecosystem', label: labels.ecosystem, Icon: Network },
    { key: 'partner', label: labels.partner, Icon: Handshake },
  ].map(group => ({ ...group, items: items.filter(entry => entry.delivery === group.key) })).filter(group => group.items.length);
  const wide = groups.length > 2 && groups[0].items.length > 3;
  return (
    <>
      <div className={cn('grid gap-5', groups.length > 2 ? 'lg:grid-cols-3' : 'lg:grid-cols-2')}>
        {groups.map(({ key, label, Icon, items: list }, i) => (
          <div key={key} data-delivery={key} className={cn(CARD, 'flex flex-col gap-5 p-6', wide && i === 0 && 'lg:col-span-2 lg:row-span-2')}>
            <h3 className={cn(H3, 'flex items-center gap-2.5 text-(--tone-ink)')}>
              <Icon className="size-5 shrink-0" aria-hidden="true" />
              {label}
            </h3>
            <ul className={cn('grid gap-x-10 gap-y-5', wide && i === 0 && 'sm:grid-cols-2')}>
              {list.map(entry => (
                <li key={entry.title} className="flex flex-col items-start gap-1">
                  <span className="text-[15px] font-semibold text-ink">{entry.title}</span>
                  {entry.status && <StatusBadge>{labels.proposed}</StatusBadge>}
                  <span className="text-sm leading-relaxed text-ink-muted">{entry.text}</span>
                  {entry.link && <Link to={entry.link.to} className={TEXT_LINK}>{entry.link.label}</Link>}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      {groups.some(group => group.key === 'ecosystem') && <LegalNote>{labels.ecosystemNote}</LegalNote>}
    </>
  );
}

/** The service modes of a shipment: each term with what it covers, kept apart, and a note on when one applies. */
export function ServiceModes({ items, note }) {
  return (
    <>
      <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
        {items.map(({ term, text }) => (
          <div key={term} className="flex flex-col gap-1 border-l-2 border-brand/40 pl-4">
            <dt className="text-[15px] font-semibold text-navy">{term}</dt>
            <dd className="text-sm leading-relaxed text-ink-muted">{text}</dd>
          </div>
        ))}
      </dl>
      <p className="max-w-[860px] text-sm leading-relaxed text-ink-muted">{note}</p>
    </>
  );
}

/** Links to other pages of the site, each with its label. */
export function LinkList({ links }) {
  return (
    <ul className="flex flex-wrap gap-2.5">
      {links.map(({ to, label }) => (
        <li key={to}>
          <Link to={to} className={cn('inline-flex min-h-11 items-center rounded-full border border-border bg-white px-5 text-sm font-semibold text-navy transition-colors hover:border-brand hover:text-brand', FOCUS)}>
            {label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/**
 * The closing band, on HMV's deep blue: a title, a line of text and the page's actions (`children`: links or the Trade
 * Desk's buttons, which turn white inside `data-band`, pageClasses BUTTON); without an action, the text alone. `id`: an anchor.
 */
export function CtaBand({ id, title, text, children }) {
  return (
    <section id={id} data-final-cta aria-labelledby="cta-title" className={cn(WIDTH, 'py-12 lg:py-16')}>
      <div data-band className="relative overflow-hidden rounded-[28px] bg-[linear-gradient(105deg,var(--deep-blue)_0%,var(--core-blue)_55%,#0f6be6_100%)] px-6 py-10 sm:px-10 lg:px-14 lg:py-14">
        {/* The orbit lines of the HMV mark, at the band's far end. */}
        <svg viewBox="0 0 400 240" aria-hidden="true" className="pointer-events-none absolute -right-10 -bottom-16 h-[150%] text-cyan opacity-35 max-sm:hidden" fill="none" stroke="currentColor">
          <path d="M20 220C90 70 230 10 400 30" strokeWidth="1.5" />
          <path d="M70 250C130 120 250 60 420 84" strokeWidth="1" />
          <path d="M-10 170C80 40 220 -20 390 -10" strokeWidth="1" />
          <circle cx="146" cy="93" r="4" fill="currentColor" stroke="none" />
          <circle cx="262" cy="104" r="3" fill="currentColor" stroke="none" />
          <circle cx="318" cy="27" r="3" fill="currentColor" stroke="none" />
        </svg>
        <div className="relative flex flex-col gap-7 lg:flex-row lg:items-center lg:justify-between lg:gap-12">
          <div className="flex max-w-[620px] flex-col gap-3">
            <h2 id="cta-title" className={cn(H2, 'text-white')}>{title}</h2>
            <p className="text-[16px] leading-relaxed text-white/85">{text}</p>
          </div>
          {children && <div className="flex flex-wrap gap-3 lg:max-w-[460px] lg:justify-end">{children}</div>}
        </div>
      </div>
    </section>
  );
}
