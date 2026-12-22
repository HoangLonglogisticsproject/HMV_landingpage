import { ArrowDown, ArrowUpRight, BadgeCheck, Check, CircleHelp, Factory, Images, Layers, LayoutGrid, Workflow } from 'lucide-react';
import { TradeDeskButton } from '@/features/trade-desk/TradeDeskButton';
import { Link } from '@/lib/navigation';
import { cn } from '@/lib/utils';
import { PRODUCT } from './CassavaScoped';
import { FOCUS, PRIMARY, WIDTH } from './classes';
import { Amount } from './parts';
import styles from './CassavaProcurement.module.css';

const SECTION_ICONS = {
  overview: LayoutGrid,
  applications: Factory,
  'supply-evidence': Images,
  quality: BadgeCheck,
  capability: Layers,
  workflow: Workflow,
  faq: CircleHelp,
};

// Beside the hero, each qualified as a reference: the network figures (`c.figures`) or, on a page that shows them
// after the buyer value (Korean), its facts of what a factory buys (`c.panel`); then the Intertek sample reference.
function HeroPanel({ c }) {
  const { panel, figures, intertek } = c;
  const head = panel ?? figures;
  return (
    <aside aria-labelledby="capability-panel-title" className="flex flex-col gap-5 rounded-2xl bg-navy p-6 text-white shadow-[0_28px_56px_-28px_rgb(0_29_89/0.75)] sm:p-8">
      <div className="flex flex-col gap-1">
        <p className="text-[11px] font-semibold text-cyan-light">{head.eyebrow}</p>
        <h2 id="capability-panel-title" className={cn(styles.heading, 'text-xl leading-snug font-semibold text-white')}>
          {head.title}
        </h2>
      </div>
      {panel ? (
        <dl className="grid grid-cols-2">
          {panel.items.map(([term, value]) => (
            <div key={term} className="flex flex-col gap-1.5 border-t border-white/15 py-4 odd:pr-4 even:border-l even:pl-5">
              <dt className="text-[13px] leading-snug text-white/75">{term}</dt>
              <dd className="text-base leading-snug font-semibold text-white">{value}</dd>
            </div>
          ))}
        </dl>
      ) : figures.items.length > 0 && (
        <dl className="grid grid-cols-2">
          {figures.items.map(f => (
            <div key={f.label} className="flex flex-col-reverse justify-end gap-1.5 border-t border-white/15 py-4 odd:pr-4 even:border-l even:pl-5">
              <dt className="text-[13px] leading-snug text-white/75">{f.label}</dt>
              <dd className="text-sm font-medium text-white/90">
                <Amount value={f.value} className="text-[28px] text-white sm:text-[32px]" />
              </dd>
            </div>
          ))}
        </dl>
      )}
      <div className="flex flex-col gap-3 rounded-xl border border-white/12 bg-white/6 p-4 sm:p-5">
        <h3 className={cn(styles.heading, 'text-xs leading-normal font-semibold text-cyan-light')}>{intertek.title}</h3>
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <dl className="flex gap-7">
            {intertek.results.map(([name, value]) => (
              <div key={name} className="flex flex-col gap-1">
                <dt className="text-xs text-white/75">{name}</dt>
                <dd className="text-[28px] leading-none font-bold text-white">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-col gap-0.5 text-xs">
            <p className="font-medium text-white">{intertek.report}</p>
            <p className="text-white/70">{intertek.caption}</p>
          </div>
        </div>
      </div>
      {head.short && <p className="text-xs leading-relaxed text-white/70">{head.short}</p>}
    </aside>
  );
}

/** The first screen: positioning, the calls to action and the trust points beside the hero panel. */
export function ProcurementHero({ c, source }) {
  const { hero } = c;
  return (
    <section
      id="overview"
      aria-labelledby="scoped-title"
      className="bg-[radial-gradient(70%_60%_at_90%_0%,#e2edfa_0%,transparent_70%),linear-gradient(to_bottom,#ffffff,#f8fafc)]"
    >
      <div className={cn(WIDTH, 'grid gap-8 pt-4 pb-14 sm:pt-8 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)] lg:items-center lg:gap-12 lg:pb-16')}>
        <div className="flex flex-col gap-5">
          <p className="text-xs font-semibold text-(--farm-green-ink)">{hero.eyebrow}</p>
          <h1 id="scoped-title" className={cn(styles.heading, 'text-[30px] leading-[1.25] font-bold text-balance text-navy sm:text-[38px] xl:text-[44px]')}>
            {hero.h1}
          </h1>
          <p className="max-w-[620px] text-[15px] leading-[1.85] text-ink-muted sm:text-base">{hero.lead}</p>
          {/* The secondary audience, after the primary one (Korean: importers and wholesalers after manufacturers). */}
          {hero.support && <p className="max-w-[620px] border-l-2 border-border pl-3 text-sm leading-relaxed text-ink-muted">{hero.support}</p>}
          <div className="flex flex-wrap items-center gap-3">
            <TradeDeskButton
              variant="brand"
              size="lg"
              // Alone on its line and wider than a phone (the EN and VI labels), the label wraps instead of widening the
              // page; on one line the button stays 48 px tall.
              className={cn(PRIMARY, 'h-auto min-h-12 shrink py-2.5 text-center whitespace-normal shadow-[0_12px_24px_-12px_rgb(0_66_162/0.8)]')}
              product={PRODUCT}
              source={`${source}_hero`}
              title={c.tradeDesk}
            >
              {hero.cta}
              <ArrowUpRight className="size-[18px]" aria-hidden="true" />
            </TradeDeskButton>
            <a
              href="#quality"
              className={cn('inline-flex h-12 items-center gap-2 rounded-lg border border-border bg-white px-5 text-[15px] font-semibold text-navy hover:border-brand/50 hover:text-brand', FOCUS)}
            >
              {hero.secondary}
              <ArrowDown className="size-4" aria-hidden="true" />
            </a>
          </div>
          {/* A product buyers confuse with this one (EN/VI: tapioca starch), with its own page. */}
          {hero.seeAlso && (
            <p className="text-sm">
              <Link to={`/products/${hero.seeAlso.id}`} className={cn('rounded font-medium text-brand hover:underline', FOCUS)}>
                {hero.seeAlso.text}
              </Link>
            </p>
          )}
          <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm font-medium text-ink sm:flex sm:flex-wrap sm:gap-x-6">
            {hero.trust.map(item => (
              <li key={item} className="flex items-center gap-1.5">
                <Check className="size-4 shrink-0 text-emerald-600" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </div>
        <HeroPanel c={c} />
      </div>
    </section>
  );
}

/** Links to every section, over the foot of the hero; one row that scrolls sideways on narrow screens. */
export function SectionNav({ nav }) {
  return (
    <nav aria-label={nav.label} className={cn(WIDTH, 'relative -top-7')}>
      <ul className="flex gap-1 overflow-x-auto rounded-xl border border-border/70 bg-white p-1.5 shadow-[0_12px_32px_-16px_rgb(0_29_89/0.35)] [scrollbar-width:none] lg:justify-between">
        {nav.items.map(([id, label]) => {
          const Icon = SECTION_ICONS[id];
          return (
            <li key={id} className="shrink-0">
              <a
                href={`#${id}`}
                className="flex items-center gap-2 rounded-lg px-3.5 py-2.5 text-sm font-medium whitespace-nowrap text-ink hover:bg-brand-soft hover:text-brand focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
              >
                <Icon className="size-4 text-brand" aria-hidden="true" />
                {label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
