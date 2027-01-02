import { Globe, Package, Pencil, Plane } from 'lucide-react';
import { CARD, FOCUS, H3 } from '@/components/common/pageClasses';
import { FEATURED } from '@/data/logistics/destinations';
import { LaneFlag } from '@/features/gift-parcels/LaneFlag';
import { cn } from '@/lib/utils';
import { asksRoute, orderOf } from './rules';
import { endsOf, listed, money, parcelLine } from './words';

const FLAGGED = new Set([...FEATURED, 'VN']);

/** The step beside the summary on a wide screen, one under the other on a narrow one. */
export const COLUMNS = 'grid items-start gap-x-8 gap-y-7 lg:grid-cols-[minmax(0,1fr)_22.5rem] xl:grid-cols-[minmax(0,1fr)_25rem] xl:gap-x-11';

/** The two ends and the way between them, with their flags where the site has them. */
export function Route({ c, lang, parcel }) {
  const [from, to] = endsOf(parcel, lang, c.vietnam);
  // Where it is narrow the other country's name is the one that wraps; where that is not enough the second end has a line of its own.
  const end = ({ id, name }) => (
    <span className={cn('flex items-center gap-2.5 text-[15.5px] font-semibold text-navy', id === 'VN' ? 'shrink-0' : 'w-min max-w-max min-w-0 grow-[999]')}>
      {FLAGGED.has(id) ? <LaneFlag id={id} className="w-7" /> : <Globe className="size-5 shrink-0 text-brand" aria-hidden="true" />}
      <span className={cn('min-w-0 break-words', !name && 'font-normal text-ink-muted')}>{name || c.summary.toChoose}</span>
    </span>
  );
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
      {end(from)}
      <span aria-hidden="true" className="flex min-w-5 flex-1 items-center justify-center gap-1.5 text-brand max-[379px]:before:hidden max-[379px]:after:hidden min-[380px]:min-w-10 before:flex-1 before:border-t before:border-dashed before:border-brand/50 after:flex-1 after:border-t after:border-dashed after:border-brand/50">
        <Plane className="size-4.5 rotate-45" />
      </span>
      <span className="sr-only">→</span>
      {end(to)}
    </p>
  );
}

export const EditButton = ({ c, onClick }) => (
  <button type="button" onClick={onClick} className={cn('-my-2 -mr-2 inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg px-2 text-[15px] font-semibold text-brand hover:text-brand-dark', FOCUS)}>
    <Pencil className="size-4" aria-hidden="true" />
    {c.summary.edit}
  </button>
);

const Line = ({ label, value, strong = false }) => (
  <div className="flex items-baseline justify-between gap-4">
    <dt className="text-ink-muted">{label}</dt>
    <dd className={cn('text-right tabular-nums', strong ? 'font-semibold text-navy' : 'text-ink')}>{value}</dd>
  </div>
);

/** What the order comes to, in words: its total and what is not in it yet, or that HMV answers, with a price or first about the route. */
export function Total({ c, lang, quote, choice, className }) {
  const { chosen, open, total } = orderOf(quote, choice);
  if (quote.status !== 'priced' || chosen?.price === null) return <output className={cn(className, 'text-[15.5px] leading-snug font-bold text-navy')}>{asksRoute(quote) ? c.summary.checks : c.summary.waits}</output>;
  return (
    <output className={cn('font-display font-extrabold text-brand tabular-nums', className)}>
      {total === null ? <span className="font-sans text-[15px] font-medium text-ink-muted">{c.summary.noTotal}</span> : money(total, lang)}
      {total !== null && open.length > 0 && <span className="block font-sans text-[12.5px] leading-snug font-medium text-ink-muted">{c.summary.plus(listed(open.map(id => c.service.addOns[id].short), lang))}</span>}
    </output>
  );
}

/** The lines of the order: the package, what the place adds, each service; where HMV prices it, what was asked of it. */
function Prices({ c, lang, quote, choice }) {
  const { chosen, extras } = orderOf(quote, choice);
  const isPriced = quote.status === 'priced';
  const pack = chosen && c.service.packages[chosen.id].name;
  const priceOf = price => (price === null ? c.summary.later : money(price, lang));
  if (!isPriced && !choice.speed && !extras.length) return null;
  return (
    <dl className="grid gap-2.5 text-[15px]">
      {isPriced && <Line label={pack ? c.summary.pack(pack) : c.summary.noPack} value={chosen ? priceOf(chosen.price) : c.summary.toChoose} strong={Boolean(chosen)} />}
      {!isPriced && choice.speed && <Line label={c.summary.wish} value={c.confirm.speeds[choice.speed]} />}
      {quote.surcharges.map(({ id, price }) => <Line key={id} label={c.summary.surcharge[id]} value={money(price, lang)} />)}
      {extras.map(({ id, price }) => <Line key={id} label={c.service.addOns[id].name} value={priceOf(price)} />)}
    </dl>
  );
}

/**
 * The order so far, beside every step on a wide screen. `quote`: the server's answer once there is one; `children`: the step's way on.
 */
export function Summary({ c, lang, parcel, quote, choice, onEdit, className, children }) {
  const places = endsOf(parcel, lang, c.vietnam);
  const line = parcelLine(parcel, c);
  return (
    <section aria-labelledby="summary-title" className={cn(CARD, 'grid gap-5 border-border p-5 shadow-[0_18px_40px_-28px_rgb(0_41_123/.35)] sm:p-7', className)}>
      <div className="flex items-center justify-between gap-4 border-b border-border pb-4">
        <h2 id="summary-title" className={cn(H3, 'text-[20px]')}>{c.summary.title}</h2>
        {onEdit && <EditButton c={c} onClick={onEdit} />}
      </div>
      <Route c={c} lang={lang} parcel={parcel} />
      <div className="grid gap-2.5 text-[15px]">
        {line && <p className="flex items-start gap-2.5 text-ink"><Package className="mt-0.5 size-4.5 shrink-0 text-ink-muted" aria-hidden="true" />{line}</p>}
        <dl className="grid gap-2">
          {[c.summary.from, c.summary.to].map((label, i) => places[i].place && <Line key={label} label={label} value={places[i].place} strong />)}
        </dl>
      </div>
      <div className="grid gap-4 border-t border-border pt-5">
        {quote && quote.status !== 'stopped' && <Prices c={c} lang={lang} quote={quote} choice={choice} />}
        {quote && quote.status !== 'stopped' && (
          <div className={cn('flex flex-wrap items-baseline justify-between gap-x-4', quote.status === 'priced' && 'border-t border-dashed border-border pt-4')}>
            <p className="font-semibold text-navy">{quote.status === 'priced' ? c.summary.total : c.summary.price}</p>
            <Total c={c} lang={lang} quote={quote} choice={choice} className="ml-auto text-right text-[clamp(24px,7.5vw,28px)] leading-tight" />
          </div>
        )}
        {!quote && <div className="grid gap-1.5"><p className="font-semibold text-navy">{c.summary.price}</p><p className="text-[14.5px] leading-relaxed text-ink-muted">{c.summary.priceNote}</p></div>}
        {children}
      </div>
    </section>
  );
}
