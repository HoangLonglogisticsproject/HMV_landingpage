import { ArrowRight, Building2, Check, Handshake, Info, Network } from 'lucide-react';
import { Link } from '@/lib/navigation';
import { cn } from '@/lib/utils';
import { CARD, FOCUS, H1, H2, H3, WIDTH } from './pageClasses';

// The building blocks of the ecosystem and corridor pages: a light hero, titled sections, the scope of a line by who
// performs it, service modes, the "in development" badge, link lists and the closing call to action. Presentational:
// the copy comes from the page, and an action that needs a feature (the Trade Desk) is passed in as a child.


export function PageHero({ eyebrow, title, lead, children }) {
  return (
    <section aria-labelledby="page-title" className="bg-[radial-gradient(70%_60%_at_90%_0%,#e2edfa_0%,transparent_70%),linear-gradient(to_bottom,#ffffff,#f8fafc)]">
      <div className={cn(WIDTH, 'flex flex-col gap-5 pt-8 pb-12 sm:pt-12 lg:pb-16')}>
        <p className="text-xs font-semibold text-brand">{eyebrow}</p>
        <h1 id="page-title" className={H1}>
          {title}
        </h1>
        <p className="max-w-[720px] text-[15px] leading-[1.85] text-ink-muted sm:text-base">{lead}</p>
        {children}
      </div>
    </section>
  );
}

/** A section: its heading and intro above the content. */
export function Section({ id, title, text, children, className }) {
  const heading = `${id}-title`;
  return (
    <section id={id} aria-labelledby={heading} className={cn(WIDTH, 'flex flex-col gap-5 py-10 lg:py-12', className)}>
      <header className="flex max-w-[720px] flex-col gap-2">
        <h2 id={heading} className={H2}>
          {title}
        </h2>
        {text && <p className="text-[15px] leading-relaxed text-ink-muted">{text}</p>}
      </header>
      {children}
    </section>
  );
}

/** "In development": what is proposed, never shown as established. */
export function StatusBadge({ children }) {
  return (
    <span data-status="proposed" className="inline-flex w-fit items-center rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
      {children}
    </span>
  );
}

/**
 * The scope of a line or program, by who performs it: HMV itself, the HMV ecosystem (with the note that more than one legal
 * entity can take part, and the roles each may hold), then independent partners, each under its label.
 */
export function ScopeColumns({ items, labels }) {
  const groups = [
    { key: 'hmv', label: labels.hmv, Icon: Building2 },
    { key: 'ecosystem', label: labels.ecosystem, Icon: Network },
    { key: 'partner', label: labels.partner, Icon: Handshake },
  ].map(group => ({ ...group, items: items.filter(entry => entry.delivery === group.key) })).filter(group => group.items.length);
  return (
    <>
      <div className={cn('grid gap-4', groups.length > 2 ? 'lg:grid-cols-3' : 'lg:grid-cols-2')}>
        {groups.map(({ key, label, Icon, items: list }) => (
          <div key={key} data-delivery={key} className={cn(CARD, 'flex flex-col gap-4 p-5 sm:p-6')}>
            <h3 className={cn(H3, 'flex items-center gap-2')}>
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                <Icon className="size-4" aria-hidden="true" />
              </span>
              {label}
            </h3>
            <ul className="flex flex-col gap-3">
              {list.map(entry => (
                <li key={entry.title} className="flex gap-2.5">
                  <Check className="mt-1 size-4 shrink-0 text-emerald-600" aria-hidden="true" />
                  <span className="flex flex-col gap-0.5">
                    <span className="text-sm font-semibold text-ink">{entry.title}</span>
                    {entry.status && <StatusBadge>{labels.proposed}</StatusBadge>}
                    <span className="text-sm leading-relaxed text-ink-muted">{entry.text}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      {groups.some(group => group.key === 'ecosystem') && (
        <p data-legal-note className="flex max-w-[860px] gap-2 text-sm leading-relaxed text-ink-muted">
          <Info className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />
          {labels.ecosystemNote}
        </p>
      )}
    </>
  );
}

/** The service modes of a line: each term with what it covers, kept apart, and a note on when one applies. */
export function ServiceModes({ items, note }) {
  return (
    <>
      <dl className="grid gap-3 sm:grid-cols-2">
        {items.map(({ term, text }) => (
          <div key={term} className={cn(CARD, 'flex flex-col gap-1 p-4 sm:p-5')}>
            <dt className="text-sm font-semibold text-navy">{term}</dt>
            <dd className="text-sm leading-relaxed text-ink-muted">{text}</dd>
          </div>
        ))}
      </dl>
      <p className="max-w-[860px] text-sm leading-relaxed text-ink-muted">{note}</p>
    </>
  );
}

/** A card that leads to a page: an icon or an eyebrow, its title and summary, any extra lines, then "Learn more". */
export function LinkCard({ icon: Icon, eyebrow, title, text, to, more, children }) {
  return (
    <li className={cn(CARD, 'flex flex-col gap-3 p-5 sm:p-6')}>
      {Icon && (
        <span className="flex size-10 items-center justify-center rounded-lg bg-brand-soft text-brand">
          <Icon className="size-5" aria-hidden="true" />
        </span>
      )}
      {eyebrow && <p className="text-xs font-semibold text-brand">{eyebrow}</p>}
      <h3 className={H3}>{title}</h3>
      <p className="text-sm leading-relaxed text-ink-muted">{text}</p>
      {children}
      <Link to={to} className={cn('mt-auto inline-flex items-center gap-1.5 text-sm font-semibold text-navy hover:text-brand', FOCUS)}>
        {more}
        <span className="sr-only">: {title}</span>
        <ArrowRight className="size-4" aria-hidden="true" />
      </Link>
    </li>
  );
}

/** Links to other pages of the site, each with its label. */
export function LinkList({ links }) {
  return (
    <ul className="flex flex-wrap gap-2.5">
      {links.map(({ to, label }) => (
        <li key={to}>
          <Link to={to} className={cn('inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-white px-4 text-sm font-semibold text-navy hover:border-brand/50 hover:text-brand', FOCUS)}>
            {label}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

/**
 * The closing band: a title, a line of text and the page's action (a link, or the Trade Desk button the page passes in);
 * without an action, the band is the text alone.
 */
export function CtaBand({ title, text, children }) {
  return (
    <section aria-labelledby="cta-title" className="bg-surface">
      <div className={cn(WIDTH, 'flex flex-col gap-4 py-12 sm:flex-row sm:items-center sm:justify-between lg:py-14')}>
        <div className="flex max-w-[640px] flex-col gap-2">
          <h2 id="cta-title" className={H2}>
            {title}
          </h2>
          <p className="text-[15px] leading-relaxed text-ink-muted">{text}</p>
        </div>
        {children && <div className="flex flex-wrap gap-3">{children}</div>}
      </div>
    </section>
  );
}
