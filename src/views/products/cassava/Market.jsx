import { ArrowRight, ArrowUpRight, BookOpen, Check, MessagesSquare, TrendingUp } from 'lucide-react';
import { TradeDeskButton } from '@/features/trade-desk/TradeDeskButton';
import { cn } from '@/lib/utils';
import { PRODUCT } from './CassavaScoped';
import { CARD, FOCUS, H3, WIDTH } from './classes';
import { Section } from './parts';

/**
 * The buyer guides, where the page has them (EN/VI: the cassava articles; Chinese: its guides): linked cards. Plain links
 * with the page's own URLs, as on the page-scoped pages, which render outside the site's router.
 */
export function Guides({ guides }) {
  return (
    <Section id="guides" title={guides.title} text={guides.text}>
      <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {guides.items.map(item => (
          <li key={item.href} className="flex">
            <a href={item.href} className={cn(CARD, 'group flex w-full flex-col gap-2 p-4 hover:border-brand/50 sm:p-5', FOCUS)}>
              <BookOpen className="size-5 text-brand" aria-hidden="true" />
              <h3 className={cn(H3, 'group-hover:text-brand')}>{item.title}</h3>
              <p className="text-sm leading-relaxed text-ink-muted">{item.text}</p>
              <span className="mt-auto inline-flex items-center gap-1 pt-1 text-sm font-medium text-brand">
                {guides.more}
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </span>
            </a>
          </li>
        ))}
      </ul>
    </Section>
  );
}

/**
 * Chinese-speaking commercial follow-up (Chinese page: `support`), before the closing call to action and on the Chinese
 * guides: what it covers, nothing more. `className` places it (default: the page width).
 */
export function CommercialSupport({ support, className = cn(WIDTH, 'pb-6') }) {
  return (
    <section id="commercial-support" aria-labelledby="commercial-support-title" className={className}>
      <div className={cn(CARD, 'flex flex-col gap-4 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between lg:gap-8')}>
        <div className="flex gap-3 lg:max-w-[460px]">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
            <MessagesSquare className="size-5" aria-hidden="true" />
          </span>
          <div className="flex flex-col gap-1">
            <h2 id="commercial-support-title" className={H3}>
              {support.title}
            </h2>
            <p className="text-sm leading-relaxed text-ink-muted">{support.text}</p>
          </div>
        </div>
        <ul className="flex flex-wrap gap-2">
          {support.items.map(item => (
            <li key={item} className="flex items-center gap-1.5 rounded-full border border-border/70 bg-(--surface-light) px-3 py-1.5 text-sm font-medium text-navy">
              <Check className="size-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
              {item}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** The page's market intelligence, where it has a market page (the Korean one): what HMV follows, and the link to it. */
export function MarketInsight({ market }) {
  return (
    <Section id="market" title={market.title}>
      <div className={cn(CARD, 'flex flex-col gap-4 p-5 sm:p-6 md:flex-row md:items-center md:justify-between md:gap-8')}>
        <div className="flex gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
            <TrendingUp className="size-5" aria-hidden="true" />
          </span>
          <div className="flex flex-col gap-1.5">
            <h3 className={H3}>{market.heading}</h3>
            <p className="text-sm leading-relaxed text-ink-muted">{market.text}</p>
          </div>
        </div>
        <a
          href={market.link.href}
          className={cn('inline-flex h-11 shrink-0 items-center gap-2 self-start rounded-lg border border-border bg-white px-4 text-sm font-semibold text-navy hover:border-brand/50 hover:text-brand md:self-center', FOCUS)}
        >
          {market.link.label}
          <ArrowRight className="size-4" aria-hidden="true" />
        </a>
      </div>
    </Section>
  );
}

/**
 * The China market module (`market.stats`, data/cassava/cassavaChinaMarket.js marketModule), after the supply network: the two
 * headline figures with the period, the source beside them, the full analysis and the Trade Desk. National trade
 * statistics, labelled as such; the detailed discussion is the article's.
 */
export function MarketFigures({ market, c }) {
  return (
    <Section id="market" title={market.title}>
      <div className={cn(CARD, 'flex flex-col gap-5 p-5 sm:p-6')}>
        <div className="flex gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
            <TrendingUp className="size-5" aria-hidden="true" />
          </span>
          <div className="flex flex-col gap-1.5">
            <p className="text-[11px] font-semibold text-(--farm-green-ink)">{market.eyebrow}</p>
            <h3 className={H3}>{market.heading}</h3>
            <p className="text-sm leading-relaxed text-ink-muted">{market.text}</p>
          </div>
        </div>
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {market.stats.map(([value, label]) => (
            <div key={label} className="flex flex-col-reverse justify-end gap-1 rounded-xl border border-border/70 bg-surface px-4 py-3">
              <dt className="text-xs leading-snug text-ink-muted">{label}</dt>
              <dd className="text-2xl leading-tight font-bold text-navy tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="text-xs leading-relaxed text-ink-muted">
          {market.source.text}{' '}
          <a href={market.source.href} target="_blank" rel="noopener noreferrer" className={cn('rounded font-medium text-brand hover:underline', FOCUS)}>
            {market.source.link}
          </a>
        </p>
        <div className="flex flex-wrap items-center gap-3">
          {/* Absent when the content mode does not publish the analysis (ProductView marketLinked): never a dead link. */}
          {market.link && (
            <a
              href={market.link.href}
              className={cn('inline-flex h-11 items-center gap-2 rounded-lg border border-border bg-white px-4 text-sm font-semibold text-navy hover:border-brand/50 hover:text-brand', FOCUS)}
            >
              {market.link.label}
              <ArrowRight className="size-4" aria-hidden="true" />
            </a>
          )}
          <TradeDeskButton
            variant="brand"
            // As the hero's: a long label wraps inside the card instead of widening the page.
            className="h-auto min-h-11 shrink rounded-lg px-4 py-2 text-center text-sm font-semibold whitespace-normal"
            product={PRODUCT}
            source={market.tradeDeskSource}
            title={c.tradeDesk}
          >
            {market.cta}
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </TradeDeskButton>
        </div>
      </div>
    </Section>
  );
}
