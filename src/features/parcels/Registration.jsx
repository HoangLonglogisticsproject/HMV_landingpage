import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CircleCheck, Copy, FlaskConical, Hourglass, TriangleAlert } from 'lucide-react';
import { CARD, H2, H3 } from '@/components/common/pageClasses';
import { Button } from '@/components/ui/button';
import { FieldError } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { localityLine } from '@/data/logistics/localities';
import { measure } from '@/features/gift-parcels/rules';
import { vietnamTime } from '@/features/gift-parcels/season';
import { amendRegistration, readRegistration } from '@/lib/inquiry';
import { cn } from '@/lib/utils';
import { STATES } from './contract';
import { Handover } from './Handover';
import { countryName, figure, listed, money } from './words';
import { Route } from './Summary';

/** Whether the parcel is brought to one of HMV's points: nobody has to call to agree on a place. */
const isBrought = ({ state, parcel, choice }, { points }) => state === STATES.registered && parcel.way === 'out' && !choice.addOns.includes('pickup') && points.length > 0;
/** The steps that follow, by what was recorded: nothing here has happened yet. */
function stepsOf(c, view, handover) {
  const steps = c.steps[view.state];
  if (view.state !== STATES.registered) return Object.values(steps);
  const given = view.choice.addOns.includes('pickup') ? steps.pickup : steps.bring;
  return [steps.pack, isBrought(view, handover) ? steps.come : given, steps.weigh, steps.pay];
}

/** What HMV's scale changed, and the customer's word where the price has gone up. */
function Weighed({ c, lang, fees: names, view, change }) {
  const { state, total, weighed: { kg, l, w, h, was, fees } } = view;
  const isAsked = state === STATES.approval;
  const measured = value => figure(measure(value), lang);
  return (
    <section aria-labelledby="weighed-title" data-weighed className="grid gap-4 rounded-2xl border border-border px-5 py-5">
      <h3 id="weighed-title" className={cn(H3, 'text-[18px]')}>{c.title}</h3>
      <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-3">
        <Fact label={`${[l, w, h].map(measured).join(' × ')} cm`}>{measured(kg)} kg</Fact>
        <Fact label={c.was}>{money(was, lang)}</Fact>
        {total !== null && <Fact label={c.now}>{money(total, lang)}</Fact>}
      </dl>
      {fees.length > 0 && <ul className="grid gap-1 text-[14.5px] text-ink">{fees.map(({ id, price }) => <li key={id}>{names[id]}: {money(price, lang)}</li>)}</ul>}
      {isAsked && (
        <div className="flex flex-wrap gap-3">
          <Button type="button" size="pill" disabled={change.isPending} onClick={() => change.mutate({ answer: 'accept' })}>{c.yes}</Button>
          <Button type="button" size="pill" variant="outline" disabled={change.isPending} onClick={() => change.mutate({ answer: 'decline' })}>{c.no}</Button>
        </div>
      )}
      {state === STATES.awaiting && <p className="text-[15px] font-medium text-navy">{c.beyond}</p>}
      {state === STATES.confirmed && total <= was && <p className="text-[15px] font-medium text-navy">{total < was ? c.less : c.fits}</p>}
      {isAsked && change.isError && <FieldError>{c.failed}</FieldError>}
    </section>
  );
}

const SCALE = ['kg', 'l', 'w', 'h'];
/** On a review copy alone: HMV's scale, played by whoever tries the page, to see what a difference or a later fee asks of the customer. */
function TryScale({ c: words, lang, fees, change }) {
  const c = words.done.try;
  const [size, setSize] = useState({ kg: '', l: '', w: '', h: '' });
  const [fee, setFee] = useState('');
  const weigh = event => {
    event.preventDefault();
    change.mutate({ ...size, fees: fee ? [fee] : [] });
  };
  return (
    <form data-try onSubmit={weigh} className="grid gap-4 rounded-2xl bg-amber-50 px-5 py-5 text-amber-900">
      <div className="grid gap-1">
        <h3 className={cn(H3, 'flex items-start gap-2 text-[16px] text-amber-900')}><FlaskConical className="mt-0.5 size-4.5 shrink-0" aria-hidden="true" />{c.title}</h3>
        <p className="text-[14px] leading-snug">{c.text}</p>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {SCALE.map(side => (
          <label key={side} className="grid gap-1.5 text-[13.5px] font-medium">{words.parcel[side]}<Input id={`try-${side}`} value={size[side]} maxLength={8} inputMode="decimal" onChange={event => setSize({ ...size, [side]: event.target.value })} className="bg-white text-ink" /></label>
        ))}
      </div>
      {fees.length > 0 && (
        <label className="grid gap-1.5 text-[13.5px] font-medium sm:max-w-[24rem]">{c.fee}
          <NativeSelect id="try-fee" value={fee} onChange={event => setFee(event.target.value)} className="bg-white text-ink">
            <option value="">–</option>
            {fees.map(({ id, price }) => <option key={id} value={id}>{words.service.covers.fees[id]}: {money(price, lang)}</option>)}
          </NativeSelect>
        </label>
      )}
      <Button type="submit" size="pill" variant="outline" disabled={change.isPending} className="justify-self-start">{c.send}</Button>
      {change.isError && <FieldError>{c.failed}</FieldError>}
    </form>
  );
}

/**
 * The address that shows this registration again: the way beside it, without the campaign or the button that brought its customer here. Its key stays
 * behind the #, which no server and no other site is given.
 */
function LinkBack({ c, held, parcel: { way, country } }) {
  const [isCopied, setCopied] = useState(false);
  const link = `${location.origin}${location.pathname}?${new URLSearchParams({ way, to: country.toLowerCase() })}#${held}`;
  const copy = () => navigator.clipboard?.writeText(link).then(() => setCopied(true), () => setCopied(false));
  return (
    <section aria-labelledby="link-title" className="grid gap-2.5 border-t border-border pt-6">
      <h3 id="link-title" className={H3}>{c.link}</h3>
      <div className="flex flex-wrap gap-2.5">
        <Input readOnly value={link} aria-label={c.link} onFocus={event => event.currentTarget.select()} className="min-w-0 flex-1 basis-56 text-[14px] text-ink-muted" />
        <Button type="button" variant="outline" size="pill" onClick={copy}><Copy aria-hidden="true" />{c.copy}</Button>
      </div>
      <p className="text-[13.5px] leading-relaxed text-ink-muted"><output className="font-semibold text-brand-dark">{isCopied && `${c.copied}. `}</output>{c.linkNote}</p>
    </section>
  );
}

const Fact = ({ label, children }) => <div className="grid gap-0.5"><dt className="text-[13.5px] text-ink-muted">{label}</dt><dd className="text-[15px] font-semibold text-navy">{children}</dd></div>;

/** What was recorded, as the server tells it: the state, the way, the services and the price the customer agreed to. `children`: what goes before the steps that follow. */
function Recorded({ c: words, lang, view, handover, children }) {
  const c = words.done;
  const { parcel, choice, total, open } = view;
  const vietnam = localityLine('VN', parcel.vn, lang);
  const abroad = [localityLine(parcel.country, parcel.region, lang), countryName({ ...parcel, place: words.parcel.other }, lang)].filter(Boolean).join(', ');
  const [from, to] = parcel.way === 'out' ? [vietnam, abroad] : [abroad, vietnam];
  const unpriced = view.state === STATES.route ? words.summary.checks : words.summary.waits;
  const service = [choice.pkg && words.summary.pack(words.service.packages[choice.pkg].name), ...choice.addOns.map(id => words.service.addOns[id].name)].filter(Boolean);
  return (
    <>
      <Route c={words} lang={lang} parcel={{ ...parcel, place: words.parcel.other, city: '', zip: '' }} />
      <dl className="grid gap-x-8 gap-y-4 min-[360px]:grid-cols-2">
        <Fact label={c.status}>{c.state[view.state]}</Fact>
        <Fact label={c.created}><time dateTime={view.createdAt}>{vietnamTime(view.createdAt, lang, true)}</time></Fact>
        <Fact label={words.summary.from}>{from}</Fact>
        <Fact label={words.summary.to}>{to}</Fact>
        {service.length > 0 && <Fact label={c.services}>{service.join(', ')}</Fact>}
        {choice.speed && <Fact label={words.summary.wish}>{words.confirm.speeds[choice.speed]}</Fact>}
        <Fact label={view.state === STATES.confirmed ? c.total : words.summary.total}>{total === null ? unpriced : money(total, lang)}{open.length > 0 && total !== null && `, ${words.summary.plus(listed(open.map(id => words.service.addOns[id].short), lang))}`}</Fact>
      </dl>
      {children}
      <section aria-labelledby="next-title" className="grid gap-3.5 border-t border-border pt-6">
        <h3 id="next-title" className={cn(H3, 'text-[18px]')}>{c.next}</h3>
        <ol className="grid gap-3">
          {stepsOf(c, view, handover).map((text, i) => (
            <li key={text} className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-2.5 text-[15px] leading-relaxed text-ink"><span aria-hidden="true" className="font-display text-[18px] leading-snug font-bold text-brand">{i + 1}</span>{text}</li>
          ))}
        </ol>
      </section>
      {isBrought(view, handover) && (
        <section aria-labelledby="handover-title" className="grid gap-3.5 border-t border-border pt-6">
          <h3 id="handover-title" className={cn(H3, 'text-[18px]')}>{words.handover.title}</h3>
          <Handover {...handover} c={words.handover} lang={lang} area={parcel.vn} />
        </section>
      )}
    </>
  );
}

/**
 * The last step, and what the link to a registration opens: read from the server each time, by its code and key (`held`), so that what it says was
 * recorded is what is there. No `held`: the address of another tab's, which has them. `onAgain`: another parcel; `isNew`: the one who registered it is still here, with the people they wrote; `handover`: where HMV
 * takes parcels (Handover.jsx), and whether this is a review copy, which can play HMV's scale.
 */
export function Registration({ c: words, lang, held, isNew, handover, heading, onAgain }) {
  const c = words.done;
  const [code] = held.split('.');
  const queries = useQueryClient();
  const queryKey = ['parcel-registration', held];
  const { data: view, isPending, isError, refetch } = useQuery({ queryKey, queryFn: () => (held ? readRegistration(held) : null), retry: 1, staleTime: Infinity, networkMode: 'always' });
  const change = useMutation({ mutationFn: said => amendRegistration(held, said), onSuccess: after => queries.setQueryData(queryKey, after), networkMode: 'always' });
  const title = text => <h2 ref={heading} id="step-title" tabIndex={-1} className={cn(H2, 'outline-none')}>{text}</h2>;
  const box = cn(CARD, 'mx-auto grid w-full max-w-[52rem] gap-6 border-border p-5 shadow-[0_18px_40px_-28px_rgb(0_41_123/.35)] sm:p-9');
  if (isPending) return <div className={box}>{title(c.loading)}</div>;
  if (!view) {
    const unseen = held ? c.missing : c.elsewhere;
    return (
      <div data-registration={isError ? 'unread' : 'missing'} className={box}>
        <div className="flex gap-3.5"><TriangleAlert className="mt-1 size-7 shrink-0 text-amber-700" aria-hidden="true" />{title(isError ? `${c.code}: ${code}` : unseen)}</div>
        {isError && <p className="text-[15.5px] text-ink">{c.failed}</p>}
        <Button type="button" size="pill" className="justify-self-start" onClick={() => (isError ? void refetch() : onAgain())}>{isError ? words.service.retry : c.start}</Button>
      </div>
    );
  }
  const Icon = [STATES.registered, STATES.confirmed].includes(view.state) ? CircleCheck : Hourglass;
  return (
    <div data-registration={view.state} className={box}>
      <div className="flex gap-3.5">
        <Icon className="mt-1 size-7 shrink-0 text-brand" aria-hidden="true" />
        <div className="grid gap-1.5">{title(c.title[view.state])}{view.test && <p className="text-[14px] font-semibold text-amber-800">{c.test}</p>}</div>
      </div>
      <div className="grid gap-1.5 rounded-2xl bg-sky px-5 py-4">
        <p className="text-[14px] text-ink-muted">{c.code}</p>
        <p data-code className="font-display text-[clamp(15px,4.9vw,30px)] leading-tight font-extrabold tracking-wide text-navy select-all">{view.reference}</p>
        <p className="text-[14px] leading-relaxed text-ink">{c.codeNote}</p>
      </div>
      <Recorded c={words} lang={lang} view={view} handover={handover}>
        {view.weighed && <Weighed c={c.weighed} lang={lang} fees={words.service.covers.fees} view={view} change={change} />}
      </Recorded>
      {handover.trial && view.state === STATES.registered && <TryScale c={words} lang={lang} fees={view.fees} change={change} />}
      <LinkBack c={c} held={held} parcel={view.parcel} />
      <div className="grid justify-items-start gap-1.5 border-t border-border pt-6">
        <Button type="button" size="pill" variant={view.state === STATES.approval ? 'outline' : 'default'} onClick={() => onAgain(view.parcel)}>{c.again}</Button>
        {isNew && <p className="text-[13.5px] text-ink-muted">{c.againNote}</p>}
      </div>
    </div>
  );
}
