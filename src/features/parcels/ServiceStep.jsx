import { useState } from 'react';
import { flushSync } from 'react-dom';
import { ArrowRight, Box, Check, ChevronDown, CircleAlert, CircleCheck, Clock3, Gift, Info, Package, PlaneTakeoff, Truck, Zap } from 'lucide-react';
import { OneOf } from '@/components/common/OneOf';
import { CARD, H2, H3, TEXT_LINK } from '@/components/common/pageClasses';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { FieldError } from '@/components/ui/field';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { quotePath } from '@/data/logistics/freight';
import { localityLine } from '@/data/logistics/localities';
import { vietnamTime } from '@/features/gift-parcels/season';
import { Link } from '@/lib/navigation';
import { cn } from '@/lib/utils';
import { requestKind } from './contract';
import { SPEEDS, orderOf } from './rules';
import { COLUMNS } from './Summary';
import { figure, listed, money } from './words';

const PACKAGE_ICONS = { economy: Package, priority: PlaneTakeoff, premium: Zap };
const ADDON_ICONS = { pickup: Truck, packing: Box, giftWrap: Gift };

/** By how many days a package is ahead of the one before it: "3–5", or "3". */
function daysAhead([from, to], [slowerFrom, slowerTo]) {
  const [least, most] = [slowerFrom - from, slowerTo - to].sort((a, b) => a - b);
  return least === most ? `${least}` : `${least}–${most}`;
}

const WIDE = { 2: 'lg:grid-cols-2', 3: 'lg:grid-cols-3' };
/**
 * The packages HMV has for this parcel, with what sets each apart; none is chosen for the customer. A row on a phone, a card on a wide screen. `left`: those
 * that do not take it, and why, so that a smaller box or another way of packing is the customer's own choice.
 */
function Packages({ c, lang, packages, left, value, error, onChange }) {
  const names = ids => listed(ids.map(id => c.addOns[id].name.toLowerCase()), lang);
  return (
    <div className="grid gap-2">
      <RadioGroup value={value} onValueChange={onChange} aria-labelledby="step-title" className={cn('gap-3', WIDE[packages.length])}>
        {packages.map(({ id, price, days, includes, suggested, limits }, i) => {
          const Icon = PACKAGE_ICONS[id];
          const { name, benefit } = c.packages[id];
          const slower = suggested && days && packages[i - 1]?.days && packages[i - 1];
          return (
            <label key={id} data-package={id} className="group relative grid cursor-pointer grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3.5 gap-y-2 rounded-2xl min-[380px]:grid-cols-[auto_minmax(0,1fr)_auto] border border-border bg-white px-4 py-4 transition-colors hover:border-brand/60 has-data-[state=checked]:border-brand has-data-[state=checked]:bg-sky has-data-[state=checked]:shadow-[inset_0_0_0_1px_var(--brand)] lg:flex lg:flex-col lg:items-start lg:gap-3 lg:p-6">
              <RadioGroupItem value={id} id={i === 0 ? 'service-package' : undefined} aria-invalid={error ? true : undefined} aria-describedby={error ? 'service-package-error' : undefined} className="max-[379px]:row-span-2 lg:absolute lg:top-6 lg:right-6" />
              <span className="grid gap-1">
                <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1 lg:min-h-7 lg:pr-8">
                  <Icon className="size-7 text-ink-muted group-has-data-[state=checked]:text-brand max-lg:hidden" strokeWidth={1.7} aria-hidden="true" />
                  <strong className="font-display text-[18px] font-bold text-navy group-has-data-[state=checked]:text-brand lg:hidden">{name}</strong>
                  {suggested && <span className="rounded-md bg-sky-deep px-2 py-0.5 text-[12.5px] font-semibold text-brand-dark">{c.suggested}</span>}
                </span>
                <strong className="mt-2 font-display text-[21px] leading-tight font-bold text-navy group-has-data-[state=checked]:text-brand max-lg:hidden">{name}</strong>
                {days && <span className="text-[14.5px] font-semibold text-ink">{c.days(days)}</span>}
                <span className="text-[14px] leading-snug text-ink">{benefit}</span>
                <span className="text-[13.5px] leading-snug text-ink-muted">{limits ? c.limits(figure(limits.kg, lang), limits.longest && figure(limits.longest, lang)) : c.onRequest}</span>
                {includes.length > 0 && <span className="text-[13.5px] leading-snug text-ink-muted">{c.includes(names(includes))}</span>}
                {slower && <span className="text-[13.5px] leading-snug font-medium text-brand-dark">{c.faster(c.packages[slower.id].name, daysAhead(days, slower.days))}</span>}
              </span>
              <span className="font-display text-[18px] font-bold whitespace-nowrap text-navy tabular-nums group-has-data-[state=checked]:text-brand first-letter:uppercase lg:mt-auto lg:text-[22px]">{price === null ? c.addOns.quoted : money(price, lang)}</span>
            </label>
          );
        })}
      </RadioGroup>
      {error && <FieldError id="service-package-error">{error}</FieldError>}
      {left.length > 0 && <ul className="grid gap-1 text-[14px] leading-snug text-ink-muted">{left.map(({ id, why }) => <li key={id} data-left={id}>{c.left[why](c.packages[id].name)}</li>)}</ul>}
    </div>
  );
}

/**
 * How the weight the price is for came about, with the figures of this parcel: never a surprise of the scale. It is the chosen package's, or the
 * first one's until there is a choice; where the packages weigh a parcel differently, the line says whose it is. One that HMV quotes has none.
 */
function Weight({ c, lang, parcel, packages, chosen }) {
  const weighed = packages.filter(({ weight }) => weight);
  const { id, weight } = chosen ?? weighed[0];
  if (!weight) return null;
  const { actual, volume, billed, divisor } = weight;
  const isOwn = weighed.some(other => other.weight.billed !== billed);
  const [kg, cm3, charged] = [actual, volume, billed].map(value => figure(value, lang));
  return (
    <div className="grid gap-2 text-[14.5px] leading-relaxed text-ink">
      <details className="group">
        <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-sm font-semibold text-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand [&::-webkit-details-marker]:hidden">
          {isOwn && `${c.packages[id].name}: `}{c.charged(charged)}
          <span className="inline-flex items-center gap-1 text-brand">{c.how}<ChevronDown className="size-4 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" /></span>
        </summary>
        <ul className="grid gap-0.5 pb-1 text-ink-muted">
          <li>{c.actual(kg)}</li>
          <li>{c.volume(`${parcel.l} × ${parcel.w} × ${parcel.h} cm`, figure(divisor, lang), cm3)}</li>
          <li>{c.greater(charged)}</li>
        </ul>
      </details>
      {volume > actual && billed > actual && <p className="flex gap-2.5 rounded-lg bg-amber-50 px-3.5 py-2.5 text-[14px] text-amber-900"><Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />{c.bulky(charged)}</p>}
    </div>
  );
}

/** The services offered with the parcel; none is ticked for the customer, and one the package already has is not for sale again. A price that has no room beside its service goes under it. */
function AddOns({ c, lang, title, parcel, quote, chosen, value, onChange }) {
  return (
    <section aria-labelledby="addons-title" className="grid gap-3.5">
      <div className="flex items-baseline justify-between gap-4">
        <h3 id="addons-title" className={cn(H3, 'text-[20px] lg:text-[22px]')}>{title}</h3>
        <p className="text-[14px] text-ink-muted">{c.optional}</p>
      </div>
      <ul className={cn(CARD, 'grid divide-y divide-border border-border px-4 sm:px-6')}>
        {quote.addOns.map(({ id, price }) => {
          const Icon = ADDON_ICONS[id];
          const isIncluded = chosen?.includes.includes(id);
          const place = localityLine('VN', parcel.vn, lang);
          const text = id === 'pickup' && price === null ? c.pickup.unsure : c[id].text;
          const rest = (
            <>
              <span className={cn('grid size-11 shrink-0 place-items-center rounded-xl max-[429px]:hidden', id === 'giftWrap' ? 'bg-[#fdecee] text-[#b3192e]' : 'bg-sky text-brand')}><Icon className="size-5.5" strokeWidth={1.8} aria-hidden="true" /></span>
              <span className="grid w-min grow gap-0.5">
                <strong className="text-[15.5px] leading-snug font-semibold text-navy">{c[id].name}</strong>
                <span className="text-[13.5px] leading-snug text-ink-muted">{typeof text === 'function' ? text(place) : text}</span>
              </span>
            </>
          );
          return (
            <li key={id} data-addon={id}>
              {isIncluded ? (
                <p className="flex flex-wrap items-center gap-x-3.5 gap-y-1 py-4"><Check className="size-5 shrink-0 text-brand" aria-hidden="true" />{rest}<span className="ml-auto text-right text-[14px] font-semibold text-brand-dark">{c.included(chosen.name)}</span></p>
              ) : (
                <label className="flex cursor-pointer flex-wrap items-center gap-x-3.5 gap-y-1 py-4">
                  <Checkbox checked={value.includes(id)} onCheckedChange={on => onChange(id, on === true)} />
                  {rest}
                  <span className="ml-auto text-right text-[15px] font-semibold text-navy tabular-nums">{price === null ? c.quoted : `+ ${money(price, lang)}`}</span>
                </label>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** What the price covers, what it does not, with what each later fee would be, and until when it holds. */
function Covers({ c, lang, fees, until }) {
  const later = fees.length ? fees.map(({ id, price }) => c.onlyIf(c.fees[id], money(price, lang))) : [c.later];
  const list = (title, items, Icon, tone) => (
    <div className="grid content-start gap-2">
      <h3 className={cn(H3, 'text-[16px]')}>{title}</h3>
      <ul className="grid gap-1.5 text-[14px] leading-snug text-ink">
        {items.map(item => <li key={item} className="flex gap-2"><Icon className={cn('mt-0.5 size-4 shrink-0', tone)} aria-hidden="true" />{item}</li>)}
      </ul>
    </div>
  );
  return (
    <div className="grid gap-5 border-t border-border pt-6 sm:grid-cols-2">
      {list(c.in, c.inItems, CircleCheck, 'text-brand')}
      {list(c.out, [c.tax, ...later], CircleAlert, 'text-amber-700')}
      <p className="text-[14px] text-ink sm:col-span-2">{c.until(vietnamTime(until, lang, true))}</p>
    </div>
  );
}

const Reasons = ({ items }) => (
  <ul className="grid gap-2 text-[15px] leading-snug text-ink">
    {items.map(text => <li key={text} className="flex gap-2.5"><CircleAlert className="mt-0.5 size-4.5 shrink-0 text-amber-700" aria-hidden="true" />{text}</li>)}
  </ul>
);

/**
 * The total and the way on, always in sight on a phone: part of the page's flow, so that it covers nothing at the end of the step. Where the two do not fit side by
 * side the words of the total break first, then the button goes under them: a phone's own letters may be wider than a computer's.
 */
function Bar({ label, total, next, note, error }) {
  return (
    <div data-bar className="sticky bottom-0 z-30 -mx-5 grid gap-1.5 border-t border-border bg-white px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-12px_28px_-22px_rgb(0_29_89/0.5)] sm:-mx-6 sm:px-6 lg:hidden">
      {error && <p className="text-[13px] font-semibold text-destructive">{error}</p>}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="grid w-min grow-[999] leading-tight"><p className="text-[13px] text-ink-muted">{label}</p>{total}</div>
        {next}
      </div>
      {note && <p className="text-center text-[12px] leading-snug text-ink-muted">{note}</p>}
    </div>
  );
}

/** Why the price was worked out again, and what went with the old one. */
function Notice({ c, notice, dropped }) {
  if (!notice && !dropped) return null;
  return <output data-notice className="block rounded-xl bg-amber-50 px-4 py-3 text-[14.5px] leading-snug text-amber-900">{[notice ? c[notice] : c.changed, dropped && c.dropped(dropped)].filter(Boolean).join(' ')}</output>;
}

/**
 * The second step, by the server's answer to this parcel (next/parcels/quote.js): packages with their prices; what HMV has to look at before it
 * quotes; or why it cannot take the parcel. `choice`: the customer's, as they made it: what no longer stands is told, never replaced.
 */
export function ServiceStep({ c: words, lang, parcel, quote, choice, notice, trial, heading, onChoice, onEdit, onNext, total, summary }) {
  const c = words.service;
  const [isTried, setTried] = useState(false);
  const { chosen, asks } = orderOf(quote, choice);
  const kind = requestKind(quote, asks);
  const isPriced = quote.status === 'priced';
  const title = text => <h2 ref={heading} id="step-title" tabIndex={-1} className={cn(H2, 'outline-none')}>{text}</h2>;
  if (quote.status === 'stopped') {
    return (
      <div className="grid max-w-[46rem] gap-5">
        {title(words.stopped.title)}
        <Alert data-stopped className="gap-4 rounded-2xl px-5 py-5 sm:px-6">
          <p className="text-[15px] font-semibold text-navy">{words.stopped.text}</p>
          <Reasons items={quote.reasons.map(reason => words.stopped.reasons[reason])} />
          {quote.reasons.includes('commercial') && <Link to={quotePath({ need: 'unsure' })} className={TEXT_LINK}>{words.parcel.commercialLink}</Link>}
          <Button type="button" size="pill" onClick={onEdit}>{words.stopped.edit}</Button>
        </Alert>
      </div>
    );
  }

  const offered = new Set([...quote.packages, ...quote.addOns].map(({ id }) => id));
  const gone = [choice.pkg, ...choice.addOns].filter(id => id && !offered.has(id)).map(id => c.packages[id]?.name ?? c.addOns[id]?.name).filter(Boolean);
  const next = () => {
    if (isPriced && !chosen) {
      flushSync(() => setTried(true));
      document.getElementById('service-package')?.focus();
      return;
    }
    onNext();
  };
  const isMissing = isTried && isPriced && !chosen;
  const isQuoted = chosen?.price === null;
  const isTimed = quote.packages.some(({ days }) => days);
  const toggle = (id, on) => onChoice({ addOns: quote.addOns.map(addOn => addOn.id).filter(other => (other === id ? on : choice.addOns.includes(other))) }, id, on);
  const button = className => <Button type="button" size="pill" onClick={next} className={className}>{c.ask[kind] ?? c.next}<ArrowRight aria-hidden="true" /></Button>;
  return (
    <div className={COLUMNS}>
      <div className="grid min-w-0 gap-7">
        <Notice c={c} notice={notice} dropped={gone.length > 0 && listed(gone, lang)} />
        {isPriced ? (
          <div className="grid gap-4">
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
              {title(c.title)}
              {isTimed && <p className="flex items-center gap-2 text-[14px] text-ink-muted max-sm:hidden"><Clock3 className="size-4.5" aria-hidden="true" />{c.estimate}</p>}
            </div>
            <Packages c={{ ...c, addOns: { ...c.addOns, quoted: words.summary.later } }} lang={lang} packages={quote.packages} left={quote.left} value={chosen?.id ?? ''} error={isMissing && c.choose} onChange={pkg => onChoice({ pkg }, pkg, true)} />
            <p className="flex gap-2.5 text-[13.5px] leading-relaxed text-ink-muted"><Info className="mt-1 size-4 shrink-0" aria-hidden="true" />{isTimed ? c.from : c.noDays}</p>
            <Weight c={c} lang={lang} parcel={parcel} packages={quote.packages} chosen={chosen} />
          </div>
        ) : (
          <div className="grid gap-6">
            <div className="grid gap-2">{title(words.confirm.title[kind])}<p className="text-[15.5px] leading-relaxed text-ink">{words.confirm.text[kind]}</p></div>
            <section aria-labelledby="why-title" className={cn(CARD, 'grid gap-3 border-border p-5 sm:p-6')}>
              <h3 id="why-title" className={H3}>{words.confirm.why}</h3>
              <Reasons items={quote.reasons.map(reason => (reason === 'noPrice' ? words.confirm.reasons.noPrice[parcel.way] : words.confirm.reasons[reason]))} />
            </section>
            <OneOf id="service-speed" legend={words.confirm.speed} note={words.parcel.optional} options={SPEEDS.map(id => [id, words.confirm.speeds[id]])} value={choice.speed} onChange={speed => onChoice({ speed })} className="sm:grid-cols-2" />
          </div>
        )}
        {quote.addOns.length > 0 && <AddOns c={{ ...c.addOns, quoted: words.summary.later }} lang={lang} title={isPriced ? c.addOns.title : words.confirm.wishes} parcel={parcel} quote={quote} chosen={chosen && { ...chosen, name: c.packages[chosen.id].name }} value={choice.addOns} onChange={toggle} />}
        {isPriced && asks && <output data-asks className="-mt-3 flex gap-2.5 rounded-xl bg-sky px-4 py-3 text-[14.5px] leading-snug text-navy"><Info className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />{isQuoted ? c.packageAsked(c.packages[chosen.id].name) : c.addOns.asked}</output>}
        {isPriced && !isQuoted && <Covers c={c.covers} lang={lang} fees={quote.fees} until={quote.until} />}
      </div>
      {summary(button('min-h-13 w-full text-[16px]'))}
      <Bar label={isPriced ? words.summary.total : words.summary.price} total={total} next={button('min-h-12 grow px-5 max-[379px]:px-4 max-[379px]:[&_svg]:hidden')} error={isMissing && c.choose} note={trial && isPriced && words.summary.example} />
    </div>
  );
}
